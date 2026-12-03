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
| `/login` | Público (redirige a `/pos` para `SELLER` o `/inventory` para `ADMIN` si ya tiene sesión) | Inicio de sesión con email y contraseña. |
| `/change-password` | Autenticado con `mustChangePassword = true` | Cambio obligatorio de contraseña inicial en primer ingreso o tras reset. |
| `/pos` | Autenticado (`ADMIN`, `SELLER` — entrada principal post-login para `SELLER`) | **Punto de Venta (POS)** ACID en Efectivo (`$` o `Bs`), descuentos validados contra costo de llegada, cliente obligatorio o *Comprador casual* y comprobante `VTA-XXXX`. |
| `/pos/sales` | Autenticado (`ADMIN`, `SELLER`) | Historial y reimpresión de ventas (`SELLER` ve solo sus ventas sin costos/ganancia; `ADMIN` ve todas con utilidad y puede anular de forma ACID). |
| `/inventory` | Autenticado (`ADMIN`, `SELLER`) | Catálogo maestro e inventario de joyas (Vista conmutable Cuadrícula ↔ Tabla, **sin tarjetas KPI**). |
| `/settings` | Solo `ADMIN` | **Hub de Configuración** en 3 bloques con accesos rápidos y conteos/estados vivos hacia Finanzas, Operación, Personal y Catálogos. |
| `/settings/finance` | Solo `ADMIN` | Parámetros financieros: moneda (`USD`), símbolo, decimales visibles (`0`/`2`) y ganancia sugerida (`$150`). |
| `/settings/operations` | Solo `ADMIN` | Parámetros operativos: nombre de tienda (`ALEX JOYERÍA`) y umbral global de stock bajo (`3`). |
| `/settings/staff` | Solo `ADMIN` | Gestión de usuarios del personal, roles y activación/desactivación inmediata (la ruta heredada `/staff` redirige aquí; eliminada del sidebar principal). |
| `/settings/categories` | Solo `ADMIN` | CRUD independiente del catálogo de Categorías de Joyas (`Anillos`, `Collares`, etc.). |
| `/settings/materials` | Solo `ADMIN` | CRUD independiente del catálogo unificado de Materiales y Pureza (`Oro 18K`, `Plata 925`, etc.). |
| `/profile` | Autenticado (`ADMIN`, `SELLER`) | Gestión de datos propios (nombre, teléfono, avatar opcional, contraseña; email inmutable). |

---

## 2. Feature 1: Autenticación, Primer Ingreso y Mi Perfil

### 2.1. Inicio de Sesión (`/login`) y Primer Ingreso (`/change-password`)
* El usuario ingresa `email` y `password` (en `/login`) o define su nueva contraseña personal (en `/change-password`) con validación inline vinculada por campo (`aria-describedby`), botones accesibles ver/ocultar contraseña (`>= 44×44px` en móvil `< 768px`), atributos `autoComplete` estandarizados (`email`, `current-password`, `new-password`) y selector de tema Claro/Oscuro en ambas vistas.
* Si `is_active === false`, el backend responde `401 Unauthorized` con mensaje claro: *"Tu cuenta se encuentra desactivada. Contacta al administrador."*
* Si `must_change_password === true`, la aplicación redirige automáticamente a `/change-password` bloqueando el acceso al resto de rutas hasta completar el cambio de clave (permitiendo cerrar sesión de forma segura).

### 2.2. Mi Perfil (`/profile`)
* **Estado de carga y recuperación:** Muestra `Skeleton` estructural al cargar y alerta inline con botón `Reintentar` si falla la carga inicial del perfil.
* **Campos visibles de solo lectura (inmutables por el usuario):**
  * `Email` (siempre inmutable desde la creación).
  * `Rol` (`Administrador` o `Vendedor`).
  * `Estado de cuenta` (`Activo`).
