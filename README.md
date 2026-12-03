# frontend-f-2026

Frontend del trabajo final 2026: sistema de gestión geriátrica. Está hecho con React 19, TypeScript y Vite. Consume la API del repositorio [`backend-f-2026`](https://github.com/ricardoherbas/backend-f-2026).

Esta guía permite levantar el frontend desde cero. Hay dos formas:

- **Opción A: modo desarrollo** (Vite).
- **Opción B: Docker** (build estático servido con Nginx).

> **Antes de empezar:** el backend tiene que estar levantado. Seguí el README de `backend-f-2026` y anotá la URL donde queda disponible (por ejemplo `http://localhost:3000`).

---

## 1. Requisitos

| Herramienta | Opción A (desarrollo) | Opción B (Docker) |
|---|---|---|
| Git | Sí | Sí |
| Node.js 22 o superior y npm | Sí | No |
| Docker | No | Sí |

## 2. Clonar el repositorio

```bash
git clone https://github.com/ricardoherbas/frontend-f-2026.git
cd frontend-f-2026
```

## 3. Variable de entorno `VITE_API_URL`

| Variable | Obligatoria | Descripción |
|---|---|---|
| `VITE_API_URL` | No (ver nota) | **URL donde está corriendo el backend**, sin `/api` al final. El frontend le agrega `/api` automáticamente. |
| `VITE_RECAPTCHA_SITE_KEY` | Sí | Clave **pública** (site key) de Google reCAPTCHA v2 casilla. Sin ella, el login y el registro muestran un aviso y no se pueden enviar. La clave secreta va en el backend (`RECAPTCHA_SECRET_KEY`). |

`VITE_API_URL` debe apuntar a la URL donde esté corriendo el backend. Esa URL se abre desde el navegador de quien usa la aplicación, así que tiene que ser accesible desde ese navegador.

Ejemplos:

| Dónde corre el backend | Valor de `VITE_API_URL` |
|---|---|
| En tu misma máquina, puerto 3000 | `http://localhost:3000` |
| En otra máquina de la red | `http://192.168.1.50:3000` |
| En un servidor con dominio | `https://api.midominio.com` |

Reglas:

- Escribila **sin barra final** y **sin `/api`**. Correcto: `http://localhost:3000`. Incorrecto: `http://localhost:3000/api` o `http://localhost:3000/`.
- Si no se define, el frontend usa `http://localhost:3000` por defecto.
- Vite lee la variable **al iniciar o al compilar**. Si la cambiás, reiniciá `npm run dev` o volvé a construir la imagen.

### Relación con el backend (CORS)

El backend solo acepta peticiones del origen que figure en su variable `FRONTEND_URL`. Esa variable **debe coincidir exactamente** con la URL desde la que abrís este frontend: esquema, dominio y puerto, sin barra final.

| Cómo abrís el frontend | `FRONTEND_URL` del backend |
|---|---|
| Modo desarrollo (Vite) | `http://localhost:5173` |
| Docker con `-p 5173:80` | `http://localhost:5173` |
| Vercel u otro hosting | `https://mi-app.vercel.app` |

Si no coinciden, el navegador bloquea las peticiones y el login falla con un error de red. `FRONTEND_URL` también se usa para armar el enlace del correo de recuperación de contraseña.

---

## 4. Levantar el proyecto

### Opción A: modo desarrollo

**4.A.1. Instalar dependencias**

```bash
npm install
```

(El repositorio incluye un `.npmrc` con `legacy-peer-deps=true`; se aplica solo.)

**4.A.2. Crear el archivo `.env`**

```bash
cp .env.example .env
```

Editá `.env` y poné la URL de tu backend y la clave pública de reCAPTCHA:

```env
VITE_API_URL=http://localhost:3000
VITE_RECAPTCHA_SITE_KEY=clave_publica_de_recaptcha
```

**4.A.3. Iniciar el servidor de desarrollo**

```bash
npm run dev
```

Abrí en el navegador la dirección que muestra la consola, normalmente **http://localhost:5173**.

### Opción B: con Docker

El `Dockerfile` compila la aplicación (Node 22) y la sirve con Nginx en el puerto 80 del contenedor.

**4.B.1. Construir la imagen**

```bash
docker build -t frontend-f-2026 \
  --build-arg VITE_API_URL=http://localhost:3000 \
  --build-arg VITE_RECAPTCHA_SITE_KEY=clave_publica_de_recaptcha .
```

**4.B.2. Ejecutar el contenedor**

```bash
docker run -d --name frontend_f_app -p 5173:80 frontend-f-2026
```

Abrí **http://localhost:5173** (podés cambiar `5173` por otro puerto libre de tu máquina; en ese caso, actualizá también `FRONTEND_URL` en el backend).

Para detenerlo y eliminarlo:

```bash
docker stop frontend_f_app && docker rm frontend_f_app
```

> Las variables `VITE_*` se incorporan a la aplicación en el momento de **compilar**, por eso se pasan con `--build-arg` al construir la imagen (el `.dockerignore` excluye el `.env`). Si no pasás `VITE_API_URL`, la imagen apunta a `http://localhost:3000`; sin `VITE_RECAPTCHA_SITE_KEY`, el reCAPTCHA no se muestra. Si cambiás alguna, volvé a construir la imagen.

### Despliegue en Vercel

El repositorio incluye `vercel.json`, que redirige todas las rutas a `index.html` (necesario para una aplicación de una sola página). Al importar el proyecto en Vercel, definí `VITE_API_URL` (URL pública del backend) y `VITE_RECAPTCHA_SITE_KEY` en *Settings → Environment Variables* y volvé a desplegar. En el backend, `FRONTEND_URL` tiene que ser la URL que te da Vercel.

---

## 5. Probar que funciona

1. Con el backend levantado, abrí el frontend en el navegador.
2. Entrá a `/login`.
3. Iniciá sesión con una de las cuentas de prueba que carga `database/init.sql` del backend. **Todas usan la contraseña `123456789`.**

| Rol | Email |
|---|---|
| administrador | `admin@geriatrico.com` |
| secretaria | `laura@geriatrico.com` |
| cuidadora | `ana@geriatrico.com` |
| familiar | `pedro@familia.com` |

(El backend incluye más cuentas de prueba; ver su README.)

También podés entrar con el administrador que se crea con `npm run seed` en el backend, usando `ADMIN_EMAIL` y `ADMIN_PASSWORD` de su `.env`.

> Las cuentas de prueba son solo para desarrollo. No las uses en un entorno real.

Si el login responde con error de red, revisá el paso 8.

---

## 6. Qué puede hacer cada rol

La sesión se guarda con un token JWT que el frontend envía en cada petición. Si el token vence, la sesión se cierra sola. El menú lateral y las rutas muestran solo lo que corresponde a cada rol, con los mismos permisos que aplica el backend.

| Sección | Ruta | administrador | secretaria | cuidadora | familiar |
|---|---|:-:|:-:|:-:|:-:|
| Inicio (panel con estadísticas) | `/inicio` | ✔ | ✔ | ✔ | ✔ |
| Usuarios | `/usuarios` | ✔ | ✔ (solo cuidadoras) | | |
| Pacientes | `/pacientes` | ✔ | ✔ | ✔ (lectura) | ✔ (lectura) |
| Familiares | `/familiares` | ✔ | ✔ | | |
| Vínculos y QR | `/vinculos-familiares` | ✔ | ✔ | | |
| Cuidadoras | `/cuidadoras` | ✔ | ✔ | | |
| Turnos | `/turnos` | ✔ | ✔ | ✔ (lectura) | |
| Asignaciones | `/asignaciones` | ✔ | ✔ | ✔ (lectura) | |
| Medicamentos | `/medicamentos` | ✔ | ✔ | ✔ (lectura) | |
| Tratamientos | `/tratamientos` | ✔ | ✔ | ✔ (lectura) | ✔ (lectura) |
| Partes diarios | `/partes-diarios` | ✔ | ✔ | ✔ (crea y edita) | ✔ (lectura) |
| Pagos | `/pagos` | ✔ | ✔ | | ✔ (lectura) |
| Mi perfil | `/perfil` | ✔ | ✔ | ✔ | ✔ |

Rutas públicas (sin iniciar sesión):

| Ruta | Para qué sirve |
|---|---|
| `/login` | Inicio de sesión (con reCAPTCHA). |
| `/registro` | Registro de un familiar con su código de vinculación (con reCAPTCHA). |
| `/verificar-email?email=...` | Ingreso del código de 6 dígitos que llega por correo para activar la cuenta. |
| `/recuperar-password` | Pide el correo de recuperación de contraseña. |
| `/restablecer-password?token=...` | Pantalla a la que llega el enlace del correo. |

### Funcionalidades destacadas

- **Panel de inicio** con tarjetas de estadísticas según el rol, pagos por cobrar y partes diarios recientes.
- **Vínculos y QR:** la institución genera un código de vinculación para cada familiar y lo muestra como código QR. El QR abre `/registro?codigo=<código>` con el código ya cargado.
- **Exportación a Excel (`.xlsx`)** desde los listados de **turnos, asignaciones y pagos**. Exporta todos los registros que cumplen los filtros aplicados, sin paginar.
- **Listados** con paginación, búsqueda, filtros y orden.
- **Formularios** validados con React Hook Form y Zod.

---

## 7. Estructura del proyecto

```
src/
  main.tsx              Punto de entrada
  app/                  App, proveedores y router (rutas y permisos en routes.config.tsx)
  core/
    api/                Cliente HTTP (Axios), CRUD genérico, paginación, errores y reportes
    auth/               Manejo de sesión y token
    permissions/        Roles y etiquetas
    types/              Tipos compartidos
  features/             Un módulo por sección: pages, components, hooks, services, validators
    asignaciones, auth, cuidadoras, familiares, inicio, medicamentos, pacientes,
    pagos, partes-diarios, perfil, personas, tratamientos, turnos, usuarios,
    vinculos-familiares
  shared/               Componentes, hooks, layouts y utilidades reutilizables
  styles/               Estilos globales
```

Las rutas y los permisos de cada rol están en un único archivo, `src/app/router/routes.config.tsx`. Lo leen el router, la protección de rutas y el menú lateral.

Tecnologías principales: React 19, TypeScript, Vite, React Router, TanStack Query, Axios, React Hook Form, Zod y qrcode.react.

---

## 8. Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| Error de red o `Network Error` al iniciar sesión | El backend no está levantado, o `VITE_API_URL` no apunta a él. Verificá la URL abriéndola en el navegador y reiniciá `npm run dev` tras cambiar el `.env`. |
| Error de CORS en la consola del navegador | `FRONTEND_URL` del backend no coincide exactamente con la URL del frontend (esquema, dominio, puerto, sin barra final). Corregila y reiniciá el backend. |
| Las peticiones van a `.../api/api/...` | `VITE_API_URL` termina en `/api`. Quitalo. |
| Cambié `.env` y no se nota | Vite lee el `.env` al iniciar. Detené y volvé a ejecutar `npm run dev` (o reconstruí la imagen). |
| El enlace de recuperación de contraseña del correo no abre esta aplicación | `FRONTEND_URL` del backend no coincide con la URL real del frontend. |
| `401 Email o contraseña incorrectos` | Las credenciales no coinciden. Con las cuentas de prueba la contraseña es `123456789`. Si usás el admin del `.env`, falta ejecutar `npm run seed` en el backend. |
| Al recargar una ruta aparece 404 | En Docker, `nginx.conf` ya redirige todo a `index.html`. En Vercel está en `vercel.json`. En otros hostings, configurá esa redirección. |
| Me saca de la sesión sola | El token venció. Volvé a iniciar sesión. |
| `port is already allocated` | Usá otro puerto en `-p <puerto>:80` y actualizá `FRONTEND_URL` en el backend. |
| El login o el registro muestran «Falta configurar VITE_RECAPTCHA_SITE_KEY» | Definí `VITE_RECAPTCHA_SITE_KEY` en el `.env` (o con `--build-arg` en Docker) y reiniciá o reconstruí. |
| `403 Tenés que verificar tu email` | La cuenta se registró pero no confirmó el código. La app te lleva sola a `/verificar-email`. |
| `npm install` falla por dependencias | Usá Node 22 o superior. El `.npmrc` del repositorio ya activa `legacy-peer-deps`. |

## 9. Otros comandos

```bash
npm run build       # chequea tipos y genera la versión de producción en dist/
npm run preview     # sirve dist/ localmente para probar la compilación
npm run typecheck   # revisa los tipos con TypeScript
npm run lint        # revisa el código con ESLint
npm test            # corre los tests (Vitest + Testing Library)
npm run test:watch  # tests en modo observación
```

Al hacer un commit, Husky ejecuta `npm run lint` automáticamente; si hay errores de lint, el commit se frena.