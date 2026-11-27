# SPEC-005: Sistema de Diseño UI/UX y Tokens (ALEX JOYERÍA)

| Metadato | Detalle |
| :--- | :--- |
| **Documento ID** | `SPEC-005-DESIGN-SYSTEM` |
| **Título** | Identidad Visual ALEX JOYERÍA (`#ddbe78`), Paleta Light/Dark, Tipografía, Responsividad y Accesibilidad |
| **Estado** | `Aprobado` (Consensuado vía `/grill-me` bajo `@skill:impeccable`) |
| **Versión** | `1.0.0` |
| **Fecha de Creación** | Noviembre 2026 |
| **Proyecto** | ALEX JOYERÍA |
| **Stack UI** | Next.js App Router + Tailwind CSS + shadcn/ui + Radix Primitives + Lucide Icons |

---

## 1. Dirección Estética y Principios (`Operate` Mode)

El diseño de **ALEX JOYERÍA** combina la sobriedad de una casa de alta joyería con la claridad operativa de una herramienta diaria de inventario (*Operate Mode* de `@skill:impeccable`):

1. **Identidad de Marca:**
   * Nombre oficial: **ALEX JOYERÍA**.
   * Logotipo maestro: [`assets/logo.jpeg`](file:///C:/Users/USUARIO/Desktop/proyectos_personales/julieth/joyeria/assets/logo.jpeg) (emblema de destellos cuatro puntas + tipografía caligráfica `ALEX` y sans espaciada `JOYERÍA` en oro champán `#ddbe78` sobre blanco puro).
   * En modo oscuro el logotipo sobre fondos oscuros utilizará versión SVG fiel en `#ddbe78` o contenedor luminoso sutil para preservar su trazo fino sin artefactos de recorte rectangular.
2. **Restricciones de Diseño (`Craft Floor`):**
   * **Cero tarjetas KPI** en la vista de inventario (prohibido el patrón de tarjetas numéricas superiores).
   * **Cero colores hexadecimales en JSX/TSX:** Todo color se consume mediante tokens semánticos CSS/Tailwind (`bg-background`, `text-primary`, `border-border`, `bg-brand-soft`, etc.).
   * **Cero fuentes Display en botones, etiquetas o celdas de tabla:** La voz operativa usa una sola familia sans limpia y legible, reservando el carácter editorial exclusivamente para el logotipo.
   * **Numeralia tabular obligatoria:** Todo precio, peso (`4.5 g`), SKU y stock usa `tabular-nums` para alineación vertical impecable.

---

## 2. Paleta de Colores Calibrada alrededor de `#ddbe78`

> **Nota técnica de accesibilidad (WCAG 2.1 AA):** El color de marca `#ddbe78` tiene luminancia alta (~0.53), lo que ofrece contraste excelente (`>9:1`) con tinta oscura en Modo Oscuro, pero bajo contraste (`~1.7:1`) si se usa como texto o botón sólido con letras blancas en Modo Claro. Por ello la paleta deriva una escala tonal fiel al matiz exacto de `#ddbe78` (`hue ~42°`):

### 2.1. Modo Claro (Light Theme — *Porcelana & Oro Antiguo*)

| Token Semántico | Variable CSS | Valor Hex (Solo en `globals.css`) | Uso y Contraste |
| :--- | :--- | :--- | :--- |
| Fondo Principal | `--background` | `#FCFBF8` | Lienzo marfil cálido limpio (sin deslumbrar). |
| Superficie Secundaria / Sidebar | `--surface-subtle` | `#F6F3EC` | Sidebar, cabeceras de tabla y barras de filtro. |
| Tarjetas / Modales / Popovers | `--card` | `#FFFFFF` | Contenedores elevados con borde `1px` sutil. |
| Texto Principal | `--foreground` | `#171511` | Obsidiana cálida (contraste >16:1 sobre claro). |
| Texto Secundario | `--muted-foreground` | `#625B4E` | Bronce grisáceo (contraste >5.5:1 WCAG AA). |
| Borde Estándar | `--border` | `#E7E0D0` | Divisores sutiles de 1px entre tarjetas/filas. |
| **Marca Exacta (Acento Champán)** | `--brand-gold` | **`#DDBE78`** | Bordes activos, indicadores, icono activo, badges suaves y logo. |
| **Primario Interactivo** | `--primary` | `#826525` | Botones primarios, enlaces y checkboxes (contraste **5.1:1** con blanco). |
| Primario Hover | `--primary-hover` | `#6B521C` | Estado hover de acciones principales. |
| Texto sobre Primario | `--primary-foreground` | `#FFFFFF` | Texto blanco de alta legibilidad. |
| Superficie Acento Suave | `--accent-surface` | `#F7F0DF` | Fondo de ítem activo en navegación / fila seleccionada. |
| Texto en Superficie Acento | `--accent-foreground` | `#594314` | Contraste >7:1 sobre `#F7F0DF`. |

### 2.2. Modo Oscuro (Dark Theme — *Obsidiana & Oro Champán `#ddbe78`*)

| Token Semántico | Variable CSS | Valor Hex (Solo en `globals.css`) | Uso y Contraste |
| :--- | :--- | :--- | :--- |
| Fondo Principal | `--background` | `#100F0C` | Obsidiana cálida profunda (nunca `#000000` puro). |
| Superficie Secundaria / Sidebar | `--surface-subtle` | `#161410` | Sidebar y barras de herramientas. |
| Tarjetas / Modales / Popovers | `--card` | `#1C1914` | Superficie elevada diferenciada por borde cálido. |
| Texto Principal | `--foreground` | `#F5F1E8` | Marfil suave (contraste >14:1 sin fatiga visual). |
| Texto Secundario | `--muted-foreground` | `#ABA290` | Piedra cálida (contraste >6.5:1 WCAG AA). |
| Borde Estándar | `--border` | `#2E2920` | Divisores oscuros sutiles de 1px. |
| **Marca Exacta / Primario Dark** | `--brand-gold` / `--primary` | **`#DDBE78`** | Botones primarios, focos activos, logo y énfasis principal. |
| Primario Hover Dark | `--primary-hover` | `#E8CE92` | Brillo sutil champán en hover. |
| **Texto sobre Primario Dark** | `--primary-foreground` | `#14120E` | Obsidiana sobre `#DDBE78` (**>9.3:1 WCAG AAA**). |
| Superficie Acento Suave | `--accent-surface` | `#2A2418` | Ítem activo en sidebar / hover de fila. |
| Texto en Superficie Acento | `--accent-foreground` | `#EED9A5` | Contraste >9:1 sobre `#2A2418`. |

### 2.3. Tokens Semánticos de Estado (Light / Dark)

| Estado | Significado en Negocio | Light (Texto / Fondo) | Dark (Texto / Fondo) |
| :--- | :--- | :--- | :--- |
| `success` | En Stock / Usuario Activo | `#1F6F4A` / `#EAF7F0` | `#5AC994` / `#142B20` |
| `warning` | Stock Bajo (`<= umbral`) | `#9A5B13` / `#FDF3E3` | `#F0B45A` / `#2C2010` |
| `destructive` | Agotado (`0`) / Inactivo / Error | `#B42318` / `#FEECEB` | `#F87171` / `#2F1515` |

---

## 3. Tipografía, Escala y Espaciado

* **Fuente Principal UI:** `Plus Jakarta Sans` (auto-hospedada vía `next/font/google`), con fallback del sistema sans.
* **Soporte de Datos Numéricos:** `tabular-nums` obligatorio en columnas de precios, pesos y stock.
* **Escala Tipográfica Fija (`1.15` ratio):**
  * Título de Página (`h1`): `1.5rem` (24px), `font-semibold`, `tracking-tight`.
  * Título de Sección/Drawer (`h2`): `1.125rem` (18px), `font-semibold`.
  * Cuerpo / Tabla (`body`): `0.875rem` (14px), `leading-relaxed`.
  * Etiquetas / Meta (`caption`): `0.75rem` (12px), `font-medium`.
* **Sistema de Espaciado:** Múltiplos estrictos de `4px` / `8px` (`gap-2`, `p-4`, `p-6`, `gap-6`).

---

## 4. Responsividad Multi-Dispositivo (Desktop / Tablet / Móvil)

| Breakpoint | Dispositivo | Shell de Navegación | Vista de Inventario |
| :--- | :--- | :--- | :--- |
| `< 768px` (Móvil) | Teléfonos | Header superior compacto (56px) con logotipo + menú lateral en Sheet/Drawer táctil + toggle tema Light/Dark. | Cuadrícula de 1 columna o tarjetas compactas en modo lista; filtros en Drawer deslizable; áreas táctiles `>= 44x44px`. |
| `768px – 1023px` (Tablet) | iPad / Tablet mostrador | Sidebar colapsada a iconos (`64px`) con tooltips + opción expandir. | Cuadrícula de 2-3 columnas o tabla con scroll horizontal limpio y columna nombre/foto fija. |
| `>= 1024px` (Desktop) | PC de tienda / Oficina | Sidebar fija (`240px`) colapsable con logotipo **ALEX JOYERÍA**, enlaces por rol y tarjeta inferior de perfil/tema. | Cuadrícula de 3-4 columnas con fotografía `aspect-[4/3]` o tabla densa de lectura rápida con acciones al paso. |

### Regla de Conmutación de Vista en `/inventory`
* Control segmentado accesible (`aria-label="Cambiar vista de inventario"`):
  * **Cuadrícula (`Grid`):** Destaca la fotografía WebP de la joya (con placeholder geométrico refinado de gema/destello si no tiene foto), badge de categoría/material, peso, stock badge (`En stock` / `Bajo` / `Agotado`) y precio de venta (más costo/ganancia visibles discretamente solo para `ADMIN`).
  * **Tabla (`Table`):** Filas compactas con miniatura `48x48px`, SKU, nombre, categoría, material, peso, precio de llegada (`ADMIN`), precio de venta, ganancia (`ADMIN`), stock con ajuste rápido y menú contextual de acciones.

---

## 5. Matriz Obligatoria de Estados UI y Accesibilidad

Todo componente interactivo y vista de datos debe implementar:
1. **Idle (Reposo):** Contraste AA, jerarquía visual clara.
2. **Hover & Focus-Visible:** Anillo de foco visible (`ring-2 ring-brand-gold ring-offset-2`).
3. **Active / Loading:** Feedback inmediato en botones (`disabled` + spinner sutil) y `Skeleton` estructural (nunca pantalla en blanco ni spinner gigante centrado) al cargar listas/tablas.
4. **Empty State:** Ilustración/icono vectorial consistente + mensaje claro + CTA directo (ej. *"Aún no hay joyas registradas"* -> botón *"+ Registrar primera joya"* o *"Limpiar filtros"* si hay búsqueda activa).
5. **Error State:** Alertas inline claras con causa y acción de reintento (`role="alert"` / `aria-invalid="true"` en formularios).
6. **Transiciones:** `150ms–200ms` funcionales sin animaciones decorativas que retrasen el trabajo.

---

## 6. Ergonomía Específica del Punto de Venta (`/pos` y `/pos/sales`)

* **Separación entre consulta y zona de cobro:** El acceso secundario `"Historial de ventas"` se ubica en la cabecera superior derecha de `/pos`, separado espacialmente del botón primario **`Confirmar Venta`** para evitar pulsaciones accidentales en mostrador.
* **Vista dividida responsiva:** En Desktop (`>= 1024px`), catálogo rápido a la izquierda y ticket/cobro fijo (`sticky`) a la derecha; en Tablet/Móvil (`< 1024px`), alternancia accesible entre **Catálogo** y **Ticket de cobro** con resumen persistente de ítems/total y controles `>= 44×44px`.
* **Impresión limpia de comprobante (`VTA-XXXX`) Estilo Boutique:** Modal de recibo con reglas `@media print` que ocultan la navegación y muestran únicamente el comprobante oficial de **ALEX JOYERÍA** (sin exponer nunca precios de llegada ni ganancias), utilizando líneas punteadas sutiles (`border-dashed`) en lugar de bordes negros pesados, con fecha y hora explícitas en cabecera y jerarquía tipográfica donde el nombre de la joya prevalece sobre el SKU.
* **Normalización de tarjetas de catálogo POS:** Contenedores de imagen con relación de aspecto estricta `aspect-[4/3]`, `overflow-hidden`, imagen `object-cover`, fallback idéntico con gema y tarjetas de altura homogénea (`h-full flex flex-col justify-between`) para evitar desniveles entre productos con o sin fotografía.

---

## 7. Ergonomía del Mostrador de Exhibición (`/catalogo`) y Acciones en Lote

* **Mostrador Público (`/catalogo`):**
  * Atmósfera boutique refinada: tipografía limpia, espaciado generoso, fotografías `aspect-[4/3]` con fondo neutral y bordes suaves con tokens `border-border/60`.
  * Cabecera con botón de acceso dinámico:
    * Sin sesión: Botón `"Ingresar"` con ícono `LogIn`.
    * Con sesión: Botón `"Panel Administrativo"` (ícono `LayoutDashboard`) para `ADMIN` o `"Punto de Venta"` (ícono `Store`) para `SELLER`.
    * Estilo semántico dorado sutil (`bg-primary/10 text-primary border-primary/20 hover:bg-primary/20 hover:text-primary`), touch targets $\ge 44\text{px}$ en mobile (`min-h-[44px] md:min-h-[36px]`) y foco visible `focus-visible:ring-2 focus-visible:ring-brand-gold`.
  * Filtros en pills/chips táctiles `>= 44px` en móviles y tablet para navegación fluida en mostrador.
  * Diálogo Modal de Detalle con visualizador de imagen maximizada (zoom/lightbox accesible) con foco atrapado y cierre mediante tecla `Esc` o botón de cierre con `aria-label="Cerrar vista detallada"`.
  * Botón CTA `"Consultar pieza"` con icono de mensaje/WhatsApp para atención omnicanal inmediata.
* **Barra Flotante de Acciones en Lote (`/inventory` modo Tabla):**
  * Aparece anclada en la parte inferior de la pantalla (`fixed bottom-6 left-1/2 -translate-x-1/2`) con elevación `shadow-xl`, borde semántico `border-brand-gold/30`, fondo `bg-card/95 backdrop-blur-md` y z-index controlado.
  * Muestra contador de elementos seleccionados (`X seleccionadas`), botones secundarios para `Publicar` y `Pasar a borrador`, y botón de cierre/deselección. Accesible por teclado y con contraste WCAG AA.
