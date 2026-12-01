# SPEC-005: Sistema de Diseño UI/UX y Tokens (ALEX JOYERÍA)

| Metadato | Detalle |
| :--- | :--- |
| **Documento ID** | `SPEC-005-DESIGN-SYSTEM` |
| **Título** | Sistema de Diseño de Alta Joyería (Paleta D: "Oro Champán" Éclat), Tipografía Bodoni Moda + Hanken Grotesk, Pedestales Arqueados y Registros Operativos |
| **Estado** | `Aprobado` (Consensuado vía `/grill-me` bajo `@skill:impeccable`) |
| **Versión** | `2.0.0` |
| **Fecha de Creación** | Noviembre 2026 |
| **Proyecto** | ALEX JOYERÍA |
| **Stack UI** | Next.js App Router + Tailwind CSS + shadcn/ui + Radix Primitives + Lucide Icons |

---

## 1. Dirección Estética y Principios ("Oro Champán" Éclat)

El diseño de **ALEX JOYERÍA** evoluciona hacia el concepto de **Oro Clásico concebido para Brillar**: el oro se modela como luz sobre metal noble en lugar de un relleno plano. Se combinan superficies de marfil cálido, tinta espresso para texto y facetas de champán reflectantes:

1. **Por qué este oro no parece mostaza:**
   * El tono (*hue*) se mantiene estrictamente entre 38° y 46° (nunca superando 50° que deriva en oliva o mostaza).
   * Toda superficie de oro protagonista es un **degradado multi-stop** (`--goldg`) con resalte crema (`#FFF1BF`) y sombra bronce profunda (`#C98F2E`, `#8E5F17`). Se prohíben rellenos amarillos planos.
   * El oro tiene dinamismo sutil: barrido de luz blanca en hover sobre botones primarios, estrellas de cuatro puntas titilando y anillo rotatorio en tarjeta insignia.
   * En modo oscuro, el oro se acompaña de **ébano cálido** (`#14100B`), jamás negro `#000000` puro.
   * El oro ocupa aproximadamente el 10% de la pantalla; las grandes áreas descansan en marfil o ébano.
2. **Restricciones de Diseño (`Craft Floor`):**
   * **Cero tarjetas KPI** en `/inventory` (se preserva la regla de oro: sin métricas financieras en cabecera).
   * **Cero colores hexadecimales en JSX/TSX:** Todo componente consume tokens semánticos de Tailwind/CSS.
   * **Numeralia tabular obligatoria:** Todo precio, peso (`4.5 g`), SKU y stock aplica `tabular-nums` con Hanken Grotesk.

---

## 2. Paleta de Colores y Tokens Semánticos (Paleta D)

### 2.1. Modo Claro (Light Theme — *Marfil Cálido & Oro Champán*)

| Token Semántico | Variable CSS | Valor Hex / Gradiente | Uso y Contraste |
| :--- | :--- | :--- | :--- |
| Fondo Principal | `--background` / `--bg` | `#FBF7EE` | Marfil cálido acogedor (ivory canvas). |
| Superficie / Tarjetas | `--card` / `--surface` | `#FFFFFF` | Tarjetas y diálogos con borde sutil de 1px. |
| Cuarzo Champán | `--quartz` / `--accent-surface`| `#F3E2B3` | Tags, chips y superficies suaves. |
| Platino / Borde Dorado | `--plat` / `--border-gold` | `#D2A648` | Trazos finos de metal noble y bordes activos. |
| Primario / Tinta Oro | `--primary` | `#8F6110` | Texto de énfasis, iconos y focus (>5:1 en `--bg`). |
| Texto Principal | `--foreground` / `--text` | `#1F1810` | Espresso profundo (contraste >14:1, nunca negro puro). |
| Texto Secundario | `--muted-foreground` / `--muted` | `#6B5D45` | Tono bronce/topo cálido (contraste >6:1). |
| Borde Estándar | `--border` / `--line` | `#E9DFC8` | Líneas suaves de 1px entre elementos. |
| Tint / Campos Silenciosos| `--tint` / `--surface-subtle` | `#F4ECDA` | Campos tranquilos y controles segmentados. |
| Halo Dorado | `--halo` | `rgba(201,143,46,0.25)` | Resplandor suave cálido (sin sombras grises). |
| Error / Destructivo | `--destructive` / `--err` | `#A8321F` | Alertas y errores inline accesibles. |
| **Brillo de Oro Multi-stop**| `--goldg` | `linear-gradient(135deg,#FFF1BF 0%,#F6D56F 26%,#E2AE3A 52%,#F8E08C 74%,#C98F2E 100%)` | Botones de acción clave y detalles dorados. |
| Texto sobre Oro | `--on-gold` | `#2A1D08` | Texto espresso sobre el degradado dorado (>8:1). |

