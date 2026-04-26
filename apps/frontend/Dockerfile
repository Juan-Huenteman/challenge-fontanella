FROM node:20-alpine AS builder
WORKDIR /repo
RUN apk add --no-cache libc6-compat
ARG NEXT_PUBLIC_API_URL=http://localhost:3001
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
COPY package.json package-lock.json* ./
COPY apps/frontend/package.json apps/frontend/
RUN npm ci
COPY apps/frontend apps/frontend
RUN npm run build -w apps/frontend

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
RUN apk add --no-cache libc6-compat
COPY --from=builder /repo/apps/frontend/.next/standalone ./
COPY --from=builder /repo/apps/frontend/.next/static ./apps/frontend/.next/static
EXPOSE 3000
ENV HOSTNAME=0.0.0.0
CMD ["node", "apps/frontend/server.js"]
