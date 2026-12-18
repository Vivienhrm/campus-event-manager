# Stage 1: build the Vue app into dist/
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_ENABLE_MOCKS=false
ENV VITE_ENABLE_MOCKS=$VITE_ENABLE_MOCKS
RUN npm run build-only

# Stage 2: runtime, deliver built assets via nginx
FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
