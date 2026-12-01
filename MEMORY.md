# MEMORY.md — Memoria Compacta del Proyecto ALEX JOYERÍA
> **Presupuesto Estricto:** Máximo 100 líneas. Leer obligatoriamente al inicio de cada sesión.

---

### 1. Identidad y Stack Oficial
* **Proyecto:** Software a medida (single-store, sin multi-tenant ni BYOK) para **ALEX JOYERÍA**.
* **Monorepo:** Turborepo + pnpm workspaces (`apps/api`, `apps/web`, `packages/shared-schemas`).
* **Backend (`apps/api`):** NestJS (Hexagonal por Feature: `domain/`, `application/ports`, `infrastructure/`).
* **Frontend (`apps/web`):** Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui + Lucide.
* **Persistencia:** PostgreSQL 16 + Drizzle ORM + Drizzle Kit (dinero `NUMERIC(12,2)`, peso `NUMERIC(10,3)`).
* **Storage & Media:** Volumen Docker persistente tras `MediaStoragePort -> LocalDiskStorageAdapter` + `sharp` (WebP).
* **Contenedores:** Docker Compose v2 (`infra` dev Postgres puerto host `5433`, `full` multi-stage producción).
* **Idioma:** Código, tablas DB, endpoints y símbolos en **Inglés**; UI, mensajes y specs SDD en **Español**.

---

### 2. Reglas de Oro Innegociables
1. **Spec-Driven Development (SDD):** Cero código de aplicación sin spec aprobada en `docs/specs/` y Zod schemas previos.
2. **GitFlow Estricto:** Trabajo en `feature/*` desde `develop`. Merge a `develop` solo tras 3 auditorías en `APROBADO`.
3. **Cero Exposición de UI & Auth Segura:** Dual-token JWT (`15m` / `7d` rotatorio en DB) en cookies `HttpOnly`, Next.js Edge Guard (`jose`), verificación inmediata de `is_active` y cambio obligatorio en primer login (`must_change_password`).
4. **RBAC y Escritura Ciega:** Roles `ADMIN` y `SELLER` ("Vendedor"). `SELLER` puede crear joyas ingresando `arrival_price` (con `sale_price` sugerido editable), pero post-creación el API jamás le retorna `arrival_price` ni `profit` ni le permite editar precios.
5. **Perfil Inmutable en Identidad:** Todo usuario edita su nombre, teléfono, avatar opcional y contraseña, nunca `email`, `role` ni `is_active`.
6. **Cálculo Contable en Servidor:** Moneda default `USD` (0 decimales visibles en UI, `NUMERIC(12,2)` interno). `profit = sale_price - arrival_price` calculado en servidor; ganancia sugerida default `$150` configurable en Settings.
7. **Desacoplamiento Hexagonal:** Módulos nunca importan tablas o repositorios ajenos; solo puertos In/Out. Cero hexadecimales en JSX; inventario con vista conmutable Cuadrícula ↔ Tabla y **sin tarjetas KPI**.

---

### 3. Modelo de Dominio y Expansión Futura
* **Preparación Multi-Sucursal Invisible:** Tabla `branches` con sede única `"Casa Matriz"` (`BranchContextPort`), separando catálogo maestro (`jewels`) del stock por sede (`branch_inventory`) e historial inmutable (`inventory_movements`).
* **Catálogos Normalizados:** `categories` y `materials` administrables por `ADMIN` con presets iniciales de joyería.
* **Inventario de Joyas:** SKU único autogenerado editable (`JOY-XXXX`), 1 fotografía principal opcional (WebP <= 15 MB; avatar <= 5 MB), peso en gramos (`>0`), stock entero (`>=0`) con alerta configurable de stock bajo y Soft-Delete (`deleted_at`).
* **Bootstrap Idempotente:** `pnpm db:seed` crea primer `ADMIN`, `"Casa Matriz"`, `store_settings` y catálogos base.

---