* **Fotografía / Avatar (`POST /api/v1/profile/avatar`):**
  * Botón **Actualizar foto** (opcional; no incluye eliminación individual en el MVP) con validación cliente estricta de formato (`JPG`, `PNG`, `WebP`) y tamaño (`<= 5 MB`), indicador de progreso en carga y optimización a WebP `400x400` en servidor.
* **Edición separada en dos formularios independientes (`PATCH /api/v1/profile` parcial):**
  * **Datos personales:** `Nombre completo` (`fullName`) y `Teléfono` (`phone`, opcional) con validación y guardado independiente sin afectar la contraseña.
  * **Seguridad / Cambiar contraseña:** `Contraseña actual` + `Nueva contraseña` + `Confirmar nueva`, con botones ver/ocultar clave accesibles, `autoComplete` estandarizado, errores inline por campo y rotación de sesión sin sobrescribir `fullName` ni `phone`.

---

## 3. Feature 2: Módulo de Personal (`/settings/staff`, exclusivo `ADMIN`)
*(Nota de navegación: No aparece en el sidebar principal; se accede desde el Hub `/settings` o su barra contextual superior. La ruta heredada `/staff` redirige automáticamente a `/settings/staff`, y el Hub permite apertura directa del alta vía `?action=create`).*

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

## 4. Feature 3: Centro de Configuración, Parámetros y Catálogos (`/settings/*`, exclusivo `ADMIN`)

### 4.0. Arquitectura de Navegación Hub & Sub-rutas (Optimización de Clicks)
* **Hub `/settings`:** Organizado en 3 bloques escaneables con estado vivo y accesos directos (incluyendo acciones `+ Nuevo usuario`, `+ Nueva categoría`, `+ Nuevo material` vía `?action=create`):
  1. **Operación y Finanzas:** Parámetros Financieros (`/settings/finance`) y Parámetros Operativos (`/settings/operations`).
  2. **Equipo y Accesos:** Gestión de Personal (`/settings/staff`).
  3. **Catálogos de Joyería:** Categorías de Joyas (`/settings/categories`) y Materiales y Pureza (`/settings/materials`).
* **Sub-navegación persistente en 1 click:** Todas las sub-páginas `/settings/*` comparten una barra contextual superior (`Panel`, `Financiero`, `Operativo`, `Personal`, `Categorías`, `Materiales`) para saltar entre módulos sin regresar al Hub.

### 4.1. Parámetros Financieros (`/settings/finance`) y Operativos (`/settings/operations`) sobre `store_settings`
* Guardado independiente y seguro por bloque mediante actualización parcial (`PATCH /api/v1/settings`) para no sobrescribir cambios concurrentes del otro bloque.
* **Parámetros Financieros (`/settings/finance`):**
  * **Moneda de operación:** Configurable (por defecto `USD`, símbolo `$`).
  * **Decimales mostrados en UI:** `0` por defecto (ej. `$1,250`), manteniendo almacenamiento interno `NUMERIC(12,2)`.
  * **Ganancia sugerida por defecto:** `150` (`150.00` en DB). Usada para pre-calcular el precio de venta sugerido al registrar nuevas joyas.
* **Parámetros Operativos (`/settings/operations`):**
  * **Identidad de Tienda y Control de Stock:**
    * **Nombre de tienda:** `ALEX JOYERÍA` (base única `"Casa Matriz"`).
    * **Umbral global de stock bajo:** `3` unidades por defecto.
  * **Canal de Reservas por WhatsApp (sección independiente con guardado parcial vía `PATCH /api/v1/settings`):**
    * **Número de celular WhatsApp:** Entrada flexible internacional (acepta `+591 71234567`, espacios, guiones o paréntesis; normaliza a 8–15 dígitos E.164 sin `+` para `wa.me/{digits}`) o vacío (`null`) para desvincular.
    * **Plantilla de mensaje de reserva:** Texto editable (máximo 500 caracteres; si se deja vacío usa la plantilla predeterminada `Hola {storeName}, deseo reservar e informarme sobre la pieza "{jewelName}" (Referencia: {sku}).`) con soporte de variables `{storeName}`, `{jewelName}`, `{sku}`, `{price}`, `{material}`, `{category}`, `{weight}`, chips insertables, vista previa en vivo y botón para restaurar plantilla predeterminada.

