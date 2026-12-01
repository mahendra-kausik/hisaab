---
name: Hisaab
description: A hand-kept money cassette in graphite and gold, for tracking spending and who owes what.
colors:
  gold: "#e3b341"
  gold-ink: "#14161a"
  gold-deep: "#b8892a"
  gold-text-light: "#7a5a0b"
  graphite: "#14161a"
  graphite-rail-dark: "#0e1013"
  rail-hover: "#22262c"
  rail-border: "#2a2e35"
  rail-text: "#e6eaf0"
  rail-muted: "#9aa1ad"
  chrome-page: "#eceef1"
  chrome-surface: "#ffffff"
  chrome-subtle: "#f3f4f6"
  chrome-border: "#d5d9e0"
  ink-light: "#14161a"
  ink-muted-light: "#5a616c"
  graphite-page: "#14161a"
  graphite-surface: "#1f2227"
  graphite-subtle: "#262a31"
  graphite-border: "#2f343c"
  silver-print: "#e6eaf0"
  silver-muted: "#8e96a3"
  money-in-light: "#1f7a4d"
  money-in-dark: "#5fd08a"
  money-out-light: "#b3261e"
  money-out-dark: "#ff6b5b"
  warning-light: "#9a5b00"
  warning-dark: "#f0a93b"
typography:
  display:
    fontFamily: "Caveat Brush, Segoe Print, cursive"
    fontSize: "3rem"
    fontWeight: 400
    lineHeight: 1.25
  headline:
    fontFamily: "Caveat Brush, Segoe Print, cursive"
    fontSize: "1.5rem"
    fontWeight: 400
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
  ledger:
    fontFamily: "Courier Prime, ui-monospace, monospace"
    fontSize: "1.875rem"
    fontWeight: 700
    letterSpacing: "0.1em"
rounded:
  sm: "4.8px"
  md: "6.4px"
  lg: "8px"
  xl: "11.2px"
  full: "9999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "20px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.gold-ink}"
    rounded: "{rounded.lg}"
    height: "44px"
  button-outline:
    backgroundColor: "{colors.chrome-page}"
    textColor: "{colors.ink-light}"
    rounded: "{rounded.lg}"
    height: "44px"
  nav-item-rail:
    textColor: "{colors.rail-muted}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "0 12px"
  nav-item-rail-active:
    backgroundColor: "{colors.rail-hover}"
    textColor: "{colors.gold}"
  card-side:
    backgroundColor: "{colors.chrome-surface}"
    rounded: "{rounded.lg}"
    padding: "20px"
  badge-state:
    rounded: "{rounded.md}"
    padding: "2px 6px"
    typography: "{typography.label}"
---

# Design System: Hisaab

## Overview

**Creative North Star: "The Hand-Kept Cassette"**

Hisaab is a money cassette kept by hand. The period is a tape that plays out: money out is Side A, money in is Side B. The system is Chrome and Gold: a graphite spine (rail and phone bars) topped by a two-tone gold stripe, a silver-white page with graphite ink in light mode, and silver print on graphite in dark mode. Gold is a fill (primary buttons, active nav, the stripe) and, in dark mode only, also text.

The feel is plain, steady and legible, for family and friends tracking spending and dues in India. Density is moderate. Content sits in a single column up to 1100px, with ruled-line lists and tape-reel SVG as the recurring marks. Headings are hand-lettered; everything that carries a number is a plain tabular face.

The system rejects the stat-card dashboard of identical tiles and the big-number-over-small-label hero. It is recognisable with all content removed by the stripe, the reels and the ruled Side lists.

**Key Characteristics:**
- Graphite rail and phone bars in both modes; gold stripe (8px, two tones) on rail, phone bar and auth screens.
- Two display-only flourishes: Caveat Brush headings and tape reels drawn as SVG.
- Ruled-line list rows (1px lines every 44px) under a 2px ink header rule.
- Money in green, money out red; state is always icon plus word plus colour.
- Flat surfaces, tonal layering, borders instead of shadows.
- Tabular figures on the whole body.

## Colors

A cool silver-graphite neutral ground with one warm gold accent, and green and red reserved for money direction and state. Every colour is a token in `globals.css` defined once with `light-dark()`; components use tokens, never hex. Frontmatter lists light and dark values as separate named entries.

