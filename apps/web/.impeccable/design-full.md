---
name: ALEX JOYERÍA
description: Sistema de diseño Atelier de Alta Joyería calibrado en oro champán (#ddbe78) para gestión operativa de inventario y personal en modos Claro y Oscuro.
colors:
  antique-gold: "#826525"
  antique-gold-deep: "#6B521C"
  champagne-gold: "#DDBE78"
  champagne-glow: "#E8CE92"
  champagne-tint: "#F7F0DF"
  bronze-ink: "#594314"
  ivory-canvas: "#FCFBF8"
  warm-linen: "#F6F3EC"
  porcelain-white: "#FFFFFF"
  obsidian-ink: "#171511"
  warm-taupe: "#625B4E"
  sand-hairline: "#E7E0D0"
  obsidian-canvas: "#100F0C"
  dark-atelier: "#161410"
  espresso-card: "#1C1914"
  ivory-light: "#F5F1E8"
  warm-pewter: "#ABA290"
  dark-bronze-border: "#2E2920"
  dark-gold-ink: "#14120E"
  dark-gold-tint: "#2A2418"
  soft-champagne: "#EED9A5"
  emerald-forest: "#1F6F4A"
  emerald-tint: "#EAF7F0"
  amber-ochre: "#9A5B13"
  amber-tint: "#FDF3E3"
  crimson-garnet: "#B42318"
  crimson-tint: "#FEECEB"
typography:
  headline:
    fontFamily: "\"Plus Jakarta Sans Variable\", \"Plus Jakarta Sans\", system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  title:
    fontFamily: "\"Plus Jakarta Sans Variable\", \"Plus Jakarta Sans\", system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  body:
    fontFamily: "\"Plus Jakarta Sans Variable\", \"Plus Jakarta Sans\", system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "\"Plus Jakarta Sans Variable\", \"Plus Jakarta Sans\", system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.05em"
rounded:
  md: "8px"
  lg: "12px"
  xl: "16px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  "2xl": "32px"
components:
  button-primary:
    backgroundColor: "{colors.antique-gold}"
    textColor: "{colors.porcelain-white}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.antique-gold-deep}"
  button-secondary:
    backgroundColor: "{colors.porcelain-white}"
    textColor: "{colors.obsidian-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "40px"
  button-outline-gold:
    backgroundColor: "{colors.champagne-tint}"
    textColor: "{colors.bronze-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
    height: "40px"
  input-field:
    backgroundColor: "{colors.porcelain-white}"
    textColor: "{colors.obsidian-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "40px"
  badge-gold:
    backgroundColor: "{colors.champagne-tint}"
    textColor: "{colors.bronze-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  card:
    backgroundColor: "{colors.porcelain-white}"
    textColor: "{colors.obsidian-ink}"
    rounded: "{rounded.lg}"
    padding: "20px"
  nav-item-active:
    backgroundColor: "{colors.champagne-tint}"
    textColor: "{colors.bronze-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
---

# Design System: ALEX JOYERÍA

## Overview

**Creative North Star: "El Atelier de Alta Joyería"**

El sistema visual de **ALEX JOYERÍA** está concebido como una herramienta operativa refinada, silenciosa y precisa que retrocede frente a las piezas fotografiadas. Sobre lienzos cálidos de marfil en modo claro y obsidiana profunda en modo oscuro, el oro champán (`#ddbe78`) actúa con moderación editorial para marcar identidad, foco activo y jerarquía interactiva sin competir con el producto.

El lenguaje rechaza la sobrecarga de métricas decorativas: en el inventario se prohíben las tarjetas KPI para priorizar la lectura directa en cuadrícula fotográfica o tabla densa conmutable. Cada interacción responde con rapidez funcional y accesibilidad WCAG AA/AAA en escritorio, tablet de mostrador y móvil.

**Key Characteristics:**
- Estética boutique silenciosa centrada en la fotografía, peso, material y precio de cada joya.
- Dualidad cromática calibrada entre Modo Claro (*Marfil Porcelana*) y Modo Oscuro (*Obsidiana Cálida*) derivada exactamente de `#DDBE78`.
- Navegación adaptativa por rol (`Administrador` vs `Vendedor`) con escritura ciega de costos y cero exposición de márgenes para vendedores.
- Vistas operativas limpias con estados explícitos de carga (`Skeleton`), vacío útil, error inline y confirmación sin interrupciones gratuitas.

## Colors

La paleta articula un único acento metálico dorado calibrado en luminancia según el tema, acompañado de neutros cálidos libres de grises azulados fríos o negros puros.

### Primary
- **Oro Antiguo (`antique-gold`)** (`#826525`): Color de acción primaria (`--primary`) en Modo Claro para botones principales, enlaces e iconos activos, logrando contraste WCAG AA (`5.1:1`) sobre blanco puro.
- **Oro Antiguo Profundo (`antique-gold-deep`)** (`#6B521C`): Estado hover (`--primary-hover`) de acciones principales en Modo Claro.
- **Oro Champán (`champagne-gold`)** (`#DDBE78`): Color identitario exacto de la marca (`--brand-gold`), empleado en el logotipo, anillos de foco por teclado, bordes activos, acentos suaves y como relleno primario en Modo Oscuro con tinta obsidiana (`#14120E`, contraste `>9.3:1` WCAG AAA).
- **Resplandor Champán (`champagne-glow`)** (`#E8CE92`): Estado hover del botón primario en Modo Oscuro.
- **Tinte Champán (`champagne-tint`)** (`#F7F0DF`) y **Tinta Bronce (`bronze-ink`)** (`#594314`): Superficie y texto de selección activa en navegación, etiquetas de categoría y resaltado de texto (`::selection`), reemplazados en Modo Oscuro por **Tinte Dorado Oscuro (`dark-gold-tint`)** (`#2A2418`) y **Champán Suave (`soft-champagne`)** (`#EED9A5`).

### Neutral
- **Marfil Porcelana (`ivory-canvas`)** (`#FCFBF8`): Lienzo principal (`--background`) en Modo Claro para sesiones prolongadas sin deslumbramiento.
- **Lino Cálido (`warm-linen`)** (`#F6F3EC`): Superficie secundaria (`--surface-subtle`) para sidebar, cabeceras de tabla y barras de filtro en Claro.
- **Blanco Porcelana (`porcelain-white`)** (`#FFFFFF`): Superficie elevada de tarjetas, inputs y paneles (`--card`) en Claro.
- **Obsidiana Cálida (`obsidian-ink`)** (`#171511`), **Taupe Cálido (`warm-taupe`)** (`#625B4E`) y **Línea Arena (`sand-hairline`)** (`#E7E0D0`): Jerarquía de texto principal, texto secundario y divisores de `1px` en Modo Claro.
- **Lienzo Obsidiana (`obsidian-canvas`)** (`#100F0C`), **Atelier Oscuro (`dark-atelier`)** (`#161410`), **Tarjeta Espresso (`espresso-card`)** (`#1C1914`), **Marfil Claro (`ivory-light`)** (`#F5F1E8`), **Peltre Cálido (`warm-pewter`)** (`#ABA290`) y **Borde Bronce Oscuro (`dark-bronze-border`)** (`#2E2920`): Equivalentes tonales exactos para Modo Oscuro evitando `#000000` puro.

### Semantic States
- **Verde Bosque (`emerald-forest`)** (`#1F6F4A`) sobre **Tinte Esmeralda (`emerald-tint`)** (`#EAF7F0`): Stock saludable y cuentas activas (en Oscuro `#5AC994` sobre `#142B20`).
- **Ocre Ámbar (`amber-ochre`)** (`#9A5B13`) sobre **Tinte Ámbar (`amber-tint`)** (`#FDF3E3`): Alerta de stock bajo y cuentas con contraseña inicial pendiente (en Oscuro `#F0B45A` sobre `#2C2010`).
- **Granate Carmesí (`crimson-garnet`)** (`#B42318`) sobre **Tinte Carmesí (`crimson-tint`)** (`#FEECEB`): Agotado, usuarios desactivados y errores de validación (en Oscuro `#F87171` sobre `#2F1515`).

### Named Rules
**The Luminance-Calibrated Gold Rule.** El oro champán (`#DDBE78`) jamás se utiliza como texto pequeño o fondo de botón con letra blanca sobre superficies claras; en Modo Claro cede el rol interactivo al Oro Antiguo (`#826525`) y brilla en Modo Oscuro como relleno primario sobre tinta obsidiana (`#14120E`).

**The Zero-Hex-in-JSX Rule.** Todos los componentes consumen exclusivamente variables semánticas (`bg-background`, `bg-card`, `text-primary`, `border-brand-gold`); ningún componente `.tsx` declara colores hexadecimales literales.

## Typography

**Body & UI Font:** `Plus Jakarta Sans Variable` (fuente variable local auto-hospedada, con fallback `system-ui, sans-serif`).

**Character:** Una única familia geométrica humanista sostiene toda la interfaz operativa con escala fija y compacta (`~1.15`), reservando el trazo caligráfico exclusivamente para el logotipo maestro de **ALEX JOYERÍA**.

### Hierarchy
- **Headline (`h1` de módulo)** (`600`, `1.5rem` / `24px`, `1.25` line-height, `-0.025em` tracking): Encabezados principales de Inventario, Personal, Configuración y Mi Perfil.
- **Title (`h2` de panel/tarjeta)** (`600`, `1.125rem` / `18px`, `1.35` line-height): Títulos de tarjetas de configuración, modales (`Dialog`) y paneles deslizantes (`Sheet`).
- **Body (operativo y tablas)** (`400`–`500`, `0.875rem` / `14px`, `1.5` line-height): Celdas de tabla, descripciones, entradas de formulario y botones.
- **Label (etiquetas, cabeceras y badges)** (`600`, `0.75rem` / `12px`, `1.2` line-height, `0.05em` tracking, mayúsculas en labels y `<th>`): Etiquetas de campo, encabezados de tabla y píldoras de estado.

### Named Rules
**The Tabular Numerals Rule.** Todo código SKU, peso en gramos (`4.5 g`), precio de llegada, precio de venta, ganancia y conteo de stock aplica obligatoriamente `tabular-nums` (`font-variant-numeric: tabular-nums`) para alineación vertical exacta en tablas y tarjetas.

**The No-Display-UI Rule.** Ningún botón, etiqueta de formulario ni celda de datos emplea fuentes Display o serif caligráfica.

## Layout

La aplicación utiliza un **Shell de Barra Lateral Colapsable + Área de Trabajo Fluida** (`max-w-7xl` centrado dentro de `<main>`) sobre cuadrícula base de `4px / 8px` (`p-4`, `p-5`, `p-6`, `gap-3`, `gap-4`, `gap-6`):

- **Móvil (`< 768px`):** Header fijo superior (`56px`) con menú deslizable izquierdo (`Sheet`, ancho máx. `320px`), selector de tema y áreas táctiles mínimas de `44×44px` en acciones críticas. La cuadrícula de joyas colapsa a `1` columna y las tablas administrativas cambian a tarjetas apiladas.
- **Tablet (`768px – 1023px`):** Sidebar colapsada por defecto a barra de iconos (`72px`) con botón de expansión manual; cuadrícula de inventario en `2` columnas y tabla con primera columna fija (`sticky left-0`) durante scroll horizontal.
- **Desktop (`>= 1024px` / `xl: >= 1280px`):** Sidebar expandida (`244px`) colapsable a `72px`; cuadrícula de inventario en `3` a `4` columnas o tabla densa de lectura rápida con ancho mínimo controlado (`min-w-[760px]`).
- **Inventario Conmutable:** Selector segmentado persistente (`Cuadrícula ↔ Tabla`) acompañado únicamente de barra de búsqueda y filtros por categoría, material y estado de stock.

### Named Rules
**The Zero-KPI-Inventory Rule.** La vista `/inventory` prohíbe tarjetas numéricas de resumen o KPIs en cabecera para mantener el foco operativo en las piezas y evitar el patrón genérico de plantilla analítica.

## Elevation & Depth

El sistema combina **capas tonales separadas por bordes nítidos de `1px`** en reposo con **elevación ambiental sutil** reservada para transiciones de estado y capas flotantes:

### Shadow Vocabulary
- **Sombra Sutil (`subtle`)** (`0 1px 2px 0 rgb(23 21 17 / 0.05)`): Despegue mínimo en botones primarios/secundarios, tarjetas y barras de filtro en reposo.
- **Sombra Elevada (`elevated`)** (`0 8px 24px -4px rgb(23 21 17 / 0.12)`): Aplicada en tarjetas de joya al pasar el cursor (`hover`), tarjeta de login, modales (`Dialog`) y paneles laterales (`Sheet`).

### Named Rules
**The Hairline-First Rule.** Las superficies descansan sobre contraste tonal (`--background` vs `--surface-subtle` vs `--card`) y bordes de `1px`; la sombra elevada aparece únicamente para comunicar foco flotante o interactividad activa.

## Shapes

El lenguaje formal privilegia **esquinas suavemente redondeadas y geometría limpia** coherentes con el corte biselado de alta joyería:

- **Controles e Inputs (`8px` / `rounded-lg`):** Botones, campos de texto, selectores, alertas y filas de lista interna.
- **Tarjetas, Tablas y Miniaturas (`12px` / `rounded-xl`):** Tarjetas de inventario, tablas contenedoras, marcos de fotografía en proporción `4:3` y emblema de marca.
- **Contenedores Destacados (`16px` / `rounded-2xl`):** Tarjeta de autenticación `/login` y estados vacíos con borde discontinuo.
- **Píldoras y Avatares (`9999px` / `rounded-full`):** Badges de categoría, material y estado de stock, más avatares circulares (`36px`–`80px`) y barra de desplazamiento personalizada (`8px`).

## Components

Los componentes privilegian un carácter **refinado y contenido** (*refined and restrained*), con transiciones funcionales de `150ms–200ms` y cobertura completa de estados (`idle`, `hover`, `focus-visible`, `active`, `disabled`, `loading`, `error`).

### Buttons
- **Shape:** Esquinas suavemente redondeadas (`8px`), altura estándar `40px` (`sm: 36px`, `lg: 44px`, `icon: 40×40px`, ampliadas a `44px` en móvil).
- **Primary:** Relleno `antique-gold` (`#826525`) con texto blanco (`#FFFFFF`) en Claro, o `champagne-gold` (`#DDBE78`) con texto obsidiana (`#14120E`) en Oscuro; padding `8px 16px`, compresión táctil sutil `scale-[0.99]` en `:active`.
- **Hover / Focus:** Transición de `150ms` hacia `antique-gold-deep` / `champagne-glow`; anillo `focus-visible` de `2px` en `champagne-gold` con offset de `2px`.
- **Secondary / Ghost / OutlineGold / Destructive:** `Secondary` sobre `card` con borde `1px`; `Ghost` con hover sobre `champagne-tint`; `OutlineGold` con borde `champagne-gold` y fondo tintado; `Destructive` reservado a revocaciones y eliminación lógica.

### Chips
- **Style:** Píldoras `rounded-full` de `12px` (`font-medium`, padding `2px 10px`).
- **State:** Variantes semánticas `gold` (categoría y rol Administrador), `neutral` (material, SKU y rol Vendedor), `success` (En stock / Activo), `warning` (Stock bajo / Clave inicial) y `destructive` (Agotado / Desactivado).

### Cards / Containers
- **Corner Style:** `12px` (`rounded-xl`), salvo tarjeta de `/login` y *empty states* (`16px`).
- **Background:** `porcelain-white` (`#FFFFFF`) en Claro / `espresso-card` (`#1C1914`) en Oscuro.
- **Shadow Strategy:** `subtle` en reposo; `elevated` + borde `champagne-gold` al 60% de opacidad en hover de tarjetas de joya.
- **Border & Padding:** Borde sólido `1px` (`sand-hairline` / `dark-bronze-border`); padding `20px` (`p-5`) en tarjetas estándar y `16px` (`p-4`) en tarjetas de cuadrícula.

### Inputs / Fields
- **Style:** Fondo `card`, borde `1px`, altura `40px` (`8px` radius), texto `14px` y placeholder en tono neutro cálido.
- **Focus:** Borde `champagne-gold` y anillo `ring-2 ring-brand-gold` (también aplicado vía `focus-within` en etiquetas envolventes de subida de imagen).
- **Error / Disabled:** `aria-[invalid=true]` con borde y anillo `crimson-garnet`; estado `disabled` sobre superficie `surface-subtle` al `65%` de opacidad (usado en el correo inmutable de `/profile`).

### Navigation
- **Style & States:** Enlaces en columna con altura mínima táctil `44px`, padding `10px 12px` y radio `8px`. Estado activo (`aria-current="page"`) resaltado con fondo `champagne-tint`, borde sutil dorado (`brand-gold` al 35% de opacidad) y texto `bronze-ink` (en Oscuro `dark-gold-tint` + `soft-champagne`).
- **Mobile Treatment:** Barra superior compacta (`56px`) con botón hamburguesa que despliega navegación lateral en `Sheet` accesible con gestión y trampa de foco (`useFocusTrap`).

### Jewel Detail & Form Sheets (Signature Component)
- Paneles deslizantes laterales (`Sheet`, `max-w-xl`) para registro/edición con sugerencia automática de precio de venta (`llegada + $150` configurable), ajuste atómico de stock e historial cronológico de movimientos, con foco inicial automático, cierre por `Escape` y retorno de foco al disparador.

## Do's and Don'ts

### Do:
- **Do** calibrar siempre cualquier variante de `#DDBE78` manteniendo contraste mínimo `>= 4.5:1` en textos/botones (usando `#826525` sobre claro y `#DDBE78` con `#14120E` en oscuro).
- **Do** aplicar `tabular-nums` en precios, pesos (`4.5 g`), SKU y unidades de stock.
- **Do** implementar los estados visuales (`Idle`, `Hover`, `Focus`, `Loading Skeleton`, `Empty State` con CTA y `Error` inline con reintento) en toda vista de datos.
- **Do** adaptar el logotipo en `/login` entre [logo.jpeg](file:///C:/Users/USUARIO/Desktop/proyectos_personales/julieth/joyeria/apps/web/public/images/logo.jpeg) (`mix-blend-multiply` en claro) y `<BrandLogo />` vectorial en oscuro para evitar recortes rectangulares.
- **Do** mantener áreas táctiles `>= 44×44px` en móvil y foco cíclico atrapado (`useFocusTrap`) en todo `Dialog` o `Sheet`.

### Don't:
- **Don't** agregar tarjetas KPI ni contadores agregados tipo dashboard financiero en la vista de `/inventory`.
- **Don't** escribir valores hexadecimales directamente en archivos `.tsx` o `.ts` de interfaz; todo token vive en `globals.css` y `tailwind.config.ts`.
- **Don't** usar fuentes Display en etiquetas de formulario, botones o celdas de tabla, ni usar `window.confirm()` / `alert()` nativos del navegador.
- **Don't** exponer campos ni columnas visuales de `precio de llegada` o `ganancia` en vistas de edición o consulta cuando el rol sea `Vendedor` (`SELLER`).
