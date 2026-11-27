# SPEC-003: Autenticación JWT, Control de Acceso (RBAC) y Seguridad

| Metadato | Detalle |
| :--- | :--- |
| **Documento ID** | `SPEC-003-AUTH-SECURITY` |
| **Título** | Dual-Token JWT, Revocación Inmediata, RBAC (`ADMIN` / `SELLER`), Escritura Ciega y Seguridad de Media |
| **Estado** | `Aprobado` (Consensuado vía `/grill-me`) |
| **Versión** | `1.0.0` |
| **Fecha de Creación** | Noviembre 2026 |
| **Proyecto** | ALEX JOYERÍA |
| **Librerías** | `jose`, `@node-rs/argon2`, `sharp`, `zod` |

---

## 1. Modelo de Amenazas y Principios de Seguridad

1. **Cero Exposición de UI:** El Edge Middleware de Next.js valida criptográficamente el `access_token` con `jose` antes de servir HTML de cualquier ruta privada.
2. **Defensa en Profundidad en Datos Sensibles:** Las restricciones de visibilidad (`arrival_price` y `profit` ocultos para `SELLER`) se aplican en **backend mediante proyección de DTO por rol**, nunca confiando solo en ocultar columnas en el frontend.
3. **Bloqueo Instantáneo de Personal Desactivado:** Desactivar un usuario (`is_active = false`) revoca todas sus sesiones activas e impide inmediatamente nuevas peticiones sin esperar a que caduque el Access Token de 15 minutos.
4. **Cero Secretos Hardcodeados:** Llaves JWT, credenciales DB y usuario bootstrap provienen exclusivamente de variables de entorno.

---

## 2. Arquitectura Dual-Token JWT y Revocación Inmediata

### 2.1. Parámetros de Tokens
* **Access Token:**
  * Vida útil: **15 minutos**.
  * Firma: JWT firmado con **HS256** o **EdDSA** usando `jose` (`JWT_ACCESS_SECRET` mínimo 32 bytes de entropía).
  * Cookie: `aj_access_token` — `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` en producción (`NODE_ENV=production` / `COOKIE_SECURE=true`).
  * Claims: `sub` (User UUID), `role` (`ADMIN` | `SELLER`), `tv` (`token_version`), `mcp` (`must_change_password`), `exp`, `iat`.
* **Refresh Token:**
  * Vida útil: **7 días**.
  * Cookie: `aj_refresh_token` — `HttpOnly`, `SameSite=Strict`, `Path=/api/v1/auth`.
  * Persistencia: Hash SHA-256 en tabla `refresh_tokens` con `family_id`.
  * **Rotación y Detección de Reutilización:** Cada `/auth/refresh` invalida el token previo y emite uno nuevo dentro de la misma `family_id`. Si llega un token ya revocado, se revoca toda la familia y se incrementan medidas defensivas.

### 2.2. Flujo de Autenticación, Primer Ingreso y Desactivación

```mermaid
sequenceDiagram
    autonumber
    actor Staff as Usuario (Admin / Vendedor)
    participant Edge as Next.js Edge Middleware
    participant API as NestJS Auth & Guards
    participant DB as PostgreSQL

    Staff->>API: POST /api/v1/auth/login (email, password)
    API->>DB: Busca user por LOWER(email)
    API->>API: Verifica Argon2id + chequea user.is_active === true
    API->>DB: Inserta Refresh Token (family_id)
    API-->>Staff: Set-Cookie (aj_access_token, aj_refresh_token) + { mustChangePassword }

    alt mustChangePassword === true
        Staff->>Edge: Navega a /inventory
        Edge-->>Staff: Redirige 307 a /change-password
        Staff->>API: POST /api/v1/auth/change-initial-password
        API->>DB: Actualiza password_hash, must_change_password=false, token_version+1
        API-->>Staff: Nuevas cookies HttpOnly con mcp=false
    end

    Note over Edge,DB: Admin desactiva al usuario desde /settings/staff (API /staff)
    API->>DB: UPDATE users SET is_active=false, token_version=token_version+1
    API->>DB: UPDATE refresh_tokens SET revoked_at=now() WHERE user_id=...
    Staff->>API: Siguiente petición con Access Token aún dentro de 15m
    API->>DB: ActiveUserGuard verifica is_active===true AND token_version===claim.tv
    API-->>Staff: 401 Unauthorized (USER_INACTIVE) + limpia cookies
```

