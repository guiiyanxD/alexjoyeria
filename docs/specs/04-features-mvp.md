# SPEC-004: Especificación Funcional del MVP (ALEX JOYERÍA)

| Metadato | Detalle |
| :--- | :--- |
| **Documento ID** | `SPEC-004-FEATURES-MVP` |
| **Título** | Requerimientos Funcionales, Contratos de Flujo y Reglas de Negocio del MVP |
| **Estado** | `Aprobado` (Consensuado vía `/grill-me`) |
| **Versión** | `1.0.0` |
| **Fecha de Creación** | Noviembre 2026 |
| **Proyecto** | ALEX JOYERÍA |
| **Alcance** | Autenticación, Personal (`staff`), Perfil, Inventario de Joyas, Catálogos y Configuraciones |

---

## 1. Mapa de Rutas y Módulos del MVP

| Ruta Web (`apps/web`) | Acceso | Propósito Principal |
| :--- | :--- | :--- |
| `/login` | Público (redirige a `/inventory` si ya tiene sesión) | Inicio de sesión con email y contraseña. |
| `/change-password` | Autenticado con `mustChangePassword = true` | Cambio obligatorio de contraseña inicial en primer ingreso o tras reset. |
| `/inventory` | Autenticado (`ADMIN`, `SELLER`) | Catálogo maestro e inventario de joyas (Vista conmutable Cuadrícula ↔ Tabla, **sin tarjetas KPI**). |
| `/staff` | Solo `ADMIN` | Gestión de usuarios del personal, roles y activación/desactivación inmediata. |
| `/settings` | Solo `ADMIN` | Parámetros globales (`USD`, ganancia sugerida `$150`, umbral stock bajo) y catálogos de Categorías/Materiales. |
| `/profile` | Autenticado (`ADMIN`, `SELLER`) | Gestión de datos propios (nombre, teléfono, avatar opcional, contraseña; email inmutable). |

---

## 2. Feature 1: Autenticación, Primer Ingreso y Mi Perfil

### 2.1. Inicio de Sesión (`/login`)
* El usuario ingresa `email` y `password`.
* Si `is_active === false`, el backend responde `401 Unauthorized` con mensaje claro: *"Tu cuenta se encuentra desactivada. Contacta al administrador."*
* Si `must_change_password === true`, la aplicación redirige automáticamente a `/change-password` bloqueando el acceso al resto de rutas hasta completar el cambio de clave.

### 2.2. Mi Perfil (`/profile`)
* **Campos visibles de solo lectura (inmutables por el usuario):**
  * `Email` (siempre inmutable desde la creación).
  * `Rol` (`Administrador` o `Vendedor`).
  * `Estado de cuenta` (`Activo`).
* **Campos editables:**
  * `Nombre completo` (`fullName`).
  * `Teléfono` (`phone`, opcional).
  * `Fotografía / Avatar` (opcional, máx. 5 MB, optimizado a WebP `400x400`).
  * `Cambio de contraseña`: requiere contraseña actual + nueva contraseña + confirmación.

---

## 3. Feature 2: Módulo de Personal (`/staff`, exclusivo `ADMIN`)

### 3.1. Listado y Filtros
* Tabla/lista responsive con búsqueda por nombre o email y filtro por estado (`Todos`, `Activos`, `Inactivos`) y rol (`ADMIN`, `SELLER`).
* Muestra avatar/iniciales, nombre completo, email, rol (`Administrador` / `Vendedor`), estado (`Activo` / `Inactivo`) y fecha de alta.

### 3.2. Alta de Nuevo Usuario
* El Administrador completa:
  * `Email` (único case-insensitive, inmutable tras guardar).
  * `Nombre completo` (`fullName`).
  * `Teléfono` (opcional).
  * `Rol` (`ADMIN` — Administrador, o `SELLER` — Vendedor).
  * `Contraseña inicial` (mín. 8 caracteres, al menos 1 letra y 1 número; puede generarse una sugerencia copiable en UI).
* El usuario nace con `is_active = true` y `must_change_password = true`.

### 3.3. Activar / Desactivar Usuario y Reset Temporal
* **Toggle Activar / Desactivar:**
  * Al desactivar (`is_active = false`), el backend revoca todos los `refresh_tokens`, incrementa `token_version` y corta de inmediato cualquier sesión abierta.
  * Regla de seguridad: Un Administrador no puede desactivarse a sí mismo.
* **Restablecer Contraseña Temporal:**
  * Si un empleado olvida su clave, el `ADMIN` asigna una nueva contraseña temporal; el backend fuerza `must_change_password = true` e invalida sesiones previas.

---

## 4. Feature 3: Configuraciones y Catálogos (`/settings`, exclusivo `ADMIN`)

### 4.1. Configuración General de la Tienda (`store_settings`)
* **Nombre de tienda:** `ALEX JOYERÍA`.
* **Moneda de operación:** Configurable (por defecto `USD`, símbolo `$`).
* **Decimales mostrados en UI:** `0` por defecto (ej. `$1,250`), manteniendo almacenamiento interno `NUMERIC(12,2)`.
* **Ganancia sugerida por defecto:** `150` (`150.00` en DB). Usada para pre-calcular el precio de venta sugerido al registrar nuevas joyas.
* **Umbral global de stock bajo:** `3` unidades por defecto.

