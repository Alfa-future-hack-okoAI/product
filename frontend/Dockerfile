# Build the frontend and serve it behind a single Gateway upstream.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
# шаблон из /etc/nginx/templates образ nginx при старте прогоняет через envsubst
COPY nginx.conf /etc/nginx/templates/default.conf.template
ENV NGINX_ENVSUBST_FILTER="^GATEWAY_API_URL$"
ENV GATEWAY_API_URL=http://api-gateway:8088
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