### 4. Estado Actual del Roadmap
* [x] **Fase 0 (Modelado `/grill-me`):** Decisiones arquitectónicas, seguridad, roles, dominio de joyería y UI consolidadas.
* [x] **Fase 1 (Gobernanza SDD & Specs Base):** `GEMINI.md`, `MEMORY.md` y specs `01` a `06` formalizadas en `docs/specs/`.
* [x] **Fase 2 (Monorepo, Docker Infra & Shared Schemas):** Turborepo, pnpm, Docker Postgres 16 (5433) y `@alex-joyeria/shared-schemas` (10/10 tests).
* [x] **Fase 3 (Kernel NestJS, Drizzle Schema & Seed):** Esquema PostgreSQL 16 (9 tablas), migración aplicada, `MediaStoragePort` (WebP/Sharp), `BranchContextPort` y `db:seed` idempotente (14/14 tests).
* [x] **Fase 4 (Auth JWT & Staff Module):** Login dual-token `HttpOnly`, rotación, `must_change_password`, RBAC, revocación inmediata `is_active` y Perfil (`email` inmutable) (22/22 tests).
* [x] **Fase 5 (Catalog Config, Settings & Jewels Inventory):** Categorías, materiales, ganancia default `$150`, inventario SKU/WebP, escritura ciega `SELLER`, ledger atómico `FOR UPDATE` (25/25 tests).
* [x] **Fase 6 (Frontend ALEX JOYERÍA Light/Dark):** Next.js 14 App Router, Edge Middleware (`jose`), paleta `#ddbe78` (0 hex JSX), Login, Inventario Cuadrícula/Tabla sin KPIs, Personal, Perfil y Settings.
* [x] **Fase 7 (Docker Full Multi-Stage & Hardening):** Dockerfiles multi-stage (`turbo prune`), volumen `/data/uploads`, perfil `full` healthy y 3/3 Auditorías en `APROBADO`.
* [x] **Impeccable & Design Context:** `apps/web/PRODUCT.md`, mapa compacto `apps/web/DESIGN.md` (`.impeccable/design-full.md`), `design.json` v2, `buildPath: "code"` y `doctor` limpio (`0` hallazgos).
* [x] **Fase 8 (Settings Hub, Sub-rutas & Auth Hardening):** `/settings` como Hub en 3 bloques (`Operación y Finanzas`, `Equipo y Accesos`, `Catálogos`), sub-rutas `/settings/{finance,operations,staff,categories,materials}` con barra contextual en 1 click y `?action=create`, `Personal` fuera del sidebar (`/staff` redirige), `PATCH /settings` parcial, guardas Open Redirect + `mustChangePassword` (10/10 schemas + 18/18 API tests, 3/3 Auditorías `APROBADO`).
* [x] **Fase 9 (Inventario Interno UX, Ordenamiento & Tokens RGB):** `/inventory` solo interno (vista mostrador futura será ruta aparte), `sortBy` en servidor (`newest`, `stock_asc`, `name_asc`, `sale_price_desc`, `sale_price_asc`), apertura de detalle por click en tarjeta/fila, badge `%` margen solo `ADMIN`, vista previa viva de stock + chips de motivo + `Dialog` modal con focus trap apilado, recuperación de foto post-creación con `Quitar foto`, fallback `JewelImage`, tokens `--*-rgb` + `--scrim-rgb` en `globals.css`/`tailwind.config.ts` y áreas táctiles `>= 44px` en `< 768px` (10/10 schemas + 19/19 API tests, DOM Playwright verde, 3/3 Auditorías `APROBADO`).
* [x] **Fase 10 (Flujos de Cuenta UX, Perfil Parcial & Guard Hardening):** `/login` y `/change-password` unificados con `ThemeToggleButton`, errores inline con `aria-describedby`, `PasswordField` (`>= 44px` en `< 768px`) y `autoComplete` estándar; `/profile` dividido en 2 formularios independientes (`Información Personal` vs `Seguridad y Contraseña`) con `PATCH /api/v1/profile` parcial en API/Zod, validación cliente `validateUploadImageFile` (`JPG/PNG/WebP <= 5 MB`), `JwtAuthGuard` limpiando cookies en `USER_INACTIVE`/`SESSION_REVOKED` y `api-client.ts` limitando silent refresh a ausencia/expiración del access token (10/10 schemas + 19/19 API tests, DOM Playwright verde, 3/3 Auditorías `APROBADO`).
* [x] **Fase 11 (Ajustes Formulario Joya & Upload 15 MB):** Límite de imagen elevado a **15 MB** (`MAX_JEWEL_IMAGE_BYTES`) solo en Inventario manteniendo **5 MB** (`MAX_AVATAR_IMAGE_BYTES`) en `/profile` (Multer + `MediaStoragePort` + `DomainExceptionFilter` `413` en Español + cliente), reemplazo de `Sugerir` por botón `RefreshCw` junto a `Precio de venta` (creación `ADMIN`/`SELLER` y edición `ADMIN` preservando Escritura Ciega, deshabilitado si `arrivalPrice <= 0` o vacío, reactivando vínculo automático), eliminación de vista previa de ganancia en formulario y suites E2E aisladas con usuarios efímeros (11/11 schemas + 20/20 API tests, DOM Playwright verde, 3/3 Auditorías `APROBADO`).
* [x] **Fase 12 (Módulo POS ACID, Estrategias Pago/Moneda, Descuentos & Historial `/pos/sales`):** Módulo hexagonal `sales` + migración `0001_organic_red_wolf.sql` (`sales`, `sale_items`, `sales_number_seq`, movimientos `SALE`/`SALE_VOID`), serialización ACID anti-doble-venta con `pg_advisory_xact_lock` + orden determinístico `FOR UPDATE` sobre `branch_inventory` + `idempotency_key`, regla de descuento ciego para `ADMIN`/`SELLER` (`unit_price >= arrival_price`, check DB `chk_sale_items_not_below_arrival` y `SELLER` sin ver costos ni márgenes), `PaymentMethodStrategy` (`CASH`) y `CurrencyConversionStrategy` (`USD`/`BOB` con vuelto en moneda cobrada), `/pos` (catálogo + ticket + recibo imprimible `@media print` Light/Dark + toggle `Comprador casual`), `/pos/sales` (historial + anulación atómica `ADMIN`), landing post-login de `SELLER` en `/pos` (12/12 schemas + 27/27 API tests, DOM Playwright 11/11 checks verde, 3/3 Auditorías `APROBADO`).
* [x] **Fase 13 (SKU Inmutable, Normalización Cards POS & Comprobante Boutique Sin Bordes):** Código SKU 100% autogenerado por el sistema (`JOY-XXXX`) y de solo lectura; normalización de tarjetas POS con proporción fija `aspect-[4/3]`, `overflow-hidden`, `object-cover` y alturas uniformes; rediseño del comprobante `SaleReceiptDialog` en layout de ticket retail centrado (420px), cabecera con fecha y hora explícitas (`DD/MM/YYYY · HH:mm`), nombre de joya destacado en `text-base font-bold` sobre SKU/material `text-xs`, totales jerarquizados, eliminación total de bordes negros en pantalla e impresión (`@page`, `print:border-none`, `print:shadow-none`, `border-dashed`) (12/12 schemas + 27/27 API tests, DOM Playwright verde, 3/3 Auditorías `APROBADO`).
* [x] **Fase 14 (Mostrador de Exhibición Público `/catalogo` & Ciclo de Publicación):** Catálogo boutique público (`/catalogo`) sin autenticación (bypass Edge Middleware), endpoints dedicados (`GET /public/showcase` y `/config`) con proyección ciega estricta (solo joyas con `is_published = true AND deleted_at IS NULL AND stock > 0`, sin fuga de costos, márgenes ni stock de bodega; taxonomías solo activas), chips de categorías accesibles (`role="group"`, `aria-pressed`), cards `aspect-[4/3]` navegables por teclado, visor modal con zoom `>= 44px` y CTA WhatsApp; ciclo de publicación en `/inventory` (`is_published: boolean`, badge `Publicada`/`Borrador`, switch de publicación en drawer, filtro por estado y toolbar flotante responsive para acciones masivas `PATCH /jewels/bulk-publish`) (13/13 schemas + 30/30 API tests, 3/3 Auditorías `APROBADO`).
* [x] **Fase 15 (Landing Raíz `/` en Mostrador & Botón de Acceso Dinámico por Rol):** Redirección universal de la ruta raíz `/` hacia el catálogo público `/catalogo` (Edge Middleware + `page.tsx`), bypass público en `auth-context.tsx` ante 401 para permitir navegación anónima sin expulsar a `/login`; cabecera de `/catalogo` con botón contextual dinámico: visitantes ven `"Ingresar"` (`/login` con ícono `LogIn`), `ADMIN` ve `"Panel Administrativo"` (`/inventory` con ícono `LayoutDashboard`) y `SELLER` ve `"Punto de Venta"` (`/pos` con ícono `Store`) vía `getDefaultHomePath`, con tokens accesibles (`border-brand-gold/40 bg-accent-surface text-accent-foreground`), variantes responsivas móviles (`Panel` / `POS`) y skeleton de altura alineada (`h-11 md:h-9`) (3/3 Auditorías `APROBADO`).
* [x] **Fase 16 (Sistema de Diseño Éclat — Paleta D "Oro Champán"):** Adaptación integral de `apps/web` a `docs/specs/05-design-system.md` y `DESIGN.md`: tipografías `Bodoni Moda Variable` (`font-display`) y `Hanken Grotesk Variable` (`font-sans`, `tabular-nums`) empaquetadas vía `@fontsource-variable/*`, tokens marfil/ébano/oro champán (`--goldg`, `--on-gold`, `.btn-gold-shine`, `.gold-ring-border` en `globals.css`), Hero en `/catalogo` con `HeroFacetCanvas` interactivo (haz 2D facetado, DPR `<= 2`, pausa off-screen, `prefers-reduced-motion`) y `HeroSparkles`, pedestales arqueados *"Arch Stage"* en cards y visor modal, tarjetas Atelier (`rounded-[32px]`) en `/login` y `/change-password`, terminal POS con áreas táctiles `>= 48px` y CTA dorado exclusivo en `Confirmar Venta`, e Inventario sin KPIs con `BrandLogo` en contraste WCAG AA (`13/13` schemas + `29/29` API tests, `next build` limpio, 3/3 Auditorías `APROBADO`).