### 4.2. Catálogos Normalizados Independientes (`/settings/categories` y `/settings/materials`)
* Cada catálogo cuenta con su propia sub-ruta y CRUD aislado (con buscador/filtro por estado, creación directa `?action=create`, renombrado inline y switch de activación/desactivación `is_active` con nombre único case-insensitive).
* Materiales y Pureza permanecen unificados bajo el catálogo `/catalog-config/materials` sin dividir tabla en DB.
* Categorías seed iniciales: `Anillos`, `Collares`, `Pulseras`, `Aretes`, `Dijes`, `Cadenas`, `Relojes`, `Set / Conjuntos`.
* Materiales seed iniciales: `Oro 18K`, `Oro 24K`, `Oro Blanco 18K`, `Oro Rosa 18K`, `Plata 925`, `Platino`, `Acero Quirúrgico`.

---

## 5. Feature 4: Inventario de Joyas (`/inventory`)

### 5.1. Alcance Operativo Interno y Reglas de Visualización (Sin Tarjetas KPI)
* **Uso interno exclusivo (`ADMIN`, `SELLER`):** `/inventory` está diseñado para productividad del equipo de tienda (la vista de exhibición para atención al cliente en mostrador tendrá su propia ruta dedicada a futuro).
* **Prohibido incluir tarjetas KPI o bloques de métricas resumen** en la cabecera del módulo de inventario (requisito explícito de negocio).
* **Cabecera operativa limpia:** Título del módulo, barra de búsqueda (por nombre o SKU), filtros por **Categoría**, **Material** y **Estado de Stock** (`Todos`, `En Stock`, `Stock Bajo`, `Agotado`), selector de **Ordenamiento** (`Más recientes`, `Menor stock`, `Nombre A–Z`, `Mayor precio`, `Menor precio`), selector conmutable **Cuadrícula ↔ Tabla** (persistente en preferencia de usuario) y botón primario **`+ Nueva Joya`**.
* **Proyección de columnas según rol y apertura rápida:**
  * Hacer click sobre la tarjeta (Cuadrícula) o fila (Tabla) abre directamente el panel de **Detalle / Stock** sin requerir apuntar al botón secundario.
  * **`ADMIN`:** Ve foto, SKU, nombre, categoría, material, peso (`4.5 g`), **precio de llegada**, **precio de venta**, **ganancia** (`$150`, junto al badge de **% margen** `marginPercent`) y **stock**.
  * **`SELLER` (Vendedor):** Ve foto, SKU, nombre, categoría, material, peso (`4.5 g`), **precio de venta** y **stock**. Nunca recibe ni visualiza `precio de llegada`, `ganancia` ni `% margen`.

