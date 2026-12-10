# SWMS API container (runs on Cloudflare Containers; also works with plain `docker run`).
FROM node:24-slim

# Prisma needs OpenSSL at runtime.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY prisma ./prisma
RUN npx prisma generate
COPY . .

ENV NODE_ENV=production PORT=3000
EXPOSE 3000

# Apply database migrations, then start the API.
CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]