> **Nota sobre rendimiento vs seguridad:** Para la escala de una joyería a medida (decenas de usuarios, baja concurrencia), validar `(is_active, token_version)` por PK `id` en PostgreSQL toma <1ms en B-Tree y garantiza revocación inmediata sin requerir Redis.

---

## 3. Matriz RBAC y Política de Escritura Ciega

### 3.1. Roles del Sistema
* **`ADMIN` (Administrador):** Control total del negocio, personal, catálogos, configuración de márgenes y finanzas de inventario.
* **`SELLER` (Vendedor):** Operación diaria del inventario con confidencialidad estricta de costos y ganancias.

### 3.2. Matriz de Permisos por Capacidad

| Recurso / Acción | `ADMIN` | `SELLER` (Vendedor) | Regla de Seguridad en Servidor |
| :--- | :---: | :---: | :--- |
| Login / Refresh / Logout / `/auth/me` | ✅ | ✅ | Bloqueado si `is_active = false`. |
| Primer ingreso (`change-initial-password`) | ✅ | ✅ | Obligatorio si `must_change_password = true`. |
| Ver y editar **Mi Perfil** (`fullName`, `phone`, `avatar`, `password`) | ✅ | ✅ | **Inmutable:** `email`, `role`, `is_active` rechazados/ignorados en DTO y dominio. |
| **Personal (`/settings/staff`, API `/staff`)**: Listar, Crear, Activar/Desactivar, Reset password | ✅ | ❌ (`403`) | Un `ADMIN` no puede desactivarse a sí mismo (`400` prevención de auto-bloqueo). Ruta heredada `/staff` redirige a `/settings/staff`. |
| **Configuración (`/settings/*`, API `/settings`)**: Editar finanzas, operación, personal y catálogos | ✅ | ❌ (`403`) | `SELLER` solo accede a `GET /settings/operational` (moneda, símbolo, ganancia sugerida para cálculo al crear, umbral de stock). |
| **Categorías & Materiales (`/catalog-config`)**: Listar | ✅ | ✅ | Solo ítems activos en selectores. |
| **Categorías & Materiales**: Crear / Editar / Activar-Desactivar | ✅ | ❌ (`403`) | Impide alterar taxonomía comercial sin permiso. |
| **Joyas — Crear (`POST /jewels`)** | ✅ | ✅ | `SELLER` ingresa `arrivalPrice` y `salePrice` sugerido en **escritura ciega**: la respuesta HTTP al `SELLER` **omite** `arrivalPrice` y `profit`. |
| **Joyas — Consultar (`GET /jewels`, `GET /jewels/:id`)** | ✅ (Todo) | ✅ (Sin costos) | Proyección estricta en backend: para `SELLER` el JSON **no incluye** `arrivalPrice` ni `profit`. |
| **Joyas — Editar atributos descriptivos** (`name`, `description`, `categoryId`, `materialId`, `weightGrams`, `image`) | ✅ | ✅ | — |
| **Joyas — Editar precios** (`arrivalPrice`, `salePrice`) o `sku` | ✅ | ❌ (`403`) | Si `SELLER` envía campos financieros en `PATCH`, el servidor responde `403 Forbidden`. |
| **Joyas — Ajustar Stock** (`POST /jewels/:id/stock-movements`) | ✅ | ✅ | Transacción atómica con `SELECT ... FOR UPDATE`; nunca `stock < 0`. |
| **Joyas — Historial de Movimientos** (`GET /jewels/:id/movements`) | ✅ | ✅ | Solo cantidades, tipo, motivo, usuario y fecha (cero costos). |
| **Joyas — Eliminar (Soft Delete `DELETE /jewels/:id`)** | ✅ | ❌ (`403`) | Preserva integridad histórica ante errores o intentos no autorizados. |
| **Joyas — Publicar / Despublicar individual** (`PATCH /jewels/:id/publish`) | ✅ | ✅ | Ambos roles pueden cambiar estado `is_published: boolean` en tiempo real. |
| **Joyas — Publicar / Despublicar en Lote** (`PATCH /jewels/bulk-publish`) | ✅ | ✅ | Actualización atómica en lote validando IDs activos no eliminados. |
| **Mostrador Público — Catálogo (`GET /api/v1/public/showcase`)** | Público | Público | Endpoint `@Public()` sin JWT. Proyección ciega estricta: solo piezas con `is_published = true AND deleted_at IS NULL AND stock > 0`. Cero exposición de costos, ganancias o stock numérico. |
| **POS — Registrar Venta (`POST /sales`)** | ✅ | ✅ | Transacción ACID (`FOR UPDATE` ordenado por `jewel_id` + `idempotency_key` única). Ambos pueden aplicar descuento; el servidor bloquea con `422` si `unit_price < arrival_price` sin revelar nunca `arrival_price` ni `profit` en error o respuesta al `SELLER`. |
| **POS — Consultar Ventas (`GET /sales`, `GET /sales/:id`)** | ✅ (Todas + utilidad) | ✅ (Solo propias, sin costos) | `SELLER` consulta únicamente ventas donde `seller_id === user.id` y la proyección omite costos y ganancias. |
| **POS — Anular Venta (`POST /sales/:id/void`)** | ✅ | ❌ (`403`) | Solo `ADMIN`; bloquea `sales` con `FOR UPDATE` impidiendo doble anulación (`409`) y restituye stock en `branch_inventory` + `SALE_VOID`. |

