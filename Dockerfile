FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json ./
RUN npm install

COPY src/ ./src/

# Build only the HTTP server (skip DTS generation — not needed in Docker)
RUN npx tsup src/bin/http.ts --format cjs --outDir dist/bin

# ── Production image ──
FROM node:20-alpine

WORKDIR /app

COPY --from=builder /app/dist ./dist
COPY package.json ./

RUN npm install --omit=dev

ENV PORT=3100
EXPOSE 3100

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q --spider http://localhost:3100/health || exit 1

CMD ["node", "dist/bin/http.js"]
