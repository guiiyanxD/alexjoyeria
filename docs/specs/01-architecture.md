# SPEC-001: Arquitectura de Alto Nivel, Monorepo y Diseño Modular Hexagonal

| Metadato | Detalle |
| :--- | :--- |
| **Documento ID** | `SPEC-001-ARCHITECTURE` |
| **Título** | Arquitectura del Sistema, Monolito Modular y Patrón Hexagonal por Feature |
| **Estado** | `Aprobado` (Consensuado vía `/grill-me`) |
| **Versión** | `1.0.0` |
| **Fecha de Creación** | Noviembre 2026 |
| **Proyecto** | ALEX JOYERÍA — Gestión de Inventario y Personal |
| **Metodología** | Spec-Driven Development (SDD) |

---

## 1. Visión y Principios Arquitectónicos

**ALEX JOYERÍA** es un sistema web a medida (*single-store*, sin multi-tenancy ni claves BYOK) diseñado para controlar el personal y el inventario de la joyería con simplicidad operativa hoy y capacidad de expansión orgánica hacia ventas/POS, caja, reparaciones y múltiples sucursales en el futuro.

### Principios Rectores
1. **Desacoplamiento Frontend / Backend con Contratos Compartidos:** Monorepo Turborepo (`pnpm workspaces`) con `apps/api` (NestJS), `apps/web` (Next.js App Router) y `packages/shared-schemas` (Zod).
2. **Arquitectura Hexagonal por Feature (Ports & Adapters):** El núcleo de dominio (`domain/`) permanece puro y libre de imports de NestJS, Drizzle u otras librerías externas.
3. **SOLID, Alta Cohesión y Bajo Acoplamiento:** Casos de uso pequeños, interfaces segregadas por capacidad (puertos `in`/`out`) e inversión de dependencias explícita.
4. **Lean Code (Cero Sobreingeniería):** Sin Redis, sin colas BullMQ ni multi-tenancy en esta etapa. Todo componente de infraestructura se introduce solo cuando el negocio lo exige.
5. **Preparación para Expansión Sin Cirugía de Esquema:**
   * Separación explícita entre **Catálogo Maestro de Joyas** (`jewels`) y **Stock por Sede** (`branch_inventory` + `inventory_movements`), ligada a una tabla `branches` con sede única invisible en UI (`Casa Matriz`).
   * Puertos desacoplados para almacenamiento multimedia (`MediaStoragePort`), resolución de sede (`BranchContextPort`) y mutación transaccional de stock.
6. **Convención Lingüística:** Código fuente, nombres de tablas/columnas, rutas REST, DTOs y símbolos de dominio en **Inglés**; interfaz de usuario, mensajes funcionales y documentación SDD en **Español**.

---

## 2. Topología Macro: Monolito Modular en Turborepo

```mermaid
flowchart TD
    subgraph Client["Cliente Web & Dispositivos"]
        Browser["Desktop / Tablet / Móvil"]
    end

    subgraph WebApp["apps/web — Next.js App Router"]
        EdgeGuard["Edge Middleware (jose JWT Guard)"]
        UI["UI Tailwind + shadcn/ui (Light/Dark #ddbe78)"]
    end

    subgraph ApiApp["apps/api — Monolito Modular Hexagonal (NestJS)"]
        Kernel["Shared Kernel (Auth/RBAC Guards, ZodPipe, StoragePort, BranchContextPort)"]
        subgraph Features["Módulos / Hexágonos Autocontenidos"]
            M_AUTH["auth (Login, Refresh, Primer Ingreso)"]
            M_STAFF["staff (Personal, Activar/Desactivar, Perfil)"]
            M_CAT["catalog-config (Categorías & Materiales)"]
            M_SET["settings (Moneda, Ganancia Default, Umbral Stock)"]
            M_INV["inventory (Joyas, Stock por Sede, Movimientos, Publicación & Mostrador)"]
            M_SAL["sales (POS, Estrategias Pago/Moneda, Ventas ACID)"]
        end
    end

    subgraph Shared["packages/shared-schemas"]
        Zod["Esquemas Zod + Tipos + Formateadores"]
    end

    subgraph Infra["Capa de Persistencia y Media"]
        PG[("PostgreSQL 16 + Drizzle ORM")]
        Disk["Volumen Persistente /data/uploads (WebP)"]
    end

    Browser --> EdgeGuard --> UI
    Customer["Cliente / Mostrador Público"] --> EdgeGuard -->|Ruta Pública /catalogo| UI
    UI -->|REST JSON + Cookies HttpOnly| Kernel
    UI -->|GET /api/v1/public/showcase (Sin Auth)| Kernel
    Kernel --> Features
    Features --> PG
    M_INV --> Disk
    M_STAFF --> Disk
    Shared -.-> WebApp
    Shared -.-> ApiApp
```

