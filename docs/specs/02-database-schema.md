# SPEC-002: Esquema Relacional de Base de Datos y Persistencia

| Metadato | Detalle |
| :--- | :--- |
| **Documento ID** | `SPEC-002-DATABASE-SCHEMA` |
| **Título** | Esquema Relacional PostgreSQL 16, Drizzle ORM, Precisión Financiera y Expansión |
| **Estado** | `Aprobado` (Consensuado vía `/grill-me`) |
| **Versión** | `1.0.0` |
| **Fecha de Creación** | Noviembre 2026 |
| **Proyecto** | ALEX JOYERÍA |
| **Motor / ORM** | PostgreSQL 16 + Drizzle ORM + Drizzle Kit |

---

## 1. Principios de Persistencia

1. **Identificadores UUIDv7:** Todas las claves primarias (`id`) usan UUIDv7 generados en aplicación/dominio para mantener orden cronológico e índices B-Tree compactos.
2. **Precisión Numérica Exacta:**
   * Valores monetarios (`arrival_price`, `sale_price`, `profit`, `default_profit_amount`): **`NUMERIC(12,2)`**. En UI se muestran con **0 decimales** por defecto, manteniendo cálculo exacto en servidor.
   * Peso de joyas (`weight_grams`): **`NUMERIC(10,3)`** (soporta desde milésimas de gramo hasta piezas pesadas, ej. `4.500`).
3. **Separación Catálogo vs Stock por Sede:**
   * `jewels` almacena los atributos intrínsecos de la joya (SKU, foto, nombre, categoría, material, peso, precios, ganancia).
   * `branch_inventory` almacena el `stock` por `(branch_id, jewel_id)`.
   * Hoy existe 1 sede por defecto (`Casa Matriz`, `is_default = true`), invisible en la UI.
4. **Historial Inmutable de Movimientos:** Toda variación de stock registra una fila append-only en `inventory_movements` (sin `updated_at` ni `deleted_at`).
5. **Borrado Lógico y Trazabilidad:** `jewels` utiliza `deleted_at TIMESTAMPTZ NULL` para preservar referencias históricas de movimientos y auditoría; `users` usa `is_active BOOLEAN` para restringir acceso sin perder autoría histórica (`created_by_id`, `user_id`).

---

## 2. Diagrama Entidad-Relación (ERD)

```mermaid
erDiagram
    BRANCHES ||--o{ BRANCH_INVENTORY : "mantiene stock"
    BRANCHES ||--o{ INVENTORY_MOVEMENTS : "registra movimientos"
    BRANCHES ||--o{ SALES : "opera ventas"
    USERS ||--o{ REFRESH_TOKENS : "posee sesiones"
    USERS ||--o{ JEWELS : "crea"
    USERS ||--o{ INVENTORY_MOVEMENTS : "ejecuta"
    USERS ||--o{ SALES : "vende"
    CATEGORIES ||--o{ JEWELS : "clasifica"
    MATERIALS ||--o{ JEWELS : "compone"
    JEWELS ||--o{ BRANCH_INVENTORY : "tiene existencia"
    JEWELS ||--o{ INVENTORY_MOVEMENTS : "traza"
    JEWELS ||--o{ SALE_ITEMS : "se vende en"
    SALES ||--|{ SALE_ITEMS : "contiene"

    BRANCHES {
        uuid id PK
        varchar code UK
        varchar name
        boolean is_default
        boolean is_active
    }

    USERS {
        uuid id PK
        varchar email UK
        varchar password_hash
        varchar full_name
        varchar phone
        varchar avatar_path
        varchar role
        boolean is_active
        boolean must_change_password
        integer token_version
        timestamptz created_at
        timestamptz updated_at
    }

    REFRESH_TOKENS {
        uuid id PK
        uuid user_id FK
        uuid family_id
        varchar token_hash UK
        timestamptz expires_at
        timestamptz revoked_at
        timestamptz created_at
    }

    STORE_SETTINGS {
        uuid id PK
        varchar store_name
        varchar currency_code
        varchar currency_symbol
        integer display_decimals
        numeric default_profit_amount
        integer low_stock_threshold
        varchar whatsapp_phone
        varchar whatsapp_message_template
        timestamptz updated_at
    }

    CATEGORIES {
        uuid id PK
        varchar name UK
        varchar slug UK
        boolean is_active
    }

    MATERIALS {
        uuid id PK
        varchar name UK
        varchar slug UK
        boolean is_active
    }

    JEWELS {
        uuid id PK
        varchar sku UK
        varchar name
        text description
        uuid category_id FK
        uuid material_id FK
        numeric weight_grams
        numeric arrival_price
        numeric sale_price
        numeric profit
        varchar image_path
        uuid created_by_id FK
        timestamptz created_at
        timestamptz updated_at
        timestamptz deleted_at
    }

    BRANCH_INVENTORY {
        uuid id PK
        uuid branch_id FK
        uuid jewel_id FK
        integer stock
        integer min_stock_alert
        timestamptz updated_at
    }

    INVENTORY_MOVEMENTS {
        uuid id PK
        uuid branch_id FK
        uuid jewel_id FK
        uuid user_id FK
        varchar type
        integer quantity_delta
        integer previous_stock
        integer new_stock
        varchar reason
        timestamptz created_at
    }

    SALES {
        uuid id PK
        uuid branch_id FK
        uuid seller_id FK
        varchar sale_number UK
        uuid idempotency_key UK
        varchar status
        boolean is_casual_customer
        varchar customer_name
        varchar customer_phone
        varchar payment_method
        varchar payment_currency
        numeric exchange_rate
        numeric subtotal_amount
        numeric discount_total_amount
        numeric total_amount
        numeric total_arrival_cost
        numeric total_profit
        numeric paid_total_amount
        numeric amount_tendered
        numeric change_amount
        timestamptz voided_at
        uuid voided_by_id FK
        varchar void_reason
        timestamptz created_at
    }

    SALE_ITEMS {
        uuid id PK
        uuid sale_id FK
        uuid jewel_id FK
        varchar jewel_sku
        varchar jewel_name
        varchar category_name
        varchar material_name
        numeric weight_grams
        integer quantity
        numeric official_unit_price
        numeric unit_discount
        numeric unit_price
        numeric unit_arrival_price
        numeric line_total
        numeric line_profit
    }
```

