# SPEC-006: Contenerización Docker Compose v2 y Despliegue

| Metadato | Detalle |
| :--- | :--- |
| **Documento ID** | `SPEC-006-DOCKER-DEPLOYMENT` |
| **Título** | Perfiles Docker Compose (`infra` / `full`), Turborepo Multi-Stage y Persistencia de Volúmenes |
| **Estado** | `Aprobado` (Consensuado vía `/grill-me`) |
| **Versión** | `1.0.0` |
| **Fecha de Creación** | Noviembre 2026 |
| **Proyecto** | ALEX JOYERÍA |
| **Orquestación** | Docker Compose v2 + Node 22 Alpine + PostgreSQL 16 |

---

## 1. Estrategia de Contenerización

**ALEX JOYERÍA** soporta dos flujos complementarios mediante perfiles en `docker-compose.yml`:
1. **Perfil `infra` (Desarrollo Local Híbrido):** Levanta exclusivamente PostgreSQL 16 en Docker mientras `apps/api` y `apps/web` corren en el host con `pnpm dev` (recarga instantánea).
2. **Perfil `full` (Producción / VPS):** Construye y levanta `postgres`, `api` y `web` dentro de una red interna aislada (`alexjoyeria-network`) usando imágenes multi-stage optimizadas con `turbo prune --docker`.

---

## 2. Topología de Red y Puertos

```mermaid
flowchart TD
    Browser["Navegador (Desktop / Tablet / Móvil)"]
    subgraph DockerNet["Red Interna Docker: alexjoyeria-network"]
        Web["alexjoyeria-web (Next.js Standalone :3000)"]
        Api["alexjoyeria-api (NestJS :4000)"]
        PG[("alexjoyeria-postgres (PostgreSQL 16 :5432)")]
    end
    subgraph Volumes["Volúmenes Persistentes"]
        V_PG["pg_data (/var/lib/postgresql/data)"]
        V_MEDIA["uploads_data (/data/uploads)"]
    end

    Browser -->|HTTP/HTTPS :3000| Web
    Browser -->|API REST / Media :4000| Api
    Web -.->|Server / Edge requests| Api
    Api --> PG
    Api --> V_MEDIA
    PG --> V_PG
```

### Matriz de Servicios y Puertos

| Servicio | Imagen | Puerto Contenedor | Puerto Host | Perfil | Notas |
| :--- | :--- | :---: | :---: | :---: | :--- |
| `postgres` | `postgres:16-alpine` | `5432` | `${POSTGRES_PORT:-5433}` | `infra`, `full` | Puerto host `5433` evita colisión con Postgres local. |
| `api` | Multi-stage Node 22 Alpine | `4000` | `${API_PORT:-4000}` | `full` | Monta volumen `uploads_data` en `/data/uploads`. |
| `web` | Multi-stage Node 22 Alpine | `3000` | `${WEB_PORT:-3000}` | `full` | Next.js `output: 'standalone'`. |

---

## 3. Volúmenes Persistentes y Almacenamiento de Fotografías

1. **`alexjoyeria_pg_data`:** Persiste la base de datos PostgreSQL 16 ante reinicios o recreación de contenedores.
2. **`alexjoyeria_uploads_data`:** Montado en `/data/uploads` dentro del contenedor `api` (y configurable vía `LOCAL_STORAGE_PATH=./uploads` en desarrollo local).
   * Subcarpetas organizadas por dominio: `/data/uploads/jewels/<uuid>.webp` y `/data/uploads/avatars/<uuid>.webp`.
   * Backups en VPS simples mediante snapshot/tar de ambos volúmenes.

---

## 4. Principios de Seguridad en Contenedores

1. **Usuario No-Root:** Los `Dockerfile` de `api` y `web` ejecutan los procesos con usuario sin privilegios (`nestjs` / `nextjs`, UID/GID `1001`).
2. **Builds Limpios con `turbo prune`:** Cada imagen contiene únicamente las dependencias compiladas de su aplicación y `packages/shared-schemas`.
3. **Healthchecks Activos:**
   * `postgres`: `pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}`.
   * `api`: endpoint `GET /api/v1/health` verificando conectividad real a PostgreSQL (`SELECT 1`).
   * `web`: HTTP check sobre `/login` o `/api/health`.
4. **Migraciones y Seed Controlados:**
   * En arranque o deploy se ejecutan migraciones Drizzle (`pnpm db:migrate`) y opcionalmente el seed idempotente (`pnpm db:seed`) cuando se inicializa el entorno por primera vez.

---

## 5. Variables de Entorno Requeridas (`.env.example`)

```env
# Base de datos
POSTGRES_USER=alex_admin
POSTGRES_PASSWORD=change_me_strong_password
POSTGRES_DB=alex_joyeria
POSTGRES_PORT=5433
DATABASE_URL=postgresql://alex_admin:change_me_strong_password@localhost:5433/alex_joyeria

# API NestJS
NODE_ENV=development
API_PORT=4000
CORS_ORIGIN=http://localhost:3000
JWT_ACCESS_SECRET=replace_with_at_least_32_chars_random_secret_access
JWT_REFRESH_SECRET=replace_with_at_least_32_chars_random_secret_refresh
COOKIE_SECURE=false
LOCAL_STORAGE_PATH=./uploads

# Bootstrap inicial (Seed idempotente)
ADMIN_EMAIL=admin@alexjoyeria.com
ADMIN_INITIAL_PASSWORD=ChangeMe123!
ADMIN_FULL_NAME=Administrador Principal

# Frontend Next.js
WEB_PORT=3000
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
INTERNAL_API_URL=http://localhost:4000/api/v1
```
