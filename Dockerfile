# Etapa 1: compilar el cliente PWA (dist/)
FROM node:22 AS build
ARG VITE_VAPID_PUBLIC_KEY
ENV VITE_VAPID_PUBLIC_KEY=$VITE_VAPID_PUBLIC_KEY
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Etapa 2: imagen de la API (Fastify + SQLite + push)
FROM node:22 AS api
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
ENV PORT=3000 HOST=0.0.0.0
EXPOSE 3000
CMD ["npx", "tsx", "src/server/index.ts"]

# Etapa 3: nginx sirve el cliente y proxya la API
FROM nginx:1.27-alpine AS web
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