---

### 5. Índice de Especificaciones (Fuentes de Verdad)
* [GEMINI.md](file:///C:/Users/USUARIO/Desktop/proyectos_personales/julieth/joyeria/GEMINI.md) — Manual Operativo y Protocolo SDD.
* [01-architecture.md](file:///C:/Users/USUARIO/Desktop/proyectos_personales/julieth/joyeria/docs/specs/01-architecture.md) — Arquitectura Hexagonal, Monorepo y Expansión.
* [02-database-schema.md](file:///C:/Users/USUARIO/Desktop/proyectos_personales/julieth/joyeria/docs/specs/02-database-schema.md) — Esquema PostgreSQL 16, Drizzle ORM y ERD.
* [03-auth-security.md](file:///C:/Users/USUARIO/Desktop/proyectos_personales/julieth/joyeria/docs/specs/03-auth-security.md) — Auth JWT, Revocación Inmediata, RBAC y Escritura Ciega.
* [04-features-mvp.md](file:///C:/Users/USUARIO/Desktop/proyectos_personales/julieth/joyeria/docs/specs/04-features-mvp.md) — Especificación Funcional del MVP.
* [05-design-system.md](file:///C:/Users/USUARIO/Desktop/proyectos_personales/julieth/joyeria/docs/specs/05-design-system.md) — Sistema de Diseño `#ddbe78` (Light & Dark) y UI/UX.
* [06-docker-deployment.md](file:///C:/Users/USUARIO/Desktop/proyectos_personales/julieth/joyeria/docs/specs/06-docker-deployment.md) — Contenerización Docker Compose v2 y Volúmenes.
