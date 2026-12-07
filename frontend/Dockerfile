FROM node:24.15.0-alpine AS build
WORKDIR /source
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
FROM nginx:1.28.0-alpine
ENV API_UPSTREAM=api:8080
ENV NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /source/dist/frontend/browser /usr/share/nginx/html
EXPOSE 80
