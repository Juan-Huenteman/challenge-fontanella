# Monorepo: contexto en la raíz del repo
FROM node:20-alpine AS deps
WORKDIR /repo
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json* ./
COPY apps/backend/package.json apps/backend/
RUN npm ci
COPY apps/backend apps/backend
WORKDIR /repo/apps/backend
RUN npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3001
RUN apk add --no-cache libc6-compat
COPY --from=deps /repo/package.json /repo/package-lock.json* ./
COPY --from=deps /repo/node_modules ./node_modules
COPY --from=deps /repo/apps/backend/package.json ./apps/backend/
COPY --from=deps /repo/apps/backend/dist ./apps/backend/dist
WORKDIR /app/apps/backend
EXPOSE 3001
CMD ["node", "dist/src/main.js"]