### 4.2. Catálogos Normalizados (`Categorías` y `Materiales`)
* CRUD limpio con nombre único (case-insensitive) y switch de activación/desactivación (`is_active`).
* Categorías seed iniciales: `Anillos`, `Collares`, `Pulseras`, `Aretes`, `Dijes`, `Cadenas`, `Relojes`, `Set / Conjuntos`.
* Materiales seed iniciales: `Oro 18K`, `Oro 24K`, `Oro Blanco 18K`, `Oro Rosa 18K`, `Plata 925`, `Platino`, `Acero Quirúrgico`.

---

## 5. Feature 4: Inventario de Joyas (`/inventory`)

### 5.1. Reglas de Visualización (Sin Tarjetas KPI)
* **Prohibido incluir tarjetas KPI o bloques de métricas resumen** en la cabecera del módulo de inventario (requisito explícito de negocio).
* **Cabecera operativa limpia:** Título del módulo, barra de búsqueda (por nombre o SKU), filtros por **Categoría**, **Material** y **Estado de Stock** (`Todos`, `En Stock`, `Stock Bajo`, `Agotado`), selector conmutable **Cuadrícula ↔ Tabla** (persistente en preferencia de usuario) y botón primario **`+ Nueva Joya`**.
* **Proyección de columnas según rol:**
  * **`ADMIN`:** Ve foto, SKU, nombre, categoría, material, peso (`4.5 g`), **precio de llegada**, **precio de venta**, **ganancia** (`$150`, más badge opcional de % margen) y **stock**.
  * **`SELLER` (Vendedor):** Ve foto, SKU, nombre, categoría, material, peso (`4.5 g`), **precio de venta** y **stock**. Nunca recibe ni visualiza `precio de llegada` ni `ganancia`.

### 5.2. Registro de Nueva Joya (`POST /api/v1/jewels`)
* Disponible para `ADMIN` y `SELLER` (este último en **escritura ciega**).
* **Atributos del formulario:**
  1. **Fotografía principal** (opcional, 1 archivo JPG/PNG/WebP máx. 5 MB; placeholder refinado si se omite).
  2. **Código SKU** (autogenerado editable en formato `JOY-0001`, validado único).
  3. **Nombre de la joya** (obligatorio, ej. *Anillo Solitario Clásico*).
  4. **Categoría** (obligatorio, selector de catálogo activo).
  5. **Material** (obligatorio, selector de catálogo activo, ej. *Oro 18K*).
  6. **Peso en gramos** (obligatorio `> 0`, ej. `4.5`, mostrado como `4.5 g`).
  7. **Descripción** (opcional, texto multilínea).
  8. **Precio de llegada / compra** (obligatorio `>= 0`).
  9. **Precio de venta** (obligatorio `>= 0`): al escribir el precio de llegada, la UI sugiere automáticamente `arrival_price + default_profit_amount` (ej. `+ $150`) manteniendo el campo completamente editable antes de guardar.
  10. **Stock inicial** (obligatorio entero `>= 0`) y **Alerta mínima opcional** (si se deja vacía usa el umbral global).
* **Cálculo en servidor:**
  * El backend calcula y persiste `profit = sale_price - arrival_price` (`NUMERIC(12,2)`).
  * Si `initial_stock > 0`, crea atómicamente el registro inicial en `branch_inventory` (para la sede `"Casa Matriz"`) y el primer movimiento `INITIAL_LOAD` en `inventory_movements`.
  * Si el creador es `SELLER`, la respuesta omite `arrivalPrice` y `profit`, y la UI vuelve al listado sin volver a exponer el costo guardado.

### 5.3. Detalle, Edición y Ajuste de Stock
* **Vista de detalle (Panel lateral / Drawer o ruta dedicada):**
  * Muestra fotografía ampliada, SKU, atributos completos, stock actual, botones rápidos de **Ajustar Stock** y pestaña/sección de **Historial de Movimientos**.
* **Edición diferenciada por rol:**
  * `ADMIN` puede editar todos los campos (precios recalculan `profit` en servidor) y ejecutar **Eliminar (Soft Delete)**.
  * `SELLER` puede editar únicamente foto, nombre, descripción, categoría, material y peso; los campos financieros quedan ocultos (costos) o de solo lectura (precio de venta) y el servidor bloquea mutaciones de precio con `403`.
* **Ajuste de Stock (`POST /api/v1/jewels/:id/stock-movements`):**
  * Permite registrar: `Ingreso / Reposición (RESTOCK)`, `Ajuste positivo (ADJUSTMENT_IN)`, `Salida / Ajuste negativo (ADJUSTMENT_OUT)` o `Corrección (CORRECTION)` con motivo obligatorio.
  * El backend valida en transacción con `FOR UPDATE` que `new_stock >= 0`.
