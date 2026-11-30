# Stage 1: Build static export
FROM node:22-alpine AS builder
WORKDIR /app

ARG NEXT_PUBLIC_BASE_PATH=""
ARG NEXT_PUBLIC_REGISTRY_REPO="O-O1112/open-shelf"
ENV NEXT_PUBLIC_BASE_PATH=$NEXT_PUBLIC_BASE_PATH
ENV NEXT_PUBLIC_REGISTRY_REPO=$NEXT_PUBLIC_REGISTRY_REPO

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Lightweight static preview via Nginx (for local / 192.168.1.195 Docker test)
FROM nginx:1.27-alpine AS preview
COPY --from=builder /app/out /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
