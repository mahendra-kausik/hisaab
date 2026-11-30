---
version: 1
slug: "apps-web-app-app-page-tsx"
primary_target: "apps/web/app/(app)/page.tsx"
related_targets: ["apps/web/app/globals.css"]
---

# Home and app shell

Mode: Operate. Audience and constraints come from PRODUCT.md: family and friends, individuals and small business owners in India, desktop and phone about equally, plain words, AA contrast, 44px targets.

Surface scope: the whole signed-in app (tokens, shell, shared components, every page) with Home as the lead surface. No API change.

## Direction contract

THESIS: Hisaab is a hand-kept money cassette: the period is a tape that plays out, money out is Side A and money in is Side B. It refuses the stat-card dashboard of identical tiles and the big-number-over-small-label hero.

OWN-WORLD: Graphite spine and chrome shell, a two-tone gold stripe at the top of the rail, phone bar and auth screens, silver print on graphite in dark, silver-white page with graphite ink in light. Gold is a fill (buttons, active nav, stripe) and in dark also text. Money in is green, money out is coral or madder red, state colours always come with an icon and a word. Archivo for UI, Caveat Brush for display headings only, tabular figures everywhere. Ruled-line list rows, tape reels drawn as SVG. Recognisable with all content removed by the stripe, the reels and the ruled Side lists.

STORY: Opening the app, the user sees at once how far through the period they are and how much went out and came in, then what is overdue, and can reach any other part of the app in one click. They add an entry with the gold Add button or N.

FIRST VIEWPORT: Desktop 1280px: graphite rail (232px) with stripe, logo, nav and the gold Add button. Main: greeting in the display face with workspace and period; left, a tape label (two reels, "6 of 30 days played", spent so far as a sentence, left to spend); right, Side A and Side B ruled lists with their totals; below, the dues strip (top three, icon + word + amount), then balances, budgets, next recurring and plain "Go to" links.

FORM: Cassette J-Card refined, chosen from the bolder hand's J-Card hand (option "J-Card: Ink & Stripe", rebuilt in Chrome and Gold colours; position: user-picked), seed:f075aaaa9d52806f.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Deviations from the picked sketch (decided with the user)
- Dark is Chrome and Gold; light is adapted to match (graphite spine, gold stripe, silver-white page); ballpoint blue and the red/yellow/blue stripe are dropped.
- Desktop rail is 232px with full labels, not 120px.
- State icons are Lucide icons, not unicode glyphs; no one-sided coloured borders on cards.

## Unresolved
- Whether Courier Prime renders the rupee sign; otherwise amounts stay in Archivo tabular.
