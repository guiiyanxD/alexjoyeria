---
name: ALEX JOYERÍA
description: Sistema de diseño Atelier de Alta Joyería (Paleta D "Oro Champán" Éclat) con Bodoni Moda y Hanken Grotesk para gestión operativa y mostrador público en modos Claro y Oscuro.
colors:
  antique-gold: "#8F6110"
  champagne-gold: "#D2A648"
  champagne-glow: "#F8E08C"
  champagne-tint: "#F3E2B3"
  bronze-ink: "#2A1D08"
  ivory-canvas: "#FBF7EE"
  warm-linen: "#F4ECDA"
  porcelain-white: "#FFFFFF"
  obsidian-ink: "#1F1810"
  warm-taupe: "#6B5D45"
  sand-hairline: "#E9DFC8"
  obsidian-canvas: "#14100B"
  dark-atelier: "#1A150E"
  espresso-card: "#1E1810"
  ivory-light: "#F7F0E2"
  warm-pewter: "#BFB195"
  dark-bronze-border: "#3A2F1C"
  dark-gold-ink: "#F0CB6E"
  dark-gold-tint: "#3A2E17"
  crimson-garnet: "#A8321F"
typography:
  display:
    fontFamily: "\"Bodoni Moda Variable\", serif"
    fontSize: "2.5rem"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "\"Bodoni Moda Variable\", serif"
    fontSize: "1.75rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  title:
    fontFamily: "\"Hanken Grotesk\", system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  body:
    fontFamily: "\"Hanken Grotesk\", system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "\"Hanken Grotesk\", system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.02em"
rounded:
  md: "8px"
  lg: "16px"
  xl: "24px"
  "2xl": "28px"
  "3xl": "32px"
  full: "9999px"
  arch: "200px 200px 20px 20px"
---

# Design System: ALEX JOYERÍA (Oro Champán Éclat)

<!-- impeccable:design-map -->
Name: ALEX JOYERÍA
Colors: primary: antique-gold #8F6110; neutral: ivory-canvas #FBF7EE; primary: champagne-gold #D2A648; secondary: quartz-champagne #F3E2B3; text: espresso #1F1810; dark-bg: warm-ebony #14100B; dark-primary: bright-gold #F0CB6E
Fonts: Bodoni Moda (display, headline), Hanken Grotesk (title, body, label, tabular-nums)
Radius: md 8px, lg 16px, 2xl 28px, 3xl 32px, arch 200px 200px 20px 20px, full 9999px
North Star: "El Atelier de Alta Joyería — Oro que Brilla"
Rules:
- The Multi-Stop Gold Shine Rule. Toda superficie dorada protagónica usa el degradado `--goldg` (`#FFF1BF` a `#C98F2E`) con reflejo blanco en hover, jamás un relleno amarillo plano o mostaza.
- The Zero-Hex-in-JSX Rule. Todos los componentes consumen exclusivamente variables y clases semánticas de Tailwind/CSS; ningún componente `.tsx` declara colores hexadecimales literales.
- The Tabular Numerals Rule. Todo código SKU, peso en gramos (`4.5 g`), precio de llegada, precio de venta, ganancia y conteo de stock aplica obligatoriamente `tabular-nums` con Hanken Grotesk.
- The Arch-Stage Rule. Las joyas en el catálogo público se exhiben sobre un pedestal arqueado (`rounded-t-[200px] rounded-b-[20px]`) con iluminación radial suave.
- The Zero-KPI-Inventory Rule. La vista `/inventory` prohíbe tarjetas numéricas de resumen o KPIs en cabecera para mantener el foco operativo en las piezas.
Map: tailwind.config.ts
Full: docs/specs/05-design-system.md