---

## 3. Definición DDL de Tablas (PostgreSQL 16)

### 3.1. `branches` (Sede única por defecto; preparada para expansión)
```sql
CREATE TABLE branches (
    id          UUID PRIMARY KEY,
    code        VARCHAR(32) NOT NULL UNIQUE,
    name        VARCHAR(120) NOT NULL,
    is_default  BOOLEAN NOT NULL DEFAULT FALSE,
    is_active   BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Garantiza exactamente una sede marcada como default
CREATE UNIQUE INDEX uq_branches_single_default ON branches (is_default) WHERE is_default = TRUE;
```

### 3.2. `users` (Personal de la Joyería)
```sql
CREATE TABLE users (
    id                    UUID PRIMARY KEY,
    email                 VARCHAR(255) NOT NULL,
    password_hash         TEXT NOT NULL,
    full_name             VARCHAR(150) NOT NULL,
    phone                 VARCHAR(40) NULL,
    avatar_path           VARCHAR(255) NULL,
    role                  VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'SELLER')),
    is_active             BOOLEAN NOT NULL DEFAULT TRUE,
    must_change_password  BOOLEAN NOT NULL DEFAULT TRUE,
    token_version         INTEGER NOT NULL DEFAULT 1,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Unicidad case-insensitive sobre email inmutable
CREATE UNIQUE INDEX uq_users_email_lower ON users (LOWER(email));
CREATE INDEX idx_users_role_active ON users (role, is_active);
```

### 3.3. `refresh_tokens` (Sesiones rotatorias y revocación de familia)
```sql
CREATE TABLE refresh_tokens (
    id          UUID PRIMARY KEY,
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    family_id   UUID NOT NULL,
    token_hash  VARCHAR(128) NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ NOT NULL,
    revoked_at  TIMESTAMPTZ NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_refresh_tokens_user_active ON refresh_tokens (user_id) WHERE revoked_at IS NULL;
CREATE INDEX idx_refresh_tokens_family ON refresh_tokens (family_id);
```