### 2.2. Modo Oscuro (Dark Theme — *Ébano Cálido & Oro Radiante*)

| Token Semántico | Variable CSS | Valor Hex / Gradiente | Uso y Contraste |
| :--- | :--- | :--- | :--- |
| Fondo Principal | `--background` / `--bg` | `#14100B` | Ébano cálido profundo (warm ebony). |
| Superficie / Tarjetas | `--card` / `--surface` | `#1E1810` | Tarjetas y contenedores oscuros elevados. |
| Cuarzo Oscuro | `--quartz` / `--accent-surface`| `#3A2E17` | Chips y superficies interactivas suaves. |
| Platino Oscuro | `--plat` / `--border-gold` | `#CDA44A` | Trazos y bordes metálicos. |
| Primario / Oro Luminoso | `--primary` | `#F0CB6E` | Oro brillante seguro para texto e iconos en dark (>9:1). |
| Texto Principal | `--foreground` / `--text` | `#F7F0E2` | Marfil suave de alta legibilidad. |
| Texto Secundario | `--muted-foreground` / `--muted` | `#BFB195` | Piedra cálida (contraste >6.5:1). |
| Borde Estándar | `--border` / `--line` | `#3A2F1C` | Líneas oscuras sutiles. |
| Tint / Superficie Subtíl | `--tint` / `--surface-subtle` | `#1A150E` | Fondos de controles y reposo. |
| Halo Luminoso | `--halo` | `rgba(240,203,110,0.28)`| Resplandor dorado nocturno. |
| Error / Destructivo Dark | `--destructive` / `--err` | `#FF9A86` | Rojo suave accesible sobre ébano. |

---

## 3. Tipografía

1. **Titulares y Display:** **`Bodoni Moda`** (`400`–`700`, variable) vía `@fontsource-variable/bodoni-moda`.
   * Tracking ajustado entre `-0.015em` y `-0.025em`, interlineado compacto `0.95–1.1`.
   * Titular principal del Hero público (`/catalogo`) en peso `700` (`font-bold`) para presencia editorial sólida sobre el lienzo facetado.
   * Los titulares se renderizan en texto plano espresso (`--text`), nunca texto dorado sobre fondo claro.
2. **Interfaz de Usuario y Cuerpo:** **`Hanken Grotesk`** (`400`, `500`, `600`, variable) vía `@fontsource-variable/hanken-grotesk`.
   * Lectura ágil, claridad geométrica y números tabulares nativos (`tabular-nums`) para precios, pesos y SKU.
3. **Mayúsculas y Minúsculas:** *Sentence case* natural en etiquetas y botones; se erradican los textos gritados en mayúsculas sostenidas innecesarias.

---

## 4. Formas, Radios y Contenedores de Exhibición

* **Escenario Galería de Joyería (`Gallery Frame`):** `rounded-[20px]` con relación `aspect-square` en tarjetas de catálogo (y visor contenido en modal `max-h-[320px]` desktop / `aspect-[16/10]` móvil), fondo tonal suave `--surface-subtle/60` y `ring-1 ring-inset ring-border/50`, exhibiendo la fotografía íntegra sin etiquetas superpuestas.
* **Tarjetas de Producto:** Radio generoso de `rounded-[28px]`, orden visual descendente: 1) imagen `aspect-square`, 2) fila **Precio** (`font-display`) + botón `"Ver detalles"` (sin flecha ni texto `"Precio Oficial"`), 3) categoría editorial, 4) nombre (`font-display font-bold`), 5) material + peso (SKU exclusivo del detalle modal).
* **Modal de Detalle Horizontal (`max-w-3xl`, `rounded-[28px]`):** Disposición de 2 columnas en `md+` (visor izquierdo + precio/ficha/descripción acotada/CTA `"Reservar"` en `btn-gold-shine` a la derecha) asegurando visibilidad inmediata del botón de reserva sin scroll vertical inicial; el SKU aparece en una única ubicación debajo del título como elemento interactivo en negrita con ícono de copiado (`Copy`/`Check`).
* **Tarjetas de Login y Hero:** Radio amplio de `rounded-[32px]`.
* **Campos de Entrada (Inputs):** `rounded-2xl` (16px) con altura ergonómica.
* **Botones y Chips:** Píldora completa (`rounded-full`) o `rounded-xl`.

