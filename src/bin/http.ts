import { createServer as createHttpServer, IncomingMessage, ServerResponse } from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { SSEServerTransport } from '@modelcontextprotocol/sdk/server/sse.js';
import { createServer } from '../server.js';

const PORT = parseInt(process.env.PORT || '3100', 10);

// SSE keep-alive: send a comment every 10s to prevent proxy/LB idle timeouts
const SSE_KEEPALIVE_MS = 10_000;
// Max session lifetime: 4 hours (prevents stale sessions from leaking memory)
const SESSION_MAX_AGE_MS = 4 * 60 * 60 * 1000;

// ── Security configuration ──────────────────────────────────────────────
//
// AI-03 hardening (2026-05-20), public-access rework (2026-07-13):
// This server is a PUBLIC documentation oracle — everything behind it is
// public data (static docs + public /api/vc/* endpoints), so it runs
// without authentication by design. The defenses are anti-abuse only:
//   1. Allow-listed CORS origins (no wildcard in production).
//   2. Per-IP rate limit (in-memory token bucket, CF-Connecting-IP aware).
//   3. Request body size cap (rejects oversized payloads).
//   4. SSE session caps (global + per-IP) and lifetime limit.
//   5. Header/request timeouts (slowloris).

const NODE_ENV = process.env.NODE_ENV || 'development';
const IS_DEV = NODE_ENV === 'development';

if (process.env.MCP_AUTH_TOKENS) {
  console.info(
    'NOTE: MCP_AUTH_TOKENS is set but ignored — the docs MCP server is public by design. The env var can be removed.'
  );
}