### Primary
- **Cassette Gold** (#e3b341): the fill for primary buttons, the active-nav and tab label on the rail, the selection tint, accent-color and the stripe's first band. Identical in both modes. Text on it is Graphite Ink (#14161a).
- **Stripe Brass** (#b8892a): the stripe's second band, chart series 1 in light mode, and the focus ring in light mode.
- **Deep Gold Text** (#7a5a0b): gold used as text or links in light mode (token `--accent-text`; Tailwind `text-brand`). In dark mode that token is Cassette Gold.

### Neutral
- **Chrome Page** (#eceef1 light, #14161a dark): the page ground.
- **Surface** (#ffffff light, #1f2227 dark): cards, popovers, the Side lists.
- **Subtle** (#f3f4f6 light, #262a31 dark): muted fills, neutral badges, skeletons, tape window.
- **Hairline** (#d5d9e0 light, #2f343c dark): borders, input outline, ruled-list lines.
- **Ink** (#14161a light, #e6eaf0 dark) and **Muted Ink** (#5a616c light, #8e96a3 dark): primary and secondary text.
- **Rail Graphite** (#14161a light, #0e1013 dark): the spine, with Rail Hover (#22262c), Rail Border (#2a2e35), Rail Text (#e6eaf0) and Rail Muted (#9aa1ad), the same in both modes.

### Semantic
- **Money In** (#1f7a4d light, #5fd08a dark) and **Money Out** (#b3261e light, #ff6b5b dark): amounts and the Side A / Side B arrows. The same hues serve success and error states.
- **Warning** (#9a5b00 light, #f0a93b dark): due today.
- **Chart series** (eight tokens, `--chart-1` to `--chart-8`): gold, slate blue, coral, green, lilac, teal, amber, plum, each with a light and dark value, used only in reports.

### Named Rules
**The Gold Is A Fill Rule.** Gold fills buttons, active nav and the stripe. As text on a light surface use the deeper gold token (`text-brand`); never set Cassette Gold as text on white.

**The Never Colour Alone Rule.** Overdue, due today, settled and the money direction each carry a Lucide icon and a word next to the colour.

**The Tokens Only Rule.** Components do not contain hex values; they use semantic tokens (`bg-surface`, `text-money-out`, `text-brand-on-rail`).

## Typography

**Display Font:** Caveat Brush (with Segoe Print, cursive), headings only, never numbers
**Body Font:** Archivo (with ui-sans-serif, system-ui)
**Ledger Font:** Courier Prime (with ui-monospace), used for the tape counter

**Character:** A hand-lettered marker on a label set against a neutral grotesque. The hand is for naming things; the grotesque carries every figure and every sentence.

### Hierarchy
- **Display** (Caveat Brush 400, 2.25rem rising to 3rem at md, 1.25): the Home greeting.
- **Headline** (Caveat Brush 400, 1.875rem for page titles h1, 1.5rem for section and Side titles, leading-tight on h1): page and section titles; the Logo wordmark at 1.5rem.
- **Title** (Archivo 700, 1.125rem): Side totals.
- **Body** (Archivo 500 on controls, regular elsewhere, 0.875rem): the working text size.
- **Label** (Archivo 500, 0.75rem): badges, tab labels, key hints.
- **Ledger** (Courier Prime 700, 1.5rem rising to 1.875rem, tracking-wider to widest): the tape counter only.

### Named Rules
**The Hand For Names Rule.** Caveat Brush is for headings. It never sets an amount, a date, a button or a table.

**The Tabular Figures Rule.** The body sets `font-variant-numeric: tabular-nums`, so every list, total and table aligns.

## Layout

Desktop first at 1280px: a fixed 232px graphite rail (stripe, logo, nav, gold Add button) and a main column capped at 1100px with 32px side padding and 32px vertical padding. On phones the rail becomes a Sheet and a 64px bottom tab bar (five columns) appears below 768px; the centre Add is a raised round gold button; content gets 16px side padding and 96px bottom padding for the bar. Section cards pad 20px; gaps step on a 4px scale (8, 12, 16, 20, 24). Interactive targets are at least 44px (`min-h-11`, `h-11`). Home reads top-down: greeting, tape label and Side A / Side B, dues, then glance cards and "Go to" links.

## Elevation & Depth

Flat by default, tonal layering instead of shadow: page, surface, subtle and rail are distinguished by value and a 1px hairline. Shadows are small and appear only on floating things: popovers (`shadow-md` with a 10% ink ring), sheets (`shadow-lg`), the raised Add on the phone bar (`shadow-md` plus a 4px ring in the rail colour), and the selected segment of a toggle (`shadow-sm`).

### Named Rules
**The Flat Cards Rule.** Cards are a hairline border on a surface fill, with no shadow at rest.

## Shapes

Gently rounded, never pill-shaped except for round actions and the tape. Base radius is 8px: controls and cards 8px, nav items and badges about 6px, chips smaller. Cassette forms are the exception: the tape window is a full capsule (rx 44 on 92) and the logo mark a 6px-rounded window with two reels. Section headers take a 2px ink rule beneath; list rows are separated by 1px lines at 44px intervals rather than boxed.

## Components

### Buttons
- **Shape:** 8px radius, 1px transparent border; heights 44px in practice (`h-11`), the default 32px is overridden on every working surface.
- **Primary:** Cassette Gold fill, Graphite Ink text, 80% opacity on hover.
- **Outline / Secondary / Ghost:** page-coloured with hairline border; subtle fill on hover. **Destructive** is a 10% error tint with error text. **Link** uses `text-brand`.
- **Focus / Active:** 3px ring in `--ring` at 50%, border shift to ring colour; 1px downward press.

### Navigation
- **Rail item:** 44px high, 6px radius, 14px medium text in Rail Muted; hover Rail Hover with Rail Text; active Rail Hover, semibold, Cassette Gold. Count badge is a solid error fill with its foreground token.
- **Phone tabs:** five columns on the rail ground, 12px labels, Muted Rail inactive and gold active; raised round gold Add in the centre.

### Cards / Containers
Side card: surface fill, 1px hairline border, 8px radius, 20px padding, a 2px ink rule under a Caveat Brush title and the period total in bold money colour, then a ruled-line list. Side A, Side B and Dues on Home are J-cards: a 36px graphite spine (the rail ground, in both modes) down the left edge carries the title as vertical Caveat Brush in Cassette Gold, like the spine of a cassette insert; the card body keeps the hairline border and flat surface. The spine is decoration, so each section keeps its own heading for screen readers. The Reports top is one panel with Net leading in large type and Income and Expense beside it, not three equal tiles; Net is compared in rupees because a percentage against a negative net misleads.

### State Badge
Inline chip, 6px radius, 6px by 2px padding, 12px medium text, a 14px Lucide icon and a word. Overdue: error tint on error text. Due today: warning tint. Settled: success tint. Upcoming, open and partial: subtle fill on ink. Cancelled: subtle fill on muted ink.

### Tape Counter (signature)
Two reels in a capsule window. The tape moves from the left reel to the right as the period plays; radii run 14 to 38 on a 300 by 92 viewBox. The reel hubs have a dashed gold ring. The radius change eases over 700ms (`cubic-bezier(0.16, 1, 0.3, 1)`) and is disabled for reduced motion. An aria-label states the percentage passed.

### Gold Stripe and Logo
The stripe is a 8px band, half Cassette Gold, half Stripe Brass, topping the rail, phone bar and auth screens. The logo is the cassette-window mark with two gold reels beside the Caveat Brush wordmark.

## Do's and Don'ts

### Do:
- **Do** use the tokens in `globals.css` through Tailwind names (`bg-surface`, `text-money-out`, `text-brand`).
- **Do** pair every state colour with a Lucide icon and a word.
- **Do** keep targets at 44px and focus visible with the `--ring` token.
- **Do** keep the spine graphite in both modes and put the stripe on it.
- **Do** end Side lists, tables and totals in tabular figures.

### Don't:
- **Don't** set Caveat Brush on numbers, dates or controls.
- **Don't** use Cassette Gold as text on a light surface.
- **Don't** build a row of identical stat cards, or a big number over a small label as a hero.
- **Don't** add shadows to resting cards.
- **Don't** add a colour named "base" to the Tailwind theme; it turns `text-base` into a colour.