### 5.2. Registro de Nueva Joya (`POST /api/v1/jewels`)
* Disponible para `ADMIN` y `SELLER` (este último en **escritura ciega**).
* **Atributos del formulario:**
  1. **Fotografía principal** (opcional, 1 archivo JPG/PNG/WebP máx. **15 MB** en inventario; el avatar en `/profile` conserva máx. 5 MB; placeholder refinado si se omite).
  2. **Código SKU** (100% autogenerado por el sistema en formato `JOY-0001`… e inmutable, sin campo de edición manual para evitar errores o inconsistencias).
  3. **Nombre de la joya** (obligatorio, ej. *Anillo Solitario Clásico*).
  4. **Categoría** (obligatorio, selector de catálogo activo).
  5. **Material** (obligatorio, selector de catálogo activo, ej. *Oro 18K*).
  6. **Peso en gramos** (obligatorio `> 0`, ej. `4.5`, mostrado como `4.5 g`).
  7. **Descripción** (opcional, texto multilínea).
  8. **Precio de llegada / compra** (obligatorio `>= 0`).
  9. **Precio de venta** (obligatorio `>= 0`): al escribir el precio de llegada en creación (o tras reactivar el vínculo automático), la UI calcula automáticamente `arrival_price + default_profit_amount` manteniendo el campo editable. Incluye un botón compacto con icono **`RefreshCw`** junto al input de **Precio de venta** (visible en creación para `ADMIN`/`SELLER` y en edición solo para `ADMIN`, deshabilitado si el precio de llegada está vacío o es `<= 0`) que recalcula `arrival_price + default_profit_amount` y reactiva la sincronización automática. El formulario **no muestra** vista previa ni texto de ganancia calculada; dicha ganancia se calcula en servidor y se muestra en Detalle/Lista solo para `ADMIN`.
  10. **Stock inicial** (obligatorio entero `>= 0`) y **Alerta mínima opcional** (si se deja vacía usa el umbral global).
* **Cálculo en servidor:**
  * El backend calcula y persiste `profit = sale_price - arrival_price` (`NUMERIC(12,2)`).
  * Si `initial_stock > 0`, crea atómicamente el registro inicial en `branch_inventory` (para la sede `"Casa Matriz"`) y el primer movimiento `INITIAL_LOAD` en `inventory_movements`.
  * Si el creador es `SELLER`, la respuesta omite `arrivalPrice` y `profit`, y la UI vuelve al listado sin volver a exponer el costo guardado.

### 5.3. Detalle, Edición y Ajuste de Stock
* **Vista de detalle (Panel lateral / Drawer `JewelDetailSheet`):**
  * Muestra fotografía ampliada en proporción `4:3`, SKU, atributos completos, stock actual, formulario rápido de **Ajustar Stock** e **Historial de Movimientos** (con reintento en caso de error).
  * **Ergonomía de ajuste de stock:** Al seleccionar tipo y cantidad, muestra vista previa en vivo (`Stock actual → Nuevo stock`) alertando antes de enviar si resultaría negativo, e incluye accesos rápidos en 1 click para motivos frecuentes (`Reposición de proveedor`, `Retiro para exhibición`, `Salida por ajuste`, `Conteo físico`).
* **Edición diferenciada por rol y seguridad al guardar fotografía:**
  * `ADMIN` puede editar todos los campos (precios recalculan `profit` en servidor) y ejecutar **Eliminar (Soft Delete)** mediante diálogo modal de confirmación accesible (`Dialog`).
  * `SELLER` puede editar únicamente foto, nombre, descripción, categoría, material y peso; los campos financieros quedan ocultos (costos) o de solo lectura (precio de venta) y el servidor bloquea mutaciones de precio con `403`.
  * En alta con fotografía adjunta, si la creación de la joya se completa y falla la carga de imagen posterior, el formulario transiciona a esa joya ya creada para evitar duplicados al reintentar, y permite quitar la imagen preseleccionada antes de guardar.
* **Ajuste de Stock (`POST /api/v1/jewels/:id/stock-movements`):**
  * Permite registrar: `Ingreso / Reposición (RESTOCK)`, `Ajuste positivo (ADJUSTMENT_IN)`, `Salida / Ajuste negativo (ADJUSTMENT_OUT)` o `Corrección (CORRECTION)` con motivo obligatorio.
  * El backend valida en transacción con `FOR UPDATE` que `new_stock >= 0`.

---

## 7. Feature 6: Mostrador de Exhibición (`/catalogo`) y Ciclo de Publicación de Joyas (`is_published`)

### 7.1. Concepto y Alcance del Mostrador Público
* **Ruta pública sin autenticación (`/catalogo`) y Landing Raíz (`/`):**
  * La ruta raíz `/` redirige siempre al portal público `/catalogo` (tanto para visitantes anónimos como para usuarios logueados).
  * Accesible para clientes, tablets de exhibición en mostrador y visitas externas.
