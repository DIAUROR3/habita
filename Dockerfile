FROM node:24.22.1-bookworm-slim

WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates openssl \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
RUN npm ci --include=dev

COPY . .
RUN DATABASE_URL=postgresql://127.0.0.1:1/habita npm run build \
    && mkdir -p .next/cache \
    && chown -R node:node .next/cache

ENV NODE_ENV=production
USER node
CMD ["npm", "start"]