// Allow-listed CORS origins. In production we default to empty (no
// cross-origin). In dev we additionally allow localhost on any port.
const ALLOWED_ORIGINS = (process.env.MCP_ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter((o) => o.length > 0);

const LOCALHOST_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

// Per-IP rate limit: 60 req/min default. In-memory; for multi-instance
// deployments swap for a Redis-backed limiter (not added here to keep the
// MCP package dependency-free).
const RATE_LIMIT_WINDOW_MS = parseInt(process.env.MCP_RATE_LIMIT_WINDOW_MS || '60000', 10);
const RATE_LIMIT_MAX = parseInt(process.env.MCP_RATE_LIMIT_MAX || '60', 10);
// Hard cap on tracked IPs so header-spoofed floods can't grow the map
// unboundedly. When hit, the map is reset (brief counter amnesty is an
// acceptable trade for bounded memory).
const RATE_BUCKETS_MAX = parseInt(process.env.MCP_RATE_BUCKETS_MAX || '20000', 10);
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

// SSE session caps — each open session pins a socket, a keep-alive timer and
// an MCP server instance for up to 4 hours, so both totals must be bounded.
const MAX_SSE_SESSIONS = parseInt(process.env.MCP_MAX_SSE_SESSIONS || '500', 10);
const MAX_SSE_SESSIONS_PER_IP = parseInt(process.env.MCP_MAX_SSE_SESSIONS_PER_IP || '5', 10);

// JSON body cap — MCP tool calls are small; 100KB is generous.
const MAX_BODY_BYTES = parseInt(process.env.MCP_MAX_BODY_BYTES || String(100 * 1024), 10);

/**
 * Resolve the client IP. Prefers CF-Connecting-IP (set by Cloudflare and not
 * client-forgeable when traffic enters through the proxy), then the RIGHTMOST
 * X-Forwarded-For entry (appended by our own Traefik, unlike the leftmost
 * which the client controls). Falls back to socket address. A spoofed value
 * only splits the attacker across buckets — memory stays bounded via
 * RATE_BUCKETS_MAX.
 */
function clientIp(req: IncomingMessage): string {
  const cf = req.headers['cf-connecting-ip'];
  if (typeof cf === 'string' && cf.length > 0) {
    return cf.trim();
  }
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.length > 0) {
    const parts = xff.split(',');
    return parts[parts.length - 1]!.trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

/**
 * Per-IP rate-limit check. Returns true if the request is allowed; writes a
 * 429 and returns false otherwise. Window resets on first request after expiry.
 */
function rateLimit(req: IncomingMessage, res: ServerResponse): boolean {
  const ip = clientIp(req);
  const now = Date.now();
  const bucket = rateBuckets.get(ip);

  if (!bucket || bucket.resetAt <= now) {
    if (rateBuckets.size >= RATE_BUCKETS_MAX) {
      rateBuckets.clear();
    }
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (bucket.count >= RATE_LIMIT_MAX) {
    const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    res.setHeader('Retry-After', String(retryAfter));
    writeJson(res, 429, { error: 'Rate limit exceeded. Try again later.' });
    return false;
  }
  bucket.count += 1;
  return true;
}

// Periodically prune expired rate-limit buckets so memory stays bounded
// even under churning client IPs.
const rateLimitGcTimer = setInterval(
  () => {
    const now = Date.now();
    for (const [ip, bucket] of rateBuckets) {
      if (bucket.resetAt <= now) rateBuckets.delete(ip);
    }
  },
  5 * 60 * 1000
);
rateLimitGcTimer.unref();

/**
 * Decide whether a given Origin header is allowed and, if so, return the
 * value to echo back in Access-Control-Allow-Origin. Returns null if the
 * origin is not allowed (we then omit the CORS header entirely — the
 * browser will block the request).
 */
function resolveCorsOrigin(origin: string | undefined): string | null {
  if (!origin) return null;
  if (ALLOWED_ORIGINS.includes(origin)) return origin;
  if (IS_DEV && LOCALHOST_ORIGIN_RE.test(origin)) return origin;
  return null;
}

function setCors(req: IncomingMessage, res: ServerResponse) {
  const origin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
  const allowed = resolveCorsOrigin(origin);
  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', allowed);
    res.setHeader('Vary', 'Origin');
  }
  // No credentials — there are no cookies on this surface.
  res.setHeader('Access-Control-Allow-Credentials', 'false');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Accept, Authorization, Mcp-Session-Id'
  );
  res.setHeader('Access-Control-Expose-Headers', 'Mcp-Session-Id');
}

function writeJson(res: ServerResponse, status: number, body: unknown) {
  if (res.headersSent) return;
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

/**
 * Parse the JSON body of an incoming request, enforcing MAX_BODY_BYTES.
 */
function parseBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    let aborted = false;

    req.on('data', (chunk: Buffer) => {
      if (aborted) return;
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        aborted = true;
        const err = new Error('Request body exceeds maximum allowed size') as Error & {
          statusCode?: number;
        };
        err.statusCode = 413;
        reject(err);
        // Stop reading; close the socket to avoid buffering more data.
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (aborted) return;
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

  const httpServer = createHttpServer(async (req, res) => {
    setCors(req, res);

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    // Health check — UNAUTHENTICATED and exempt from rate limiting on purpose
    // (used by Coolify/Traefik probes). Returns minimal info; no session IDs.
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

    // Public server — no authentication. Rate limit everything except
    // /health so floods are cheap to reject.
    if (!rateLimit(req, res)) return;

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
          writeJson(res, 500, { error: 'Internal server error' });
        }
      }
      return;
    }

    // ── Legacy SSE (for Lovable and older clients) ─────────────────────

    // GET /sse → establish SSE stream
    if (req.url === '/sse' && req.method === 'GET') {
      // Session caps — open SSE streams are the most expensive resource on
      // this server (socket + timer + MCP instance for up to 4h each).
      if (sseSessions.size >= MAX_SSE_SESSIONS) {
        writeJson(res, 503, { error: 'Server at capacity. Try again later.' });
        return;
      }
      const ip = clientIp(req);
      let ownedByIp = 0;
      for (const session of sseSessions.values()) {
        if (session.ip === ip) ownedByIp += 1;
      }
      if (ownedByIp >= MAX_SSE_SESSIONS_PER_IP) {
        writeJson(res, 429, { error: 'Too many concurrent sessions from this address.' });
        return;
      }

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
          ip,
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
          writeJson(res, 500, { error: 'Internal server error' });
        }
      }
      return;
    }

    // POST /messages?sessionId=xxx → send message to SSE session
    if (req.url?.startsWith('/messages') && req.method === 'POST') {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const sessionId = url.searchParams.get('sessionId');

      if (!sessionId || !sseSessions.has(sessionId)) {
        writeJson(res, 400, { error: 'Invalid or missing sessionId' });
        return;
      }

      try {
        const session = sseSessions.get(sessionId)!;
        const body = await parseBody(req);
        await session.transport.handlePostMessage(req, res, body);
      } catch (error) {
        const status =
          error && typeof error === 'object' && 'statusCode' in error
            ? (error as { statusCode?: number }).statusCode || 500
            : 500;
        if (status !== 500) {
          console.warn('SSE message rejected:', (error as Error).message);
        } else {
          console.error('SSE message error:', error);
        }
        if (!res.headersSent) {
          writeJson(res, status, {
            error: status === 413 ? 'Payload too large' : 'Internal server error',
          });
        }
      }
      return;
    }

    // 404
    writeJson(res, 404, {
      error: 'Not found. Use /mcp (Streamable HTTP), /sse (legacy SSE), or /health.',
    });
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

  // Slowloris protection: bound how long a client may take to send headers
  // and the full request. Response streaming (SSE) is unaffected — these
  // timers only cover request reception.
  httpServer.headersTimeout = 15_000;
  httpServer.requestTimeout = 60_000;

  httpServer.listen(PORT, () => {
    console.info(`Brainerce MCP server running on http://localhost:${PORT}`);
    console.info(`  Streamable HTTP: http://localhost:${PORT}/mcp`);
    console.info(`  Legacy SSE:      http://localhost:${PORT}/sse`);
    console.info(`  Health check:    http://localhost:${PORT}/health`);
    console.info('  Auth:            none (public docs server)');
    console.info(
      `  CORS:            ${ALLOWED_ORIGINS.length} allow-listed origin(s)${IS_DEV ? ' + localhost (dev)' : ''}`
    );
    console.info(
      `  Rate limit:      ${RATE_LIMIT_MAX} req / ${Math.round(RATE_LIMIT_WINDOW_MS / 1000)}s per IP`
    );
    console.info(
      `  SSE sessions:    max ${MAX_SSE_SESSIONS} total, ${MAX_SSE_SESSIONS_PER_IP} per IP`
    );
    console.info(`  Max body:        ${MAX_BODY_BYTES} bytes`);
  });
}

interface SseSession {
  transport: SSEServerTransport;
  res: ServerResponse;
  keepAliveTimer: ReturnType<typeof setInterval>;
  createdAt: number;
  ip: string;
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
