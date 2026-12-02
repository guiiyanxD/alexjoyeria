# Éclat — Design system (Palette D: "Oro Champán")

Source of truth for the visual language. Reference prototypes:
- Landing: https://claude.ai/artifact/ATiNEtnVmYQ2bQvFahvPKN
- Login (customer and team access): https://claude.ai/artifact/FKSeXpGgzy1zGyvJDYJCQQ

## 0. Concept
Classic gold, made to **shine**. Gold is treated as light on metal, never as a flat yellow fill.
Warm ivory surfaces, espresso ink for text, champagne for tags and quiet fields. The memorable element is a canvas of champagne facets
whose light follows the cursor, framed by gold that glints.

### Why this gold does not look like mustard
- Hue stays between 38° and 46°. Never drift toward 50° and above (olive/mustard).
- Every gold surface is a **multi-stop gradient** with a cream highlight (`#FFF1BF`) and a deeper bronze shadow (`#C98F2E`, `#8E5F17`). A single flat gold hex is not allowed.
- Gold moves: light sweeps across buttons, the gem's gradient rotates, ring borders turn slowly.
- Gold is never paired with flat pure black. Dark mode is warm ebony.

## 1. Color tokens
```css
:root {
  --bg: #FBF7EE;       /* warm ivory */
  --surface: #FFFFFF;
  --quartz: #F3E2B3;   /* champagne: tags, warm fields */
  --plat: #D2A648;     /* gold metal fallback for strokes */
  --primary: #8F6110;  /* deep gold ink: text, icons, focus (5:1 on --bg) */
  --text: #1F1810;     /* espresso, never pure black */
  --muted: #6B5D45;    /* about 6:1 on --bg */
  --line: #E9DFC8;
  --tint: #F4ECDA;     /* quiet fields, segmented controls */
  --glass: rgba(251,247,238,.78);
  --halo: rgba(201,143,46,.25);   /* glow, never a gray shadow */
  --err: #A8321F;
  --ease: cubic-bezier(.22,1,.36,1);

  /* The shine */
  --goldg: linear-gradient(135deg,#FFF1BF 0%,#F6D56F 26%,#E2AE3A 52%,#F8E08C 74%,#C98F2E 100%);
  --on-gold: #2A1D08;  /* text on gold */
}
:root[data-theme="dark"] {  /* warm ebony, never pure black */
  --bg: #14100B; --surface: #1E1810; --quartz: #3A2E17; --plat: #CDA44A;
  --primary: #F0CB6E;  /* bright gold: safe as text on dark */
  --text: #F7F0E2; --muted: #BFB195; --line: #3A2F1C; --tint: #1A150E;
  --glass: rgba(20,16,11,.74); --halo: rgba(240,203,110,.28); --err: #FF9A86;
}
```
Respect `prefers-color-scheme` when no explicit theme is set.
Gold ring border stops: `#C98F2E, #FFF1BF, #E2AE3A, #F8E08C, #8E5F17, #FFF1BF, #C98F2E`.
Gold metal stroke for jewelry illustrations: gradient `#F6D56F → #C98F2E → #F8E08C`.

## 2. Typography
- Display and headings: **Bodoni Moda** 400–500, tracking -.015 to -.025em, leading .95–1.1. Headlines are set plain, in `--text`; never gold text on a light background.
- UI and body: **Hanken Grotesk** 400/500/600. Tabular numerals in POS and inventory.
- Sentence case. No all-caps labels or eyebrows.

## 3. Where gold goes
- **Primary buttons:** `--goldg` fill, `--on-gold` text, a white light sweep on hover (`rgba(255,255,255,.8)` streak).
- **Hero cards and the atelier band:** rotating gold ring border (`@property --a` plus a masked conic gradient).
- **Gem and jewelry metal:** the gem symbol uses the same five stops as `--goldg` (rotating via SMIL), so the hero, the logo and the buttons read as one metal. Strokes use the gold stroke gradient.
- **Hero sparkles:** a large four-point star with two smaller ones (concave SVG path, `--goldg` fill, staggered twinkle of 3.6s with scale and slight rotation, soft `--halo` glow). It replaces the hero gem; the gem stays in the logo and in the product pieces. Never use the emoji itself.
- **Text and icons in gold:** only `--primary` (deep gold in light, bright gold in dark). Light gold `#E2AE3A` on ivory is about 2:1 and must not carry text.
- **Success state:** dark ink pill with a gold check, so it reads as a different state from the gold button.
- Gold is roughly 10% of a screen. Large areas stay ivory or ebony.

## 4. Light, not relief
Depth comes from tonal fields, 1px lines, translucency and glow in `--halo`. Arch-shaped product stages with a radial field between `--surface` and `--tint`. No gray drop shadows.

## 5. Shape
Arch stage `200px 200px 20px 20px`; product cards 30px; hero and login cards 28–36px; inputs 16px; buttons and chips pill. Asymmetric product grid with one featured piece.

## 6. Motion (no third-party libraries)
CSS, `@property`, Canvas 2D, SVG/SMIL, Web Animations, IntersectionObserver, ResizeObserver, View Transitions.
- One orchestrated page-load sequence per page; no scroll reveals on every section.
- Hero canvas ("flashlight on broken glass"): triangulated mesh of glass shards in five gold-family hues (champagne 42°, gold 36°, amber 28°, copper 18°, rose gold 8°), each with its own saturation, dim by default. A tight beam (radius about 34% of the shorter side, smoothstep falloff) follows the cursor closely (lerp .2); it lights each shard **from its own color** (same hue, higher saturation and lightness; in light mode lit shards deepen instead of washing out to white), lights their edges in that hue, and adds only a faint neutral warm glow so colors never blend into one gold. Each shard has its own normal, so shards facing away from the beam **glint** (specular, `cos^6`) as the cursor moves. With no pointer the beam wanders slowly at 40% intensity; on hover it rises to 100%. Pause off-screen, DPR cap 2; under `prefers-reduced-motion` there is no loop, the beam moves only with the pointer.
- Input responses 150–450ms: press scale .97, tilt up to 5–7° with specular light, add-to-bag check and counter pop, segmented control slide, floating labels, shake on error, check drawn with `stroke-dashoffset`.
- POS: confirmation only (150ms or less). Inventory: row highlight 600ms on update, counters tick.
- Honor `prefers-reduced-motion`.

## 7. Registers
| | Store | POS | Inventory |
|---|---|---|---|
| Density | Comfortable, large photography | Targets 48px+, large totals | Compact rows 36–40px |
| Gold | Full: buttons, rings, gem | One gold action per screen (Cobrar) | Only on selection and key totals |
| Motion | Canvas and light | Confirmation only | State change only |

## 8. Accessibility
- WCAG AA. `--on-gold` text on the gold gradient is at least 8:1. Espresso text on ivory is above 14:1.
- Gold text only as `--primary`. Status never by color alone.
- `:focus-visible` outline 2px `--primary`, offset 3px. Targets 42px+ in store, 48px+ in POS.
- Canvas and decorative SVG are `aria-hidden`; product SVGs carry `role="img"` and a label.

## 9. Explicit decisions (these override generic design defaults)
- Gold is the deliberate brand color in this variant, used only as shining gradients.
- The hero canvas, the rotating gold ring and the gem shimmer are signature elements; add no more ambient motion.
- Brand name "Éclat" and product names are placeholders.
