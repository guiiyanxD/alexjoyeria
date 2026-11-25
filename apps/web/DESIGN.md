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

<!-- impeccable:design-map -->
Name: ALEX JOYERÍA
Colors: primary: antique-gold #826525; neutral: ivory-canvas #FCFBF8; semantic: emerald-forest #1F6F4A; primary: antique-gold-deep #6B521C; primary: champagne-gold #DDBE78 (+22 more in the sidecar)
Fonts: Plus Jakarta Sans Variable (headline, title, body, label)
Spacing: xs 4px, sm 8px, md 16px, lg 20px, xl 24px, 2xl 32px
Radius: md 8px, lg 12px, xl 16px, full 9999px
North Star: "El Atelier de Alta Joyería"
Rules:
- The Luminance-Calibrated Gold Rule. El oro champán (`#DDBE78`) jamás se utiliza como texto pequeño o fondo de botón con letra blanca sobre superficies claras; en Modo Claro cede el rol interactivo al Oro Antiguo (`#826525`) y brilla en Modo Oscuro como relleno primario s...
- The Zero-Hex-in-JSX Rule. Todos los componentes consumen exclusivamente variables semánticas (`bg-background`, `bg-card`, `text-primary`, `border-brand-gold`); ningún componente `.tsx` declara colores hexadecimales literales.
- The Tabular Numerals Rule. Todo código SKU, peso en gramos (`4.5 g`), precio de llegada, precio de venta, ganancia y conteo de stock aplica obligatoriamente `tabular-nums` (`font-variant-numeric: tabular-nums`) para alineación vertical exacta en tablas y tarjetas.
- The No-Display-UI Rule. Ningún botón, etiqueta de formulario ni celda de datos emplea fuentes Display o serif caligráfica.
- The Zero-KPI-Inventory Rule. La vista `/inventory` prohíbe tarjetas numéricas de resumen o KPIs en cabecera para mantener el foco operativo en las piezas y evitar el patrón genérico de plantilla analítica.
- (+1 more)
Elevation:
- Sombra Sutil (`subtle`): 0 1px 2px 0 rgb(23 21 17 / 0.05)
- Sombra Elevada (`elevated`): 0 8px 24px -4px rgb(23 21 17 / 0.12)
Don't:
- Don't agregar tarjetas KPI ni contadores agregados tipo dashboard financiero en la vista de `/inventory`.
- Don't escribir valores hexadecimales directamente en archivos `.tsx` o `.ts` de interfaz; todo token vive en `globals.css` y `tailwind.config.ts`.
- Don't usar fuentes Display en etiquetas de formulario, botones o celdas de tabla, ni usar `window.confirm()` / `alert()` nativos del navegador.
- Don't exponer campos ni columnas visuales de `precio de llegada` o `ganancia` en vistas de edición o consulta cuando el rol sea `Vendedor` (`SELLER`).
Map: tailwind.config.ts
Full: .impeccable/design-full.md (read a section when you need its detail)