---

## 3. Estructura del Monorepo

```text
joyeria/
├── assets/
│   └── logo.jpeg                       # Logotipo maestro de ALEX JOYERÍA
├── apps/
│   ├── api/                            # Backend NestJS (Puerto 4000)
│   │   ├── src/
│   │   │   ├── common/                 # Kernel: Drizzle, Guards, Filters, StoragePort, BranchContextPort
│   │   │   └── modules/
│   │   │       ├── auth/
│   │   │       ├── staff/
│   │       │       ├── catalog-config/
│   │       │       ├── settings/
│   │       │       ├── inventory/
│   │       │       └── sales/          # POS ACID, Estrategias Pago/Moneda, Ventas
│   │   └── drizzle/                    # Migraciones SQL y seed idempotente
│   └── web/                            # Frontend Next.js App Router (Puerto 3000)
│       ├── public/images/              # Logo e imágenes estáticas
│       └── src/
│           ├── app/                    # Rutas públicas (/login, /change-password) y privadas
│           ├── components/             # UI atómica shadcn/ui + layout + vistas de dominio
│           ├── lib/                    # Cliente HTTP tipado, helpers de sesión y formato
│           └── middleware.ts           # Cero Exposición UI con jose
├── packages/
│   └── shared-schemas/                 # Contratos Zod, enums y tipos compartidos
├── docs/
│   └── specs/                          # Especificaciones SDD 01..06
├── docker/                             # init.sql y Dockerfiles multi-stage
├── docker-compose.yml                  # Perfiles infra y full
├── turbo.json
├── package.json
├── GEMINI.md
└── MEMORY.md
```

---

## 4. Taxonomía de Módulos y Regla de Comunicación

| Módulo (`apps/api/src/modules/`) | Responsabilidad de Negocio | Entidades Principales | Puertos Externos Aislados |
| :--- | :--- | :--- | :--- |
| `auth` | Login email/password, dual-token JWT, rotación refresh token, primer ingreso obligatorio (`must_change_password`). | `RefreshToken`, `AuthSession` | `PasswordHasherPort` (Argon2id), `TokenServicePort` (`jose`) |
| `staff` | Gestión de personal por `ADMIN` (alta, activar/desactivar, reset password) y autogestión de perfil (email inmutable). | `StaffUser`, `UserProfile` | `PasswordHasherPort`, `SessionRevocationPort`, `MediaStoragePort` |
| `catalog-config` | Administración de catálogos maestros de joyería para evitar duplicados y habilitar filtros limpios. | `Category`, `Material` | Repositorios Drizzle |
| `settings` | Configuración global de la tienda (moneda, 0 decimales UI, ganancia sugerida `$150`, umbral de stock bajo). | `StoreSettings` | Repositorio Drizzle |
| `inventory` | Gestión integral de joyas (SKU, foto WebP, peso, precios, ganancia en servidor, escritura ciega `SELLER`, stock por sede e historial inmutable). | `Jewel`, `BranchInventory`, `InventoryMovement` | `MediaStoragePort` (`sharp` + disk), `BranchContextPort`, `SettingsReaderPort`, `InventorySaleStockPort` |
| `sales` | Punto de venta POS ACID (`FOR UPDATE` ordenado + `idempotencyKey`), descuentos protegidos, estrategias de pago (`CASH`) y moneda (`$`/`Bs`), historial y anulación `ADMIN`. | `Sale`, `SaleItem` | `InventorySaleStockPort`, `BranchContextPort`, `PaymentMethodStrategy`, `CurrencyConversionStrategy` |
| `exchange-rate` | Proxy seguro y caché TTL (5 min) del tipo de cambio paralelo (`parallel`) desde la API externa Wavesoft para visualización en el shell privado y autocompletado rápido en POS. | `ParallelExchangeRateSnapshot` | `ParallelExchangeRateGatewayPort` (`WavesoftExchangeRateAdapter`) |

