# Etapa 1: Construcción del frontend
FROM node:22-alpine AS build

WORKDIR /app

# Copiar configuración y dependencias
COPY package*.json ./
COPY .npmrc ./

# Instalar dependencias respetando el lockfile
RUN npm ci

# Copiar el código fuente
COPY . .

# Variables de Vite: se incorporan a la aplicación al compilar. Se pasan con --build-arg.
ARG VITE_API_URL=http://localhost:3000
ARG VITE_RECAPTCHA_SITE_KEY=
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_RECAPTCHA_SITE_KEY=$VITE_RECAPTCHA_SITE_KEY

# Compilar la aplicación
RUN npm run build

# Etapa 2: Servidor web
FROM nginx:alpine

# Configurar Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copiar archivos compilados
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]