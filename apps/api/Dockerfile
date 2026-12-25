# Multi-stage Dockerfile for FlashReserve API Gateway
FROM node:22-alpine AS builder

WORKDIR /app

# Copy root workspace and package manifests
COPY package*.json ./
COPY tsconfig.json ./
COPY packages ./packages
COPY prisma ./prisma
COPY apps/api ./apps/api
COPY entrypoint.js ./

# Install dependencies and build
RUN npm install
RUN npx prisma generate
RUN npm --workspace=packages/shared-types run build
RUN npm --workspace=packages/lua-scripts run build
RUN npm --workspace=apps/api run build

# Production Runner Stage
FROM node:22-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
COPY --from=builder /app/packages ./packages
COPY tsconfig.json ./
COPY prisma ./prisma
COPY entrypoint.js ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/package.json ./apps/api/package.json

EXPOSE 3000

CMD ["node", "entrypoint.js"]