* **Proyección estricta y privacidad contable:**
  * Endpoint público de solo lectura `GET /api/v1/public/showcase` decorado con `@Public()` (bypasea JWT en NestJS y Edge Middleware).
  * Filtro estricto en servidor: únicamente joyas con `is_published = true AND deleted_at IS NULL` que tengan existencias disponibles (`branch_inventory.stock > 0` en sede principal). Si una pieza se agota en POS o ajuste de stock, se oculta automáticamente del mostrador público.
  * Campos proyectados: `id`, `sku`, `name`, `description`, `imagePath`, `categoryName`, `materialName`, `weightGrams`, `salePrice`, `isAvailable: true`.
  * **Cero fuga:** Nunca se expone `arrival_price`, `profit`, `marginPercent` ni la cantidad exacta de existencias en almacén.
* **Experiencia de Cliente y Cabecera Dinámica en `/catalogo`:**
  * Cabecera boutique con isotipo y logotipo oficial **ALEX JOYERÍA**, selector de tema Light/Dark.
  * **Botón de Acceso Dinámico Condicional:**
    * **Sin sesión activa (`user === null`):** Muestra el botón `"Ingresar"` con ícono `LogIn`, que enlaza a `/login`.
    * **Con sesión activa (`user !== null`):** Enrutamiento inteligente por rol:
      * Si el usuario es `ADMIN`: Muestra el botón `"Panel Administrativo"` con ícono `LayoutDashboard`, redirigiendo a `/inventory`.
      * Si el usuario es `SELLER`: Muestra el botón `"Punto de Venta"` con ícono `Store`, redirigiendo a `/pos`.
  * Filtros interactivos por Categoría, Material y Búsqueda por nombre de joya.
  * Tarjetas de exhibición con fotografía en relación `aspect-[4/3]`, nombre, peso (`4.5 g`), categoría/material y precio de venta formateado.
  * **Modal de Detalle y Zoom de Alta Resolución:** Al hacer click en una pieza, se abre un diálogo modal con fotografía ampliada con zoom visual, descripción completa, atributos técnicos y botón de llamada a la acción (CTA) **`Reservar`** que genera un enlace directo a WhatsApp (`https://wa.me/{whatsappPhone}?text=...` cuando `whatsappPhone` está configurado en Parámetros Operativos, o el enlace genérico `https://wa.me/?text=...` con el SKU y datos de la joya cuando está vacío) usando la plantilla configurada en tienda. `GET /api/v1/public/showcase/config` expone `whatsappPhone` y `whatsappMessageTemplate`.

### 7.2. Ciclo de Vida de Publicación en Inventario Interno (`/inventory`)
* **Estado en Base de Datos:** Campo `is_published: boolean NOT NULL DEFAULT TRUE` en tabla `jewels`.
* **Creación de Joya (`jewel-form-sheet.tsx`):** Checkbox visible `"Publicar en el mostrador público de inmediato"` (marcado por defecto).
* **Detalle de Joya (`jewel-detail-sheet.tsx`):** Botón conmutable con feedback visual instantáneo para `"Publicar en mostrador"` o `"Pasar a borrador"`.
* **Badges y Filtros en `/inventory`:**
  * Badges semánticos en Cuadrícula y Tabla: `Publicada` (estilo oro/verde sutil) vs `Borrador` (estilo neutral/atenuado).
  * Nuevo filtro en cabecera de inventario: `Todos`, `Publicadas`, `Borradores`.
* **Acciones en Lote en Modo Tabla (`jewel-table.tsx`):**
  * Checkboxes de selección múltiple por fila + checkbox maestro en cabecera para seleccionar todas las filas visibles.
  * Barra flotante inferior de acciones masivas (`[X] piezas seleccionadas` | `Publicar seleccionadas` | `Pasar a borrador` | `Deseleccionar`).
  * Endpoint atómico en backend: `PATCH /api/v1/jewels/bulk-publish` (`{ ids: string[], isPublished: boolean }`).
