# Multi-stage Dockerfile for FlashReserve Expiration Worker Service
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY tsconfig.json ./
COPY packages ./packages
COPY prisma ./prisma
COPY apps/worker ./apps/worker

RUN npm install
RUN npx prisma generate
RUN npm --workspace=packages/shared-types run build
RUN npm --workspace=packages/lua-scripts run build
RUN npm --workspace=apps/worker run build

# Runner Stage
FROM node:22-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
COPY --from=builder /app/packages ./packages
COPY prisma ./prisma
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/worker/dist ./apps/worker/dist
COPY --from=builder /app/apps/worker/package.json ./apps/worker/package.json

CMD ["node", "apps/worker/dist/main.js"]