---

## 4. Seguridad de Contraseñas, Validación y Uploads

1. **Hashing de Contraseñas:** `@node-rs/argon2` (Argon2id con parámetros recomendados OWASP: `memoryCost: 19456`, `timeCost: 2`, `parallelism: 1`). Política mínima de contraseña: mínimo 8 caracteres, al menos 1 letra y 1 número.
2. **Validación Estricta:** Todo cuerpo JSON, query param y parámetro de ruta pasa por `ZodValidationPipe` alimentado por `@alex-joyeria/shared-schemas` (`strip` / `strict` según corresponda).
3. **Seguridad en Subida de Imágenes (Fotografía de Joyas y Avatares):**
   * Tamaño máximo: **15 MB** para fotografías de joyas en inventario y **5 MB** para avatares de perfil.
   * Tipos permitidos: `image/jpeg`, `image/png`, `image/webp`.
   * Verificación real de cabecera binaria (*magic bytes*) antes de procesar.
   * Re-codificación obligatoria con **`sharp`** hacia WebP (máx. `1200x1200` para joyas, `400x400` para avatares) eliminando metadatos EXIF (GPS/dispositivo) y descartando cualquier payload embebido.
   * Nombres de archivo generados por UUIDv7 (`<uuid>.webp`), nunca usando el nombre original enviado por el cliente (prevención de Path Traversal).
   * Servido de imágenes bajo ruta autenticada o endpoint dedicado `GET /api/v1/media/...` con cabeceras `X-Content-Type-Options: nosniff` y `Cache-Control` seguro.
4. **Rate Limiting Básico en Auth:** Protección contra fuerza bruta en `POST /api/v1/auth/login` mediante `@nestjs/throttler` (ej. máx. 10 intentos por IP cada minuto).

---

## 5. Rutas Públicas y Navegación Raíz (`/` y `/catalogo`)

1. **Bypass Público en Edge Middleware:**
   * Tanto la ruta raíz `/` como `/catalogo` y sus sub-recursos de solo lectura (`/api/v1/public/showcase*`, `/images/*`, `/favicon.ico`) están exentos de sesión obligatoria.
   * La ruta raíz `/` ejecuta una redirección 307 inmediata hacia `/catalogo` tanto para usuarios anónimos como autenticados, convirtiendo el mostrador público en el portal de entrada principal.
2. **Manejo Silencioso de Sesión en Contexto Público:**
   * En `apps/web/src/lib/auth-context.tsx`, si la comprobación silenciosa de sesión (`GET /api/v1/auth/me`) devuelve `401 Unauthorized` mientras el usuario navega en `/catalogo` o `/`, el contexto establece `user = null` sin disparar `router.replace('/login')`.
   * Esto permite a los clientes externos explorar libremente el catálogo, mientras que si un miembro del personal (`ADMIN` o `SELLER`) tiene una cookie de sesión válida, la cabecera del catálogo detecta su identidad y muestra el acceso directo a su área operativa (`/inventory` o `/pos`).