* **Permisos:** Tanto `ADMIN` como `SELLER` pueden gestionar la publicación individual y masiva.

### 6.1. Navegación y Acceso Post-Login
* **`Punto de Venta` (`/pos`):** Primer enlace del sidebar para `ADMIN` y `SELLER`. Al iniciar sesión, los usuarios con rol `SELLER` aterrizan directamente en `/pos` (`ADMIN` continúa entrando a `/inventory`).
* **`Historial de ventas` (`/pos/sales`):** Acceso secundario discreto ubicado en la cabecera superior derecha de `/pos`, separado espacialmente del panel/botón de cobro. `SELLER` consulta únicamente sus propias ventas sin visualizar costos ni utilidad; `ADMIN` consulta todas las ventas con utilidad/margen y puede anularlas.

### 6.2. Reglas de Venta, Descuentos y Transaccionalidad ACID (`POST /api/v1/sales`)
* **Prevención estricta de doble venta (`ACID`):**
  * Al confirmar el cobro, el backend abre una transacción PostgreSQL (`READ COMMITTED`), ordena los `jewelId` ascendentemente para evitar *deadlocks*, bloquea las filas de `branch_inventory` con **`SELECT ... FOR UPDATE`** verificando además `jewels.deleted_at IS NULL` y `stock >= quantity`.
  * Si alguna unidad fue vendida segundos antes por otro miembro del personal, toda la operación hace *rollback* (`422 INSUFFICIENT_STOCK` / `409`) informando el stock real disponible.
  * Exige **`idempotencyKey` (UUIDv7 único por borrador/intento de cobro)** con restricción `UNIQUE` en `sales` para evitar doble cobro o doble descuento ante doble pulsación o reintento de red.
  * Descuenta atómicamente en `branch_inventory`, registra movimientos `SALE` en `inventory_movements` y asigna ticket correlativo atómico **`VTA-0001`…** mediante secuencia PostgreSQL (`sales_number_seq`).
* **Descuento por unidad (habilitado para `ADMIN` y `SELLER`):**
  * Tanto `ADMIN` como `SELLER` pueden ingresar un descuento en `$` por unidad (`unitDiscount >= 0`) en el carrito del POS (`unitPrice = officialSalePrice - unitDiscount`).
  * El servidor valida estrictamente que **`unitPrice >= jewel.arrivalPrice`**. Si el descuento excede ese límite, rechaza toda la venta con `422 BELOW_ARRIVAL_PRICE`; en respuestas y errores al `SELLER` **jamás se expone** el valor de `arrivalPrice` ni `profit`.

### 6.3. Patrón Estrategia: Método de Pago y Conversión de Moneda
* **Método de pago (`PaymentMethodStrategy`):** En esta entrega opera **`Efectivo (CASH)`** sobre arquitectura extensible mediante estrategia e interfaz desacoplada para sumar futuros métodos (`CARD`, `QR`, etc.).
* **Moneda de pago (`CurrencyConversionStrategy`):**
  * Moneda oficial base de tienda: **`$ (USD)`**.
  * El cliente puede pagar en **`$ (USD)`** o **`Bs (BOB)`**.
  * Si elige **`Bs`**, se ingresa manualmente el **Tipo de Cambio del día** (`> 0`, máximo 2 decimales), convirtiendo `totalUSD * exchangeRate` a **`Bs` con 2 decimales** (`NUMERIC(12,2)`).
  * Se registra `paymentCurrency`, `exchangeRate`, `paidTotalAmount`, **`amountTendered` (monto recibido en efectivo)** y **`changeAmount` (vuelto calculado)** en la moneda elegida (`$` o `Bs`), bloqueando el cobro si `amountTendered < paidTotalAmount`.

