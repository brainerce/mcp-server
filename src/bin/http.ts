import { createServer as createHttpServer, IncomingMessage, ServerResponse } from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { createServer } from '../server.js';

const PORT = parseInt(process.env.PORT || '3100', 10);
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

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
  const mcpServer = createServer();

  // Track SSE sessions for message routing
  const sseSessions = new Map<string, SSEServerTransport>();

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

    // Health check
    if (req.url === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: 'ok', server: 'brainerce-mcp' }));
      return;
    }

    // ── Streamable HTTP (modern) ── POST /mcp ──────────────────────────
    if (req.url === '/mcp') {
      try {
        const transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: undefined, // Stateless
        });
        await mcpServer.connect(transport);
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
        const transport = new SSEServerTransport('/messages', res);
        const sessionId = transport.sessionId;
        sseSessions.set(sessionId, transport);

        transport.onclose = () => {
          sseSessions.delete(sessionId);
        };

        const sseServer = createServer();
        await sseServer.connect(transport);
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
        const transport = sseSessions.get(sessionId)!;
        const body = await parseBody(req);
        await transport.handlePostMessage(req, res, body);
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
