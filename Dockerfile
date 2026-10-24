# Сборка: npm ci + vite build; раздача: nginx с прокси на Account-Service и ML-сервис
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
# шаблон из /etc/nginx/templates образ nginx при старте прогоняет через envsubst
COPY nginx.conf /etc/nginx/templates/default.conf.template
ENV NGINX_ENVSUBST_FILTER="^(ACCOUNT_API_URL|ML_API_URL)$"
ENV ACCOUNT_API_URL=http://account-service-api-1:8000
ENV ML_API_URL=http://ml:8090
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