### 6.4. Datos del Cliente, Comprobante y Anulación (`POST /api/v1/sales/:id/void`)
* **Cliente obligatorio o `Comprador casual`:** Por defecto `Nombre` y `Teléfono` son obligatorios antes de cobrar; al activar el botón rápido **`Comprador casual`**, el POS permite cobrar sin datos personales registrando `isCasualCustomer = true`.
* **Comprobante imprimible (`VTA-XXXX`) Estilo Boutique Editorial:**
  * Al confirmar la venta o consultar el historial se abre un modal con el recibo de venta optimizado para pantalla e impresión (`@media print` / `window.print()`).
  * **Cabecera destacada:** Logotipo **ALEX JOYERÍA**, subtítulo de sucursal, **Fecha y hora de venta explícitas** (`DD/MM/YYYY, HH:mm`), N.º de Ticket (`VTA-XXXX`) y badge de estado (`Completada` / `Anulada`).
  * **Estructura visual:** Reemplazo de marcos negros pesados por líneas divisorias punteadas sutiles (`border-dashed`), fondo de tarjeta limpio y datos claros de cliente, vendedor y forma de pago.
  * **Jerarquía de ítems:** Nombre de la joya destacado (`text-sm font-semibold`), con SKU, material y peso en tono sutil debajo (`text-xs text-muted-foreground`), y alineación clara de cantidad, precio unitario (con descuento tachado si aplica) y subtotal.
  * **Totales y cobro:** Total oficial `$ (USD)` destacado con jerarquía superior, bloque de Bolivianos (`Bs`) con tipo de cambio (si aplica), efectivo recibido y vuelto visible, cerrando con agradecimiento cordial: *"¡Gracias por su compra en ALEX JOYERÍA!"*.
* **Anulación ACID (exclusiva `ADMIN`):** Bloquea la fila de `sales` con `SELECT ... FOR UPDATE`, impide doble anulación (`409 SALE_ALREADY_VOIDED`), exige motivo (`>= 3` caracteres), marca `status = 'VOIDED'` y restituye las unidades a `branch_inventory` registrando movimientos `SALE_VOID`.

---

## 8. Feature 7: Tipo de Cambio Paralelo (Integración API Wavesoft)

* **Proxy seguro en servidor (`GET /api/v1/exchange-rate/parallel`):**
  * Protegido por `JwtAuthGuard` (accesible para `ADMIN` y `SELLER`; el token `WAVESOFT_API_TOKEN` jamás se expone al navegador).
  * Consulta `WAVESOFT_API_URL` (default `https://wavesoft.cloud/api/v1/tc`) con `Authorization: Bearer <token>`, validando la respuesta `parallel` (`buy`, `sell`, `average`, `status`, `fetchedAt`) mediante Zod.
  * Caché en memoria con TTL de **5 minutos**, deduplicación de peticiones concurrentes, enfriamiento de refresco manual (`?refresh=true`) y fallback degradado (`stale: true`) al último snapshot válido si el servicio externo falla temporalmente.
* **Visualización persistente en `AppShell` (expandido, colapsado y móvil):**
  * **Sidebar expandido (`244px`) y `<Sheet>` móvil:** Tarjeta compacta `"TC Paralelo"` con **Compra**, **Venta**, **Promedio**, hora de actualización, estado y botón refrescar.
  * **Sidebar colapsado (`72px`):** Mini-indicador dentro del rail con el promedio (`tabular-nums`) y popover interactivo lateral con Compra, Venta, Promedio, fecha y refresco manual.
  * **Cabecera móvil (`< 768px`, menú cerrado):** Píldora compacta junto al selector de tema que abre el popover con el detalle completo.
* **Autocompletado rápido en `/pos`:** Al elegir cobro en `Bs (BOB)`, el panel de cobro muestra botones de acceso rápido (`Usar Promedio` / `Venta`) para rellenar el campo `Tipo de cambio del día` manteniendo edición manual libre.