---

## 5. Hero Interactivo en el Mostrador Público (`/catalogo`)

* **Landing Inmersiva a Viewport Completo (`min-h-[100dvh]`):**
  * La vista pública prescinde de navbar superior (`<header>`) y de banners/subtítulos en el Hero para desplegar el lienzo de facetas doradas a pantalla completa.
  * Presenta únicamente el título `<h1>` centrado (`Bodoni Moda` `font-bold`) y el botón CTA centrado (`Explorar catálogo` con `.btn-gold-shine`), el cual realiza un scroll animado suave (*ease-in-out* ~800 ms, respetando `prefers-reduced-motion`) hacia la exhibición de joyas.
* **Canvas 2D de Facetas de Cristal ("Flashlight on broken glass"):**
  * Malla triangulada interactiva con 5 matices de la familia dorada (champán 42°, oro 36°, ámbar 28°, cobre 18°, oro rosa 8°).
  * Haz de luz que sigue suavemente al cursor (`lerp 0.2`) iluminando las aristas e incrementando el brillo especular (`cos^6`).
  * En reposo sin cursor, oscila suavemente al 40% de intensidad; al interactuar sube al 100%.
  * Optimizado: se pausa fuera de pantalla (`IntersectionObserver`), limita DPR a 2 y desactiva el bucle bajo `prefers-reduced-motion` (redibujando frame estático ante `resize`).
* **Borde Anillo de Oro Rotatorio:** Implementado con `@property --gold-angle` y gradiente cónico enmascarado para enmarcar la tarjeta insignia.
* **Footer Boutique Integrado:** Centra el emblema SVG `BrandLogo` con acabado `.btn-gold-shine` (`--goldg` / `--on-gold`), el selector de tema (`ThemeToggleButton`) y el acceso contextual al sistema (`Ingresar` / `Panel Administrativo` / `Punto de Venta`).
* **Pantalla de Acceso (`/login`) — Split *Atelier Glass* & Firma Monumental:**
  * Despliega `HeroFacetCanvas` en viewport completo (`min-h-[100dvh]`) con layout asimétrico en escritorio (`lg:grid-cols-12`): tarjeta de acceso translúcida *Atelier Glass* (`rounded-[32px]`, `bg-card/90 backdrop-blur-xl`, sin logo duplicado) a la izquierda y bloque monumental **`[BrandEmblemHero SVG] Alex Joyería`** a la derecha (en móvil se apila marca arriba y formulario abajo).
  * `BrandEmblemHero` reutiliza los destellos estelares cóncavos sin caja contenedora (`BrandEmblemShapes`), rellenos con el degradado multi-stop `--gold-stop-1..5` (`--goldg`), contorno bronce sutil (`--primary` al 32%) para nitidez sobre Light Mode, halo `--halo` y destello diagonal enmascarado (`<clipPath>`), respetando `prefers-reduced-motion`.

---

## 6. Política de Registros y Densidad (Registers)

| Dimensión | Mostrador Público (`Store`) | Punto de Venta (`POS`) | Inventario Interno (`Inventory`) |
| :--- | :--- | :--- | :--- |
| **Densidad** | Confortable, fotografía amplia en pedestal | Áreas táctiles $\ge 48\text{px}$, totales destacados | Filas compactas (36–40px) de alta eficiencia |
| **Presencia del Oro** | Completa: botones `--goldg`, anillos, gemas | Una sola acción dorada protagónica (**Cobrar**) | Oro reservado solo para selección y totales |
| **Movimiento** | Canvas interactivo y halos de luz | Solo confirmación de cobro ($\le 150\text{ms}$) | Solo cambio de estado de fila |

---

## 7. Accesibilidad (WCAG AA Estricto)

* El texto sobre botones `--goldg` utiliza `--on-gold` (`#2A1D08`), garantizando un contraste superior a **8:1**.
* El texto espresso sobre marfil supera **14:1**.
* `:focus-visible` con anillo de 2px en `--primary` y offset de 2px–3px.
* Touch targets $\ge 44\times 44\text{px}$ en móvil y $\ge 48\times 48\text{px}$ en terminal POS.
* Canvas y elementos decorativos aislados con `aria-hidden="true"`.