### Regla de Oro de Comunicación Inter-Módulos
1. Un módulo **NUNCA** importa repositorios, esquemas Drizzle ni modelos internos de otro módulo.
2. La comunicación entre módulos se realiza únicamente mediante **Puertos de Entrada / Puertos de Lectura** expuestos explícitamente (por ejemplo, `inventory` consulta `SettingsReaderPort` para obtener `defaultProfitAmount` y `auth` consulta `StaffAuthReaderPort` o `SessionRevocationPort`).

---

## 5. Micro-Arquitectura Hexagonal por Feature

Cada feature bajo `apps/api/src/modules/<feature>/` sigue esta estructura de 3 capas:

```text
apps/api/src/modules/<feature>/
├── domain/                             # CAPA 1: Dominio puro (0 imports de NestJS/Drizzle/Zod)
│   ├── entities/                       # Entidades ricas e invariantes (ej. Jewel, StaffUser)
│   ├── value-objects/                  # VOs inmutables (ej. Money, WeightGrams, SkuCode)
│   └── exceptions/                     # Excepciones semánticas (ej. ImmutableEmailException)
├── application/                        # CAPA 2: Casos de uso y contratos abstractos
│   ├── ports/
│   │   ├── in/                         # Interfaces/Tokens de casos de uso
│   │   └── out/                        # Puertos hacia persistencia/storage/otros módulos
│   └── use-cases/                      # Orquestación pura de reglas de negocio
└── infrastructure/                     # CAPA 3: Adaptadores concretos
    ├── persistence/                    # Repositorios Drizzle + mappers Domain <-> Row
    ├── http/                           # Controllers NestJS, Guards RBAC, Presenters/Projectors por rol
    └── <feature>.module.ts             # Cableado Dependency Injection (DI)
```

---

## 6. Ruta de Expansión Futura

| Expansión Futura | Cómo lo soporta la arquitectura actual sin reescribir el núcleo |
| :--- | :--- |
| **Múltiples Sucursales** | `branches` ya existe; `branch_inventory` e `inventory_movements` ya usan `branch_id`. Basta activar el CRUD de sedes y extender `BranchContextPort` para resolver el header/selección de sede autorizada. |
| **Módulo de Ventas / POS** | Nuevo módulo `sales` que invoque el puerto transaccional de `inventory` (`decrementStockWithLock` con `SELECT ... FOR UPDATE`) para garantizar atomicidad sin sobreventa ni stock negativo. |
| **Storage en la Nube (S3 / R2)** | Implementar `S3MediaStorageAdapter` cumpliendo `MediaStoragePort` y reemplazar la inyección en el módulo kernel sin tocar casos de uso ni UI. |
| **Códigos de Barra / Etiquetas** | El campo `sku` único (`JOY-XXXX`) ya existe e indexado; solo se agrega generador de etiquetas/escáner sobre el filtro de búsqueda existente. |
