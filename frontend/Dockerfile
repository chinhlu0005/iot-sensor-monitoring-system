
# Giai đoạn 1: Build React + Vite
FROM node:22-alpine AS build

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

ARG VITE_API_BASE_URL=http://localhost:5228
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN npm run build

# Giai đoạn 2: Chạy ứng dụng bằng Nginx
FROM nginx:alpine AS final

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
