# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Vendedor de mostrador (`SELLER`):** Atiende clientes directamente en tienda usando tablet, móvil o estación de mostrador, y registra piezas recién llegadas. Necesita verificar disponibilidad, fotografía, SKU, material, peso en gramos y precio de venta con rapidez, sin riesgo de exponer costos de adquisición ni márgenes de ganancia frente al cliente.
- **Administrador / Dueño (`ADMIN`):** Opera principalmente desde PC de oficina (y también desde mostrador). Gestiona cuentas del personal, activación o desactivación inmediata de accesos, restablecimiento de contraseñas temporales, parámetros globales de tienda, catálogos normalizados, análisis de costos y ganancias, edición completa y eliminación lógica de joyas.
- **Audiencias futuras confirmadas (aún no implementadas):**
  - Clientes finales en un futuro catálogo público o flujo de reservas en línea.
  - Cajeros/vendedores en un futuro módulo de Ventas / Punto de Venta (POS) con descuento automático de stock.
  - Equipos de futuras sucursales (hoy opera una única tienda identificada internamente como `"Casa Matriz"`).

## Product Purpose

Proveer a **ALEX JOYERÍA** una aplicación web a medida, desacoplada y segura para controlar el inventario de joyería y el acceso del personal sin sobrecarga multi-tenant ni complejidad BYOK. Reemplaza registros manuales propensos a error por fichas completas de cada pieza (foto, SKU, categoría, material, peso en gramos, precios, ganancia y stock), historial auditable de movimientos y reglas estrictas de visibilidad por rol para trabajar con confianza tanto frente al cliente en mostrador como en oficina.

## Positioning

- **Escritura ciega y protección de márgenes por rol:** El vendedor (`SELLER`) puede dar de alta nuevas piezas ingresando su precio de llegada y aceptando o ajustando el precio de venta sugerido; una vez guardada la joya, el servidor omite `arrivalPrice` y `profit` en toda lectura para `SELLER` y bloquea (`403`) cualquier edición posterior de precios, protegiendo los costos mayoristas durante la atención al público.
- **Inventario operativo sin tarjetas KPI:** Por decisión explícita de negocio, el módulo de inventario excluye tarjetas de métricas o KPIs resumen en la cabecera para priorizar la búsqueda, los filtros y la lectura inmediata del catálogo (vista conmutable Cuadrícula ↔ Tabla).
- **Hecho a medida hoy, preparado para crecer mañana:** Diseñado específicamente para la operación actual de una sola joyería, manteniendo catálogos normalizados, libro de movimientos de stock y anclaje interno `"Casa Matriz"` listos para incorporar POS, catálogo público y múltiples sucursales.

## Operating Context

- **Uso mixto (mostrador y oficina):** En mostrador se consulta stock, peso, material y precio de venta frente al cliente desde tablet, móvil o PC; en oficina administrativa se revisan costos, ganancias, catálogos, configuraciones y personal desde escritorio.
- **Flujos vigentes del MVP (`docs/specs/04-features-mvp.md`):**
  - **Acceso y primer ingreso (`/login`, `/change-password`):** Ingreso con email y contraseña; cuentas inactivas (`is_active = false`) reciben rechazo `401 Unauthorized` y cierre inmediato de sesiones; contraseñas iniciales o restablecidas (`mustChangePassword = true`) obligan cambio de clave antes de acceder al resto de rutas.
  - **Inventario de Joyas (`/inventory`):** Búsqueda por nombre o SKU (`JOY-0001`), filtros por Categoría, Material y Estado de Stock (`Todos`, `En Stock`, `Stock Bajo`, `Agotado`), alternancia persistente Cuadrícula ↔ Tabla, alta de pieza (foto opcional JPG/PNG/WebP máx. 5 MB convertida a WebP, SKU único, nombre, categoría, material, peso `> 0` mostrado en gramos, descripción opcional, precio de llegada `>= 0`, precio de venta con sugerencia automática editable de `+ $150`, stock inicial entero `>= 0`, alerta mínima opcional), panel de detalle con historial de movimientos (`INITIAL_LOAD`, `RESTOCK`, `ADJUSTMENT_IN`, `ADJUSTMENT_OUT`, `CORRECTION`) y ajuste de stock con motivo obligatorio.
  - **Centro de Configuración (`/settings/*`, solo `ADMIN`):** Hub de accesos rápidos en 3 bloques (`Operación y Finanzas`, `Equipo y Accesos`, `Catálogos de Joyería`) con estados vivos, acciones directas (`?action=create`) y barra contextual superior de salto en 1 click entre módulos:
    - **Parámetros Financieros (`/settings/finance`):** Moneda configurable por defecto `USD` (`$`), `0` decimales visibles (`NUMERIC(12,2)` en DB) y ganancia sugerida `150`.
    - **Parámetros Operativos (`/settings/operations`):** Nombre de tienda (`ALEX JOYERÍA`) y umbral global de stock bajo `3`.
    - **Gestión de Personal (`/settings/staff`, fuera del sidebar principal; `/staff` redirige aquí):** Búsqueda por nombre o email, filtros por estado (`Todos`, `Activos`, `Inactivos`) y rol (`ADMIN`, `SELLER`), alta con email inmutable y contraseña inicial (`>= 8` caracteres, mínimo 1 letra y 1 número), activación/desactivación inmediata (sin permitir auto-desactivación) y restablecimiento de contraseña temporal.
    - **Categorías (`/settings/categories`) y Materiales y Pureza (`/settings/materials`):** CRUDs independientes y aislados (Materiales y Pureza unificados bajo el catálogo de materiales) con búsqueda, filtrado por estado, creación directa, renombrado y activación/desactivación.
  - **Mi Perfil (`/profile`):** Edición de nombre completo, teléfono opcional, avatar opcional (máx. 5 MB en WebP `400x400`) y cambio de contraseña; `email`, `Rol` y `Estado de cuenta` son visibles en solo lectura.
