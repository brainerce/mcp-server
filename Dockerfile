# syntax=docker/dockerfile:1.7
FROM node:20-alpine AS builder

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

WORKDIR /app

# Install deps (frozen lockfile) — ignore-workspace so pnpm treats this as a standalone package
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --ignore-workspace

COPY src/ ./src/

# Build only the HTTP server (skip DTS generation — not needed in Docker)
RUN npx tsup src/bin/http.ts --format cjs --outDir dist/bin

# Prune dev dependencies for the runtime image
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --ignore-workspace --prod

# ── Production image ──
FROM node:20-alpine

WORKDIR /app

# Create non-root user (DC-04)
RUN addgroup -S -g 1001 nodejs && \
    adduser -S -u 1001 -G nodejs mcpsrv

COPY --from=builder --chown=mcpsrv:nodejs /app/dist ./dist
COPY --from=builder --chown=mcpsrv:nodejs /app/node_modules ./node_modules
COPY --chown=mcpsrv:nodejs package.json ./

ENV NODE_ENV=production
ENV PORT=3100
EXPOSE 3100

USER mcpsrv

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q --spider http://localhost:3100/health || exit 1

CMD ["node", "dist/bin/http.js"]