### 3.4. `store_settings` (Configuración singleton de ALEX JOYERÍA)
```sql
CREATE TABLE store_settings (
    id                        UUID PRIMARY KEY,
    store_name                VARCHAR(120) NOT NULL DEFAULT 'ALEX JOYERÍA',
    currency_code             VARCHAR(10) NOT NULL DEFAULT 'USD',
    currency_symbol           VARCHAR(10) NOT NULL DEFAULT '$',
    display_decimals          SMALLINT NOT NULL DEFAULT 0 CHECK (display_decimals BETWEEN 0 AND 2),
    default_profit_amount     NUMERIC(12,2) NOT NULL DEFAULT 150.00 CHECK (default_profit_amount >= 0),
    low_stock_threshold       INTEGER NOT NULL DEFAULT 3 CHECK (low_stock_threshold >= 0),
    whatsapp_phone            VARCHAR(20) NULL CHECK (whatsapp_phone IS NULL OR whatsapp_phone ~ '^[1-9][0-9]{7,14}$'),
    whatsapp_message_template VARCHAR(500) NULL,
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### 3.5. `categories` y `materials` (Catálogos Maestros Normalizados)
```sql
CREATE TABLE categories (
    id          UUID PRIMARY KEY,
    name        VARCHAR(80) NOT NULL,
    slug        VARCHAR(96) NOT NULL UNIQUE,
    is_active   BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_categories_name_lower ON categories (LOWER(name));

CREATE TABLE materials (
    id          UUID PRIMARY KEY,
    name        VARCHAR(80) NOT NULL,
    slug        VARCHAR(96) NOT NULL UNIQUE,
    is_active   BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_materials_name_lower ON materials (LOWER(name));
```

### 3.6. `jewels` (Catálogo Maestro de Joyas)
```sql
CREATE TABLE jewels (
    id             UUID PRIMARY KEY,
    sku            VARCHAR(40) NOT NULL,
    name           VARCHAR(160) NOT NULL,
    description    TEXT NULL,
    category_id    UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    material_id    UUID NOT NULL REFERENCES materials(id) ON DELETE RESTRICT,
    weight_grams   NUMERIC(10,3) NOT NULL CHECK (weight_grams > 0),
    arrival_price  NUMERIC(12,2) NOT NULL CHECK (arrival_price >= 0),
    sale_price     NUMERIC(12,2) NOT NULL CHECK (sale_price >= 0),
    profit         NUMERIC(12,2) NOT NULL,
    image_path     VARCHAR(255) NULL,
    is_published   BOOLEAN NOT NULL DEFAULT TRUE,
    created_by_id  UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at     TIMESTAMPTZ NULL
);

CREATE UNIQUE INDEX uq_jewels_sku_active ON jewels (UPPER(sku)) WHERE deleted_at IS NULL;
CREATE INDEX idx_jewels_active_filters ON jewels (category_id, material_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_jewels_name_active ON jewels (LOWER(name)) WHERE deleted_at IS NULL;
CREATE INDEX idx_jewels_public_showcase ON jewels (is_published, category_id, material_id) WHERE deleted_at IS NULL AND is_published = TRUE;
```

### 3.7. `branch_inventory` (Existencias por Sede)
```sql
CREATE TABLE branch_inventory (
    id               UUID PRIMARY KEY,
    branch_id        UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    jewel_id         UUID NOT NULL REFERENCES jewels(id) ON DELETE RESTRICT,
    stock            INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    min_stock_alert  INTEGER NULL CHECK (min_stock_alert >= 0),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (branch_id, jewel_id)
);

CREATE INDEX idx_branch_inventory_stock ON branch_inventory (branch_id, stock);
```

### 3.8. `inventory_movements` (Libro Mayor Inmutable de Movimientos)
```sql
CREATE TABLE inventory_movements (
    id              UUID PRIMARY KEY,
    branch_id       UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    jewel_id        UUID NOT NULL REFERENCES jewels(id) ON DELETE RESTRICT,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    type            VARCHAR(24) NOT NULL CHECK (type IN ('INITIAL_LOAD', 'RESTOCK', 'ADJUSTMENT_IN', 'ADJUSTMENT_OUT', 'CORRECTION', 'SALE', 'SALE_VOID')),
    quantity_delta  INTEGER NOT NULL CHECK (quantity_delta <> 0),
    previous_stock  INTEGER NOT NULL CHECK (previous_stock >= 0),
    new_stock       INTEGER NOT NULL CHECK (new_stock >= 0),
    reason          VARCHAR(240) NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_inv_movements_jewel_date ON inventory_movements (jewel_id, created_at DESC);
CREATE INDEX idx_inv_movements_branch_date ON inventory_movements (branch_id, created_at DESC);
```

### 3.9. `sales` (Cabecera Transaccional POS ACID + Idempotencia)
```sql
CREATE SEQUENCE IF NOT EXISTS sales_number_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE sales (
    id                    UUID PRIMARY KEY,
    branch_id             UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    seller_id             UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    sale_number           VARCHAR(32) NOT NULL UNIQUE,
    idempotency_key       UUID NOT NULL UNIQUE,
    status                VARCHAR(20) NOT NULL DEFAULT 'COMPLETED' CHECK (status IN ('COMPLETED', 'VOIDED')),
    is_casual_customer    BOOLEAN NOT NULL DEFAULT FALSE,
    customer_name         VARCHAR(150) NOT NULL,
    customer_phone        VARCHAR(40) NULL,
    payment_method        VARCHAR(20) NOT NULL CHECK (payment_method IN ('CASH')),
    payment_currency      VARCHAR(10) NOT NULL CHECK (payment_currency IN ('USD', 'BOB')),
    exchange_rate         NUMERIC(10,2) NULL CHECK (exchange_rate IS NULL OR exchange_rate > 0),
    subtotal_amount       NUMERIC(12,2) NOT NULL CHECK (subtotal_amount >= 0),
    discount_total_amount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount_total_amount >= 0),
    total_amount          NUMERIC(12,2) NOT NULL CHECK (total_amount >= 0),
    total_arrival_cost    NUMERIC(12,2) NOT NULL CHECK (total_arrival_cost >= 0),
    total_profit          NUMERIC(12,2) NOT NULL,
    paid_total_amount     NUMERIC(12,2) NOT NULL CHECK (paid_total_amount >= 0),
    amount_tendered       NUMERIC(12,2) NOT NULL CHECK (amount_tendered >= 0),
    change_amount         NUMERIC(12,2) NOT NULL CHECK (change_amount >= 0),
    voided_at             TIMESTAMPTZ NULL,
    voided_by_id          UUID NULL REFERENCES users(id) ON DELETE RESTRICT,
    void_reason           VARCHAR(240) NULL,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_sales_branch_date ON sales (branch_id, created_at DESC);
CREATE INDEX idx_sales_seller_date ON sales (seller_id, created_at DESC);
CREATE INDEX idx_sales_status ON sales (status);
```

### 3.10. `sale_items` (Líneas Históricas de Venta)
```sql
CREATE TABLE sale_items (
    id                  UUID PRIMARY KEY,
    sale_id             UUID NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    jewel_id            UUID NOT NULL REFERENCES jewels(id) ON DELETE RESTRICT,
    jewel_sku           VARCHAR(40) NOT NULL,
    jewel_name          VARCHAR(160) NOT NULL,
    category_name       VARCHAR(80) NOT NULL,
    material_name       VARCHAR(80) NOT NULL,
    weight_grams        NUMERIC(10,3) NOT NULL CHECK (weight_grams > 0),
    quantity            INTEGER NOT NULL CHECK (quantity >= 1),
    official_unit_price NUMERIC(12,2) NOT NULL CHECK (official_unit_price >= 0),
    unit_discount       NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (unit_discount >= 0),
    unit_price          NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
    unit_arrival_price  NUMERIC(12,2) NOT NULL CHECK (unit_arrival_price >= 0),
    line_total          NUMERIC(12,2) NOT NULL CHECK (line_total >= 0),
    line_profit         NUMERIC(12,2) NOT NULL,
    CHECK (unit_price >= unit_arrival_price)
);

CREATE INDEX idx_sale_items_sale ON sale_items (sale_id);
```

---

## 4. Seed Idempotente Inicial (`pnpm db:seed`)

1. **Sede Default:** `code = 'MAIN'`, `name = 'Casa Matriz'`, `is_default = true`.
2. **Configuración Tienda:** `store_name = 'ALEX JOYERÍA'`, `currency_code = 'USD'`, `currency_symbol = '$'`, `display_decimals = 0`, `default_profit_amount = 150.00`, `low_stock_threshold = 3`.
3. **Administrador Inicial:** Leído desde `ADMIN_EMAIL` y `ADMIN_INITIAL_PASSWORD` (hasheado con Argon2id, `role = 'ADMIN'`, `must_change_password = false` o configurable).
4. **Categorías Presets:** `Anillos`, `Collares`, `Pulseras`, `Aretes`, `Dijes`, `Cadenas`, `Relojes`, `Set / Conjuntos`.
5. **Materiales Presets:** `Oro 18K`, `Oro 24K`, `Oro Blanco 18K`, `Oro Rosa 18K`, `Plata 925`, `Platino`, `Acero Quirúrgico`.