- **Política de idioma:** Mensajes de interfaz y documentación funcional en Español; rutas API, esquema de datos y símbolos técnicos en Inglés.

## Capabilities and Constraints

- **Capacidades implementadas:** Frontend web desacoplado de API REST y base de datos PostgreSQL, sesiones JWT dual-token en cookies `HttpOnly` con rotación y revocación inmediata por `is_active` y `token_version`, validación previa en middleware antes de entregar rutas privadas, cálculo de ganancia (`sale_price - arrival_price`) en servidor, locks transaccionales de stock que impiden saldos negativos (`new_stock >= 0`), y sanitización/conversión local de imágenes a WebP.
- **Restricciones duraderas:**
  - Operación single-store al lanzamiento (`"Casa Matriz"` interna); sin multi-tenant y sin BYOK.
  - Prohibidas tarjetas KPI o bloques resumen en `/inventory`.
  - El `email` de cada usuario es inmutable tras su creación.
  - Moneda única configurable por tienda (`USD` por defecto, `0` decimales en UI, `NUMERIC(12,2)` en base de datos).
  - Un `SELLER` jamás recibe ni edita costos/ganancias tras la creación de la joya.
- **Alcance futuro explícitamente abierto (por definir antes de diseñar/implementar):**
  - **Módulo de Ventas / POS:** Confirmado en hoja de ruta con descuento automático de stock; aún sin definir métodos de pago, numeración/formato de comprobantes, impuestos ni anulaciones o devoluciones.
  - **Catálogo público / Reservas online:** Confirmado como evolución futura para clientes finales; aún sin definir exposición pública de precios o stock disponible, duración de reservas ni autenticación de clientes.
  - **Multi-sucursal:** Esquema preparado internamente, pero los flujos de traslado entre tiendas y permisos por sede quedan diferidos.

## Brand Commitments

- **Nombre de marca:** **ALEX JOYERÍA**.
- **Logo maestro:** `assets/logo.jpeg` (servido en la aplicación web desde `apps/web/public/images/logo.jpeg`).
- **Modos Claro y Oscuro:** Soporte obligatorio para Modo Claro y Modo Oscuro en toda la aplicación web, manteniendo sobriedad y legibilidad acordes al rubro de alta joyería.
- **Tono de producto:** Directo, claro y en Español para uso operativo diario.

## Evidence on Hand

- **Especificaciones aprobadas del MVP:** `docs/specs/01-architecture.md` a `docs/specs/06-docker-deployment.md`.
- **Activo de identidad oficial:** `assets/logo.jpeg` (`apps/web/public/images/logo.jpeg`).
- **Catálogos iniciales definidos en `SPEC-004-FEATURES-MVP`:** Categorías (`Anillos`, `Collares`, `Pulseras`, `Aretes`, `Dijes`, `Cadenas`, `Relojes`, `Set / Conjuntos`) y Materiales (`Oro 18K`, `Oro 24K`, `Oro Blanco 18K`, `Oro Rosa 18K`, `Plata 925`, `Platino`, `Acero Quirúrgico`).
- **Ausencias verificadas (prohibido inventar):** El repositorio no contiene fotografías reales de catálogo de joyas, testimonios de clientes, cifras históricas de ventas, casos de estudio ni menciones de prensa; futuras vistas o catálogos públicos no deben fabricar prueba social ni métricas comerciales ficticias.

## Product Principles

- **Resguardar el margen en mostrador:** Separar estrictamente los datos visibles frente al cliente (fotografía, material, peso, disponibilidad, precio de venta) de costos y ganancias internas.
- **Imponer la integridad en el servidor y en el libro de stock:** Todo cálculo financiero, restricción de rol y ajuste de inventario debe ejecutarse atómicamente en backend y base de datos, nunca depender solo de ocultar controles en interfaz.
- **Mantener las pantallas operativas calmas y veloces:** Priorizar búsqueda instantánea, filtros útiles, estados claros de inventario y vista conmutable Cuadrícula ↔ Tabla por encima de tableros con métricas redundantes.
- **Simplicidad presente, estructura extensible:** Resolver la gestión diaria de una tienda única sin fricción innecesaria mientras se preservan límites limpios para sumar POS, catálogo público y futuras sucursales.

## Accessibility & Inclusion

- **Contraste WCAG AA en Claro y Oscuro:** Garantizar ratios de contraste WCAG AA en texto, controles interactivos, estados de stock y acentos de marca tanto sobre superficies claras como oscuras.
- **Operación por teclado y tecnología asistiva:** Navegación completa por teclado, foco visible consistente, manejo adecuado de foco en diálogos y paneles laterales, y etiquetas `aria-*` semánticas.
- **Ergonomía multidispositivo:** Diseño adaptable y áreas interactivas cómodas para escritorio administrativo, tablet de mostrador y teléfono móvil.
