import { createServer as createHttpServer, IncomingMessage, ServerResponse } from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { createServer } from '../server.js';

const PORT = parseInt(process.env.PORT || '3100', 10);
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

// SSE keep-alive: send a comment every 10s to prevent proxy/LB idle timeouts
const SSE_KEEPALIVE_MS = 10_000;
// Max session lifetime: 4 hours (prevents stale sessions from leaking memory)
const SESSION_MAX_AGE_MS = 4 * 60 * 60 * 1000;

interface SseSession {
  transport: SSEServerTransport;
  res: ServerResponse;
  keepAliveTimer: ReturnType<typeof setInterval>;
  createdAt: number;
}

/**
 * Parse the JSON body of an incoming request.
 */
function parseBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      if (chunks.length === 0) return resolve(undefined);
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString()));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

async function main() {
  // Track SSE sessions for message routing
  const sseSessions = new Map<string, SseSession>();

  function cleanupSession(sessionId: string) {
    const session = sseSessions.get(sessionId);
    if (!session) return;
    clearInterval(session.keepAliveTimer);
    sseSessions.delete(sessionId);
    console.info(`SSE session closed: ${sessionId} (active: ${sseSessions.size})`);
  }

  // Periodic cleanup of expired sessions (every 5 minutes)
  const cleanupTimer = setInterval(
    () => {
      const now = Date.now();
      for (const [sessionId, session] of sseSessions) {
        if (now - session.createdAt > SESSION_MAX_AGE_MS) {
          console.info(`SSE session expired: ${sessionId}`);
          try {
            session.res.end();
          } catch {
            // already closed
          }
          cleanupSession(sessionId);
        }
      }
    },
    5 * 60 * 1000
  );
  cleanupTimer.unref(); // Don't prevent process exit

  function setCors(res: ServerResponse) {
    res.setHeader('Access-Control-Allow-Origin', CORS_ORIGIN);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, Mcp-Session-Id');
    res.setHeader('Access-Control-Expose-Headers', 'Mcp-Session-Id');
  }

  const httpServer = createHttpServer(async (req, res) => {
    setCors(res);

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    // Health check (includes session count for monitoring)
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          status: 'ok',
          server: 'brainerce-mcp',
          activeSessions: sseSessions.size,
        })
      );
      return;
    }

    // ── Streamable HTTP (modern) ── /mcp ───────────────────────────────
    if (req.url === '/mcp') {
      try {
        const server = createServer();
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: undefined, // Stateless — new server per request
        });
        await server.connect(transport);
        await transport.handleRequest(req, res);
      } catch (error) {
        console.error('MCP request error:', error);
        if (!res.headersSent) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Internal server error' }));
        }
      }
      return;
    }

    // ── Legacy SSE (for Lovable and older clients) ─────────────────────

    // GET /sse → establish SSE stream
    if (req.url === '/sse' && req.method === 'GET') {
      try {
        // Tell reverse proxies (Caddy/Traefik/Nginx) not to buffer SSE streams
        res.setHeader('X-Accel-Buffering', 'no');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('Connection', 'keep-alive');

        const transport = new SSEServerTransport('/messages', res);
        const sessionId = transport.sessionId;

        // Keep-alive: send SSE comment every 10s to prevent proxy idle timeout
        const keepAliveTimer = setInterval(() => {
          try {
            if (!res.writableEnded) {
              res.write(': keep-alive\n\n');
            } else {
              cleanupSession(sessionId);
            }
          } catch {
            cleanupSession(sessionId);
          }
        }, SSE_KEEPALIVE_MS);

        sseSessions.set(sessionId, {
          transport,
          res,
          keepAliveTimer,
          createdAt: Date.now(),
        });

        transport.onclose = () => {
          cleanupSession(sessionId);
        };

        // Also clean up when the underlying TCP connection closes
        res.on('close', () => {
          cleanupSession(sessionId);
        });

        const sseServer = createServer();
        await sseServer.connect(transport);

        console.info(`SSE session opened: ${sessionId} (active: ${sseSessions.size})`);
      } catch (error) {
        console.error('SSE connection error:', error);
        if (!res.headersSent) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Internal server error' }));
        }
      }
      return;
    }

    // POST /messages?sessionId=xxx → send message to SSE session
    if (req.url?.startsWith('/messages') && req.method === 'POST') {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const sessionId = url.searchParams.get('sessionId');

      if (!sessionId || !sseSessions.has(sessionId)) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid or missing sessionId' }));
        return;
      }

      try {
        const session = sseSessions.get(sessionId)!;
        const body = await parseBody(req);
        await session.transport.handlePostMessage(req, res, body);
      } catch (error) {
        console.error('SSE message error:', error);
        if (!res.headersSent) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Internal server error' }));
        }
      }
      return;
    }

    // 404
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        error: 'Not found. Use /mcp (Streamable HTTP), /sse (legacy SSE), or /health.',
      })
    );
  });

  // ── Graceful shutdown ────────────────────────────────────────────────
  function shutdown(signal: string) {
    console.info(`\n${signal} received — shutting down gracefully...`);

    // Stop accepting new connections
    httpServer.close(() => {
      console.info('HTTP server closed');
      process.exit(0);
    });

    // Close all SSE sessions
    for (const [sessionId, session] of sseSessions) {
      try {
        session.res.end();
      } catch {
        // already closed
      }
      cleanupSession(sessionId);
    }

    // Force exit after 10s if connections don't close
    setTimeout(() => {
      console.warn('Forced shutdown after timeout');
      process.exit(1);
    }, 10_000).unref();
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  httpServer.listen(PORT, () => {
    console.info(`Brainerce MCP server running on http://localhost:${PORT}`);
    console.info(`  Streamable HTTP: http://localhost:${PORT}/mcp`);
    console.info(`  Legacy SSE:      http://localhost:${PORT}/sse`);
    console.info(`  Health check:    http://localhost:${PORT}/health`);
  });
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
