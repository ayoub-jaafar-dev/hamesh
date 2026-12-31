# Hamesh (هامش) — design spec

## 0. Version 2 (current)

This section replaces §1–§4 and the matching strings in §6 wherever they differ. The rest (number
rendering, RTL rules, accessibility checklist, sentences and hints) still applies. Exact values live
in `src/styles.css`; strings in `src/i18n.js`.

**Why.** The first reviewer said v1 "looks like Excel": an empty table on the first screen, a long
scroll of equal boxes, a system font that was tiring to read, and a dark mode nobody had chosen.

**The idea.** One sentence answers the only question a seller has: *out of every 100 you sell, how
much do you keep?* The strip is that 100, cut into pieces. Everything else is one step behind it.

- **Colour has one job.** Green is money you keep. Costs are grey, the biggest cost is amber, a loss
  is red. Buttons and selected controls are ink, never green.
- **Type.** Readex Pro (Arabic and Latin drawn together, made for easy reading), weights 400/500/600,
  served from `src/fonts/`.
- **Light by default**, whatever the browser prefers. Dark is a button, with its own colours.
- **Dark-mode extensions** rewrite a light page's colours one by one. We ask Dark Reader to stay off
  (`darkreader-lock`); if the page colour still comes out changed, the page uses its own dark theme.
  That theme has no pale fills with dark text, which is what extensions rewrite. In dark, the main
  button is green, because a pale button would be rewritten.
- **Three views**, not one long page: Result, Details, My numbers. Tabs sit at the bottom on phones.
- **Ask, don't present a table.** First visit: 5 questions. After that, one month per form, with the
  help text visible under each field. The full table is still there for people who want it.
- **Findings are one line each**; open one for the detail. The most urgent starts open.
- **The example is a demo**, never mixed with or saved over the user's numbers.
- **One animated moment**: the strip starts all green, then each cost takes its piece (once, and not
  with `prefers-reduced-motion`).
- **On a loss** the costs run past 100; a red bar sits under the part that does.

---

# Version 1 (background)

Implementation target: plain HTML + `src/styles.css` + vanilla JS. No external fonts, no CDNs.
Read alongside `SPEC.md`. Everything here is buildable as written; values are exact.

---

## 1. Design direction

The user is a Moroccan COD seller running a shop from a phone between confirmation calls
and delivery-company payouts. They are not an accountant; they speak Darija, read French
finance words in Arabic script, and they distrust dashboards that look like a sales pitch.
The product is named after the margin of a page, so the design takes its look from the
school notebook (الكناش) a seller keeps sums in: cool blue-grey paper, ink-blue numbers,
and one thin pale-red margin rule running down the inline-start edge of the report. That
rule is the only decoration. Everything else is quiet: flat surfaces, plain tables, no
gradients, no icon confetti. The bold moment is the **margin waterfall**: revenue at the
top, and each cost peeled off as a hatched ghost so the seller sees what each layer takes.

Principles:
- Numbers first. Labels are smaller and muted, figures are large, tabular and ink-coloured.
- Colour carries meaning only (good / bad / warning / info). Neutral data is ink blue.
- Boxes only where a box means "one thing": overview tiles, findings, toasts. Sections are
  separated by space and a rule, not wrapped in cards.
- Plain sentences beat charts. Every chart has a one-line reading in words next to it.

---

## 2. Design tokens

All colours checked with the WCAG 2.1 formula (ratios given). Text pairs ≥ 4.5:1; large
text / graphics ≥ 3:1.

```css
:root {
  color-scheme: light dark;

  /* Paper & ink */
  --bg:            #F1F3F6;  /* page, cool paper */
  --surface:       #FFFFFF;  /* grid, tiles, popovers */
  --surface-2:     #E8EAF7;  /* selected/hover rows, header band of tables */
  --text:          #1B2136;  /* 15.94 on surface, 14.34 on bg, 13.32 on surface-2 */
  --muted:         #565D72;  /* 6.55 on surface, 5.90 on bg */
  --border:        #D5D9E2;  /* dividers (non-text) */
  --border-strong: #8A90A3;  /* input borders, hatching: 3.18 on surface (UI ≥3) */
  --margin-rule:   #E3A6A6;  /* notebook margin line — decorative only */

  /* Accent = carbon-copy ink (bon de livraison blue) */
  --accent:        #2E3A9E;  /* 9.48 on surface; white on accent 9.48 */
  --accent-hover:  #232D80;
  --accent-soft:   #E8EAF7;  /* accent on accent-soft 7.92 */
  --focus:         #2E3A9E;

  /* Semantic: text colour + tint background */
  --positive:      #1C7348;  --positive-bg: #E6F3EC;  /* 5.84 / 5.12 */
  --negative:      #B02A20;  --negative-bg: #FBE9E7;  /* 6.57 / 5.60 */
  --warning:       #7F5300;  --warning-bg:  #FDF1D8;  /* 6.69 / 5.97 */
  --info:          #2A5A86;  --info-bg:     #E7EFF7;  /* 7.23 / 6.23 */

  /* Waterfall layers (bars; labels sit outside bars in --text) — all ≥3:1 on surface */
  --wf-revenue:        #1F2A80;
  --wf-gross:          #2E3A9E;
  --wf-afterAds:       #3D4AB0;
  --wf-afterShipping:  #4C58B8;  /* white on it 6.18 if a label must go inside */
  --wf-afterTools:     #5D69C2;
  --wf-operating:      #6B76C9;  /* 4.15 on surface */
  --wf-net-pos:        var(--positive);
  --wf-net-neg:        var(--negative);
  --wf-cost-hatch:     var(--border-strong); /* removed portion, 45° stripes */

  /* Type */
  --font: "Segoe UI", "Noto Sans Arabic", "Noto Sans", Tahoma, "Geeza Pro",
          system-ui, -apple-system, Roboto, sans-serif;
  --fs-xs: 0.8125rem;  /* 13px  captions, pill text */
  --fs-sm: 0.875rem;   /* 14px  labels, table headers, help */
  --fs-md: 1rem;       /* 16px  body, inputs (never smaller: iOS zoom) */
  --fs-lg: 1.1875rem;  /* 19px  section titles mobile, finding sentence */
  --fs-xl: 1.4375rem;  /* 23px  section titles desktop */
  --fs-2xl: 1.75rem;   /* 28px  overview figures */
  --fs-3xl: 2.125rem;  /* 34px  app name desktop */
  --lh-tight: 1.25;    /* figures */
  --lh-body: 1.6;      /* Latin */
  --lh-ar: 1.75;       /* applied on :root[lang="ar"] for body text */
  --fw-regular: 400; --fw-medium: 600; --fw-bold: 700;

  /* Spacing (4px base) */
  --sp-1: 4px; --sp-2: 8px; --sp-3: 12px; --sp-4: 16px; --sp-5: 24px;
  --sp-6: 32px; --sp-7: 48px; --sp-8: 64px;

  /* Radii — deliberately not one value for everything */
  --r-input: 4px;   /* inputs, grid cells, buttons */
  --r-tile: 10px;   /* overview tiles, finding cards, toasts, dialogs */
  --r-pill: 999px;  /* delta pills, nav chips, lang toggle */

  /* Shadows — only on things that float */
  --sh-float: 0 1px 2px rgba(27,33,54,.08), 0 8px 24px rgba(27,33,54,.12); /* toast, popover, dialog */
  --sh-sticky: 0 1px 0 var(--border), 0 4px 12px rgba(27,33,54,.06);      /* header when scrolled */

  --header-h: 56px;
  --nav-h: 44px;
  --content-max: 1120px;
  --margin-gutter: 40px; /* space between margin rule and content, desktop */
}

@media (prefers-color-scheme: dark) {
  :root {
    --bg: #141826; --surface: #1C2133; --surface-2: #262C44;
    --text: #E6E9F2;   /* 13.16 on surface */
    --muted: #9DA4B8;  /* 6.42 on surface */
    --border: #30374F; --border-strong: #6B7390;
    --margin-rule: #6E3B44;
    --accent: #8F9BFF; --accent-hover: #A9B2FF; --accent-soft: #262C44; --focus: #A9B2FF;
    --positive: #5FCB93; --positive-bg: #17352A;
    --negative: #FF8A80; --negative-bg: #3D1F22;
    --warning:  #E7B75A; --warning-bg:  #3A2E14;
    --info:     #7FB3E6; --info-bg:     #1B2C40;
    --wf-revenue: #C3C9FF; --wf-gross: #A9B2FF; --wf-afterAds: #939DF5;
    --wf-afterShipping: #7E89E8; --wf-afterTools: #6C77D6; --wf-operating: #5B66C2;
    --sh-float: 0 8px 24px rgba(0,0,0,.45);
  }
}
```

Number rendering (global): `.num { font-variant-numeric: tabular-nums lining-nums;
unicode-bidi: isolate; direction: ltr; }`. Every money/pct/pts value is wrapped in
`<bdi class="num">` so "-1,250 DH" never reorders inside Arabic text.
Money format: MAD → `12,500 DH`, USD → `$12,500`, EUR → `12,500 €` (same in both languages).
Pct: `23.4%`. Pts delta: `+2.3 pts` (en) / `+2.3 نقطة` (ar). Negative uses U+2212 "−".

---

## 3. Layout & hierarchy

### Section order (DOM order = visual order, both breakpoints)
1. Header (sticky) + section nav (sticky)
2. Overview tiles (3 / 6 / 12 months)
3. Diagnosis (findings for latest quarter vs previous) — the plain-language answer, high up
4. Margin waterfall
5. Quarter comparison table
6. Cash flow vs P&L
7. Your numbers (data grid + import/export + example/clear)
8. Footer

Empty state (no month has revenue): sections 2–6 are hidden; the empty-state block sits
directly under the header, followed by the data grid (already with one empty month column).
Section nav hides result links until data exists.

### Desktop ≥1024px
```
┌──────────────────────────────────────────────────────────────┐
│ هامش  Your margin, layer by layer      [ع | EN] [MAD ▾]      │ header 56px sticky
├──────────────────────────────────────────────────────────────┤
│ Overview · Diagnosis · Waterfall · Quarters · Cash · Numbers │ nav 44px sticky
├─┬────────────────────────────────────────────────────────────┤
│ │  [3 months tile] [6 months tile] [12 months tile]           │
│▌│  Diagnosis: Q3 vs Q2                                        │
│▌│  [critical card ...........] [warning card ..........]      │
│▌│  Waterfall [Q3 2026 ▾]       | reading in words (320px)     │
│▌│  ███████████████ revenue                                    │
│▌│  ███████████░░░░ gross                                      │
│ │  ...                                                        │
└─┴────────────────────────────────────────────────────────────┘
  ▌ = 2px --margin-rule, at inline-start, --margin-gutter from content
```
- Content column: `max-width: var(--content-max)`, centred, padding-inline 32px.
- The margin rule: `main::before` absolutely positioned, `inset-inline-start: 24px`,
  full height, `inline-size: 2px`, `background: var(--margin-rule)`. Content starts
  `--margin-gutter` after it. Section titles sit on the content edge; nothing crosses the rule.
- Overview: 3 equal tiles in a row, gap 16px. Diagnosis: 2-column grid of finding cards.
- Waterfall: chart (fluid) + reading panel (320px) side by side.
- Sections separated by `margin-block-start: var(--sp-8)` and a 1px `--border` top rule.
- Above the fold at 1366×768: header, nav, overview tiles, diagnosis title and first row of
  findings.

### Mobile 360px
- Padding-inline 16px. Margin rule moves to `inset-inline-start: 6px`, 2px; content padding
  starts 16px after it.
- Header 56px: name only (promise line hidden < 600px, shown under the name ≥600px),
  lang toggle and currency select stay visible, each ≥44px tall.
- Nav: horizontally scrollable chip row, `overflow-x: auto; scroll-snap-type: x proximity`,
  no visible scrollbar, 8px fade mask at the inline-end edge. Active chip = `--accent-soft`
  background + `--accent` text + 2px underline.
- Overview tiles: horizontal scroll-snap carousel, each tile `inline-size: 82%`, so the next
  tile peeks (tells the user to swipe). Waterfall reading panel goes under the chart.
- Diagnosis cards: single column.
- Above the fold at 360×740: header, nav, first overview tile, start of diagnosis.

### Sticky behaviour
- Header `position: sticky; top: 0; z-index: 20`. Gains `--sh-sticky` once
  `scrollY > 8` (toggle a `.is-scrolled` class via IntersectionObserver on a sentinel).
- Nav sticky at `top: var(--header-h)`, z-index 19, background `--bg`.
- Sections get `scroll-margin-top: calc(var(--header-h) + var(--nav-h) + 16px)`.
- Active nav chip updated with IntersectionObserver (rootMargin `-40% 0px -55% 0px`).
- In print, nothing is sticky.

---

## 4. Components

### 4.1 Header
- Inline-start: wordmark "هامش" (ar) / "Hamesh" (en) at `--fs-xl` mobile, `--fs-3xl`
  desktop, `--fw-bold`, `--text`. Next to it (desktop) the promise in `--fs-sm --muted`.
- Inline-end: language toggle then currency select, gap 8px.
- **Language toggle**: segmented control, 2 buttons "دارجة" / "EN", container `--r-pill`,
  1px `--border-strong`, height 44px, each segment min-width 56px. Selected segment:
  `--accent` bg, white text. Implement as `<div role="group" aria-label>` with two
  `<button aria-pressed>`. Switching sets `<html lang dir>`, re-renders, keeps scroll position.
  Each button carries its own `lang` attribute ("دارجة" is `lang="ar"`).
- **Currency select**: native `<select>` (MAD/USD/EUR), height 44px, `--r-input`,
  1px `--border-strong`, padding-inline 12px 32px, custom chevron via background SVG data URI
  positioned at `inline-end` (use `background-position: right 10px center` in LTR,
  `left 10px center` in `[dir=rtl]`). Visible `<label>` is visually hidden.

### 4.2 Section title
`<h2>` `--fs-lg` mobile / `--fs-xl` desktop, `--fw-bold`. Under it optional one-line
subtitle `--fs-sm --muted`, max 70ch. No eyebrow labels, no caps.

### 4.3 Data grid ("Your numbers")
Structure: a real `<table>` inside `<div class="grid-scroll" tabindex="0" role="region"
aria-labelledby="numbers-title">` with `overflow-x: auto; overscroll-behavior-x: contain`.
- Columns: first column = field label (sticky), then one column per month (chronological in
  reading direction: oldest at inline-start), then a trailing "+ Add month" column.
- Widths: label column 168px mobile / 248px desktop; month columns 112px mobile / 128px desktop.
- **Sticky first column**: `th[scope=row], thead th:first-child { position: sticky;
  inset-inline-start: 0; z-index: 2; background: var(--surface); }` plus a 1px
  `--border` on the inline-end edge and, when scrolled, a 6px shadow at inline-end
  (`.grid-scroll.is-scrolled` → `box-shadow` on the column via `::after` gradient
  rgba(27,33,54,.08)→transparent, flipped for RTL).
- **Month header cell**: month label button (e.g. "May 2026" / "ماي 2026") opens rename;
  under it a 32px icon button "delete month" (trash glyph + visually-hidden text) — visible
  always on touch, on hover/focus-within on desktop (`@media (hover:hover)`). Touch target
  extended to 44×44 with padding.
- **Rename month**: clicking the label swaps it for `<input type="month">` (44px); Enter or
  blur saves, Esc cancels. If the month already exists: inline error under the input
  (`--negative`, `--fs-xs`) and keep editing.
- **Delete month**: confirm dialog (4.11) naming the month. After delete, toast with
  "Undo" for 6s.
- **Add month**: trailing column holds a full-height dashed (`1px dashed --border-strong`)
  button "+ Add month", 112px wide. Adds next month after latest (or current month first).
  After adding, focus moves to the new month's revenue input and scrolls it into view.
- **Group rows**: three groups as `<tbody>` each with a header row: "P&L" (open by default),
  "Cash" (open), "COD funnel (optional)" (closed by default unless it has data). Header row
  is a `<button aria-expanded aria-controls>` filling the sticky cell, 44px tall, `--surface-2`
  background, chevron that rotates 90° (respects `prefers-reduced-motion`). Collapsed group
  shows a muted summary "3 fields" next to the title.
- **Field label cell**: field name `--fs-sm --fw-medium`, and a 28px circular help button
  "?" (`--muted` border; hit area padded to 44×44) right after the label.
- **Cells**: `<input type="text" inputmode="decimal" autocomplete="off">`, height 44px,
  full cell width. Rule: **number inputs are always `direction: ltr; text-align: right`**
  in both languages, so digits line up by units like a ledger. Border: 1px transparent, bottom 1px `--border`; hover →
  `--border-strong`; focus → 2px `--focus` outline offset -2px, background `--surface`.
- **Empty cell (null)**: shows placeholder "—" in `--border-strong` (not "0"). Empty is
  different from 0: typed "0" shows "0".
- **Formatting**: while focused show the raw number; on blur show grouped `12,500` (no
  currency symbol in cells; the currency is stated once in the section subtitle).
  Accept digits, spaces and commas as thousands separators and one "." decimal
  ("12 500", "12,500", "12500.5"); strip spaces/commas on parse. Entering a cell selects its
  number, so typing replaces it. Letters, "/", "-" and a second dot never get in while typing (a
  short message says why); pasted text is kept and flagged instead. Arabic digits become 0-9.
- **Invalid input** (pasted negative or letters, bad grouping, over 999,999,999, a decimal in an order
  count): cell gets 2px `--negative` border,
  `aria-invalid="true"`, `--negative-bg` background; in the forms the message appears
  right under the box; in the full table, in a single `aria-live="polite"` line that sticks to the
  bottom of the screen: "Revenue, May 2026: Enter a number 0 or more, like 1200 or 12.5." Value is not saved until valid; the
  previous saved value stays in state.
- **Autosave**: on input (debounced 300ms). A quiet status under the grid in `--fs-xs --muted`:
  "Saved on this device" with the time; no toast per keystroke.
- **Keyboard**: Tab moves row-wise (natural DOM order). Additionally Enter moves down one row
  in the same month, Shift+Enter up. Arrow keys are left to the input (caret movement).
- **Mobile**: grid scrolls horizontally with the sticky label column; a one-time hint below
  the table "Swipe sideways to see all months" shown when columns overflow.
- Below the grid, a toolbar row (wraps on mobile): primary "Load example data" (only when
  empty; otherwise secondary), secondary "Import", "Export ▾" (menu: JSON, CSV), and
  destructive-ghost "Clear all" at inline-end.

### 4.4 Field help (tooltip / toggletip)
- Pattern: **toggletip**, not hover-only. The "?" `<button aria-expanded aria-controls>`
  toggles a popover `<div role="note">` placed below the label, max-width 280px,
  `--surface`, `--r-tile`, `--sh-float`, padding 12px 14px, `--fs-sm`, `--lh-body`.
- Opens on click/tap/Enter/Space; also on hover after 300ms on hover-capable devices.
  Closes on Esc (focus returns to "?"), outside click, or opening another one.
- The help text is also referenced by the inputs of that row via `aria-describedby` (a
  visually-hidden copy), so screen-reader users hear it on focus.
- On mobile the popover is clamped inside the viewport (max-inline-size: calc(100vw - 32px)).

### 4.5 Overview tiles (3 / 6 / 12 months)
Each tile: `--surface`, `--r-tile`, 1px `--border`, padding 20px, no shadow.
```
Last 3 months                    3/3 months
128,400 DH                       ← --fs-2xl bold, revenue
Net margin   14.2%               ← label --fs-sm muted, value --fs-lg bold
Cash flow    +9,350 DH           ← value coloured: --positive / --negative, with sign
```
- Coverage "x/3" in `--fs-xs`: muted when full; `--warning` with text "only 2 of 3 months
  have data" when incomplete.
- Net margin value is `--negative` when < 0. Cash flow shows "+"/"−" sign AND colour (colour
  never alone). Null pct (revenue 0) → "—".
- 6 and 12 month tiles show "not enough data yet" in muted text when monthCount is 0.

### 4.6 Margin waterfall (the signature element)
- Control: quarter `<select>` (default latest quarter) at the inline-end of the title row.
- Rendered as HTML (divs), not canvas: a list `<ol>` of 7 rows: revenue, gross, afterAds,
  afterShipping, afterTools, operating, net. Each row is a 3-part grid:
  `grid-template-columns: 9.5rem 1fr 7.5rem` (mobile: label row on top, bar full width below,
  values at inline-end of label row).
- **Bar track**: 28px high (mobile 22px), full width = revenue. Bars start at inline-start.
  - Remaining amount: solid bar in its `--wf-*` colour, `inline-size: pct%`, radius
    `0 3px 3px 0` (logical: `border-start-end-radius`/`border-end-end-radius` 3px).
  - Removed portion (the cost just taken by this layer): placed right after the solid bar,
    `repeating-linear-gradient(45deg, var(--wf-cost-hatch) 0 2px, transparent 2px 6px)`,
    1px dashed `--border-strong` outline. It has a tiny caption under the bar in
    `--fs-xs --muted`: "− ads 18,200 DH (14.2%)".
  - Remaining track to 100%: `--surface-2`.
- **Labels**: label column = layer name (`--fs-sm --fw-medium`). Value column = amount
  (`--fs-md bold`, `.num`) and below it pct of revenue (`--fs-xs --muted`).
- **Net** row: bar in `--wf-net-pos` if ≥ 0, label "Net profit"; 4px gap above it and a
  1px `--text` rule (the "sum line" of a ledger).
- **Negative layers** (amount < 0): bars keep one direction. The solid bar has 0 width;
  the track gets a `--negative-bg` fill to the width of |pct| (capped at 100%) with a 2px
  `--negative` inline-start border. Value text is `--negative`: line 1 "−4,300 DH", line 2
  "خسارة / loss −3.4%". A loss is shown by colour, sign and word. A net row < 0 uses
  `--wf-net-neg` and keeps the `layer.net` label plus the `wf.loss` word.
- Revenue 0 → chart replaced by muted line "Add revenue for this quarter to see the waterfall."
- Reading panel (aside, `--fs-md`, max 40ch): two sentences generated from data:
  "Out of every 100 DH you sell, {net} stay with you. The biggest cut is {line} ({pct})."
- Motion: on first render and on quarter change, bars grow from 0 to width over 400ms
  `cubic-bezier(.2,.7,.2,1)`, staggered 40ms per row. This is the page's only
  self-initiated animation. Disabled under `prefers-reduced-motion: reduce`.
- Accessibility: each row `<li>` has `aria-label` = "Gross margin: 54,100 DH, 42.1% of
  revenue". Bars are `aria-hidden`. A visually-hidden table of the same data follows.

### 4.7 Quarter comparison table
- `<table>` in a horizontal scroll region (same sticky first column rule as the grid).
  Columns: one per quarter, chronological in reading direction; latest quarter column has
  `--surface-2` header background and bold header text.
- Row groups: "Margins (% of revenue)": gross, afterAds, afterShipping, afterTools,
  operating, net. "Costs (% of revenue)": productCost, ads, shipping, tools, expenses, tax.
  Plus a top row "Revenue" (amount + growth %).
- Each cell: value `23.4%` on line 1 (`--fs-md`), delta pill on line 2 vs previous quarter.
  First quarter column has no pills.
- **Delta pill**: `--r-pill`, padding 2px 8px, `--fs-xs --fw-medium`, glyph + value:
  `▲ +2.3 pts` / `▼ −1.1 pts`. Glyph shows direction of the number (up/down); colour shows
  whether it's good:
  - Margin rows: up = good (`--positive` on `--positive-bg`), down = bad (`--negative` on
    `--negative-bg`).
  - Cost rows: up = bad (negative colours), down = good (positive colours).
  - |delta| < 0.05 (shows 0.0): neutral pill `--muted` on `--surface-2`, glyph "=".
  - Delta ≥ threshold (2 pts) in the bad direction: pill gets a 1px solid border in
    `--negative` (stronger emphasis, matches a diagnosis finding).
  - Pill has `aria-label`: "up 2.3 points, worse" / "down 1.1 points, better".
- Revenue growth pill uses % not pts: `▲ +12.0%`, up = good.
- Legend line under table (`--fs-xs --muted`): "Green = better for you, red = worse. For
  costs, going up is worse."

### 4.8 Cash flow vs P&L
- For each quarter (latest first on mobile as stacked blocks; table on desktop):
  | | Net profit (P&L) | Cash flow net | Revenue growth | Cash flow growth | Collection rate |
- Side-by-side mini bars for the latest quarter: two horizontal bars sharing one scale
  (max of |profit|, |cash|): "Profit on paper" in `--accent`, "Cash that moved" in
  `--positive` or `--negative`. Each with value label.
- Collection rate shown as `78.4%` with a 6px meter (`--accent` fill on `--surface-2`) and
  the 80% mark as a 1px `--text` tick with caption "80%". Below 80% → value in `--warning`
  plus the word "low".
- Explanation box (`--info-bg`, `--info` 4px inline-start border, `--r-tile`, padding 16px):
  the plain-language P&L vs cash explanation string (`cash.explain`).

### 4.9 Diagnosis findings
- Title "What changed: {curr} vs {prev}". If only one quarter: info line
  "Add at least 2 quarters (6 months) to compare."
- Card: `--r-tile`, padding 16px 18px, background = level tint, 4px inline-start border in
  level colour, no shadow. Contents:
  1. Level badge row: glyph + word, `--fs-xs --fw-bold` in level colour —
     critical "●" + "Urgent", warning "▲" + "Watch", info "i" + "Note".
  2. Sentence, `--fs-lg`, `--text`, numbers in `.num` bold.
  3. "Investigate here:" `--fs-sm --fw-bold` then hint text `--fs-sm --text`.
  4. Link-button "See in waterfall" / "See in table" (scrolls + briefly outlines the
     related row with 2px `--accent` for 1.5s).
- Levels: critical → `--negative`/`--negative-bg`; warning → `--warning`/`--warning-bg`;
  info → `--info`/`--info-bg`.
- Sorted critical first; desktop 2 columns, critical cards span both columns.
- Healthy (no findings): one card `--positive-bg`, "✓" + `diag.healthy` string.
- Container `aria-live="polite"` is NOT used (too chatty); findings re-render silently.

### 4.10 Empty state
Shown when no month has revenue. Panel on `--surface`, `--r-tile`, padding 32px (20px mobile),
max-width 720px. Title + one-line intro, then an ordered list of 3 steps (this really is a
sequence, so numbers are allowed): number in a 32px circle (`--accent-soft` bg, `--accent`
text), step title bold, one-line description. Then actions: primary "Load example data",
secondary "Start with my numbers" (focuses the first revenue cell). Note under actions in
`--fs-xs --muted`: privacy note.

### 4.11 Buttons, dialogs, toasts
- Buttons: height 44px, padding-inline 16px, `--r-input`, `--fs-sm --fw-medium`.
  Primary: `--accent` bg, white text, hover `--accent-hover`. Secondary: `--surface` bg,
  1px `--border-strong`, `--text`. Destructive ghost: transparent, `--negative` text,
  hover `--negative-bg`. Disabled: 50% opacity + `cursor: not-allowed` + `aria-disabled`.
  No arrows appended to button text.
- **Confirm dialog** (Clear all, delete month, import overwrite): native `<dialog>` with
  `showModal()`, max-width 420px, `--r-tile`, `--sh-float`, padding 24px, backdrop
  rgba(27,33,54,.45). Title, body, buttons at inline-end: "Cancel" (secondary, receives
  initial focus) then destructive solid (`--negative` bg, white text: 6.57:1). Esc cancels.
  Clear all body suggests exporting first and includes an inline "Export JSON first" link.
- **Toasts**: fixed, bottom 16px, centred on mobile (inline 16px), inline-end 24px on
  desktop. `--text` background, `--surface` text (15.9:1), `--r-tile`, `--sh-float`,
  padding 12px 16px, optional action button (text `#B9C0EC` on `--text`: 8.97:1).
  Auto-dismiss 5s (6s with Undo), pause on hover/focus. Container `role="status"
  aria-live="polite"`. Max 1 visible; new replaces old.

### 4.12 Import / Export
- Import: button opens hidden `<input type="file" accept=".json,.xlsx,.csv">`. If data exists,
  confirm dialog "Replace your current numbers?" Results via toast: success with
  "{n} months imported", or error toast (stays until dismissed) with the reason.
- Export menu: `<button aria-haspopup="menu" aria-expanded>` + `role="menu"` with 2
  `menuitem`s "JSON (backup)" / "CSV (Excel, Google Sheets)". Arrow keys move, Esc closes.
  File names: `hamesh-YYYY-MM-DD.json|csv`.

### 4.13 Footer
`--fs-sm --muted`, padding-block 32px, top rule `--border`. Three short lines: privacy
note, disclaimer, open-source note with link to the repository. Version "v1" at inline-end.

---

## 5. RTL / LTR rules
- `<html lang="ar-MA" dir="rtl">` default (Darija); `ar` + rtl for Standard Arabic, `fr` and `en` + ltr. Set both on change.
- Use logical properties only: `margin-inline-*`, `padding-inline-*`, `inset-inline-*`,
  `border-inline-start`, `text-align: start|end`, `border-start-start-radius` etc.
  Never `left/right` except the two documented exceptions (select chevron position,
  number input alignment).
- **Flips with direction**: layout order, sticky label column side, month/quarter column
  order (oldest at inline-start), waterfall bars grow from inline-start, margin rule side,
  finding card accent border, nav scroll direction, "next/back" chevrons, scroll shadows.
- **Does not flip**: digits and number strings (always LTR, Western digits, wrapped in
  `<bdi class="num">`), the minus sign position, %, currency placement per format rule,
  ▲/▼ delta glyphs (vertical meaning), the ✓ glyph, the "?" glyph, the 45° hatch.
- Group collapse chevron: points inline-end when closed, down when open; in RTL use
  `transform: scaleX(-1)` on the closed state.
- Mixed Darija/French words: write them in Arabic script (see microcopy); Latin acronyms
  like CPA, ROAS, COD stay Latin and are wrapped in `<bdi>`.
- Body line-height `--lh-ar` (1.75) when `lang="ar"`; Arabic text never gets
  `letter-spacing`.

---

## 6. Microcopy (paste into `src/i18n.js`)
Placeholders: `{line}` cost name (from `field.*`), `{from}` `{to}` formatted pct,
`{delta}` formatted pts, `{value}` formatted money/pct, `{prev}` `{curr}` quarter labels,
`{n}` count, `{month}` month label. Quarter label: en "Q2 2026", ar "الربع 2 - 2026".
Months ar: يناير، فبراير، مارس، أبريل، ماي، يونيو، يوليوز، غشت، شتنبر، أكتوبر، نونبر، دجنبر.

### App, header, nav
| key | ar | en |
|---|---|---|
| app.name | هامش | Hamesh |
| app.promise | شوف المارج ديالك طبقة بطبقة، وواش الكاش فلو كيكبر مع المبيعات. | See your margin layer by layer, and whether your cash grows with your sales. |
| header.lang | اللغة | Language |
| header.currency | العملة | Currency |
| nav.label | الأقسام | Sections |
| nav.overview | الملخص | Overview |
| nav.diagnosis | التشخيص | Diagnosis |
| nav.waterfall | المارج | Waterfall |
| nav.quarters | الأرباع | Quarters |
| nav.cash | الكاش فلو | Cash flow |
| nav.numbers | الأرقام ديالي | My numbers |

### Fields (name / help)
| key | ar | en |
|---|---|---|
| group.pl | البيلون (الأرباح والمصاريف) | P&L (profit & costs) |
| group.cash | الكاش (الفلوس اللي تحركات بصح) | Cash (money that really moved) |
| group.cod | الكوموندات COD (اختياري) | COD funnel (optional) |
| group.count | {n} خانات | {n} fields |
| field.revenue | شيفر دافير | Revenue |
| help.revenue | المبيعات ديال الكوموندات اللي توصلات بصح فهاد الشهر. ما تحسبش الكوموندات اللي رجعو ولا اللي باقا فالطريق. | Sales from orders actually delivered this month. Don't count returned or still-in-transit orders. |
| field.productCost | ثمن البرودوي | Product cost |
| help.productCost | شحال كلفوك البرودويات اللي تباعو فهاد الشهر (ثمن الشرا + الجلب والديوانة). ماشي كاع السلعة اللي شريتي. | What the products you sold this month cost you (purchase + import and customs). Not all the stock you bought. |
| field.ads | الأدز | Ad spend |
| help.ads | كاع اللي خلصتي على الإشهار: فيسبوك/إنستا، تيك توك، غوغل، أنفلوانسرز. | Everything spent on ads: Meta, TikTok, Google, influencers. |
| field.shipping | الليفريزون والروتور | Shipping & returns |
| help.shipping | مصاريف الليفريزون + فري ديال COD + شحال خسرتي فالكوموندات اللي رجعو. | Delivery fees + COD fees + what returned orders cost you. |
| field.tools | الأدوات والأبونمونات | Tools & subscriptions |
| help.tools | شوبيفاي/يوكان، الأبليكاسيونات، الدومين، الكونفيرماسيون، أي أبونمون شهري. | Shopify/YouCan, apps, domain, confirmation service, any monthly subscription. |
| field.expenses | مصاريف أخرى | Other expenses |
| help.expenses | الخلصة، الكرا، الفريلانسرز، التصاور، والمصاريف الأخرى ديال البيزنس. | Salaries, rent, freelancers, photos, other business costs. |
| field.tax | الضرائب | Taxes |
| help.tax | الضرائب اللي خلصتي فهاد الشهر. إلا ما عرفتيش شنو تحط، سول محاسب. | Taxes you paid this month. If unsure what to enter, ask an accountant. |
| field.cashIn | الفلوس اللي دخلات | Cash in |
| help.cashIn | الفلوس اللي وصلاتك بصح: تحويلات شركة الليفريزون، الكاش فاليد، الكارط. | Money that really reached you: delivery-company payouts, cash in hand, card payments. |
| field.cashOut | الفلوس اللي خرجات | Cash out |
| help.cashOut | كاع الفلوس اللي خرجو: شرا السلعة، الأدز، الخلصة، الليفريزون… كلشي. | All money that left: stock purchases, ads, salaries, shipping… everything. |
| field.orders | الكوموندات | Orders placed |
| help.orders | كاع الكوموندات اللي جاوك فهاد الشهر، قبل الكونفيرماسيون. | All orders received this month, before confirmation. |
| field.confirmed | الكوموندات المكونفيرميين | Orders confirmed |
| help.confirmed | الكوموندات اللي الكليان كونفيرماهم فالتيليفون. | Orders the customer confirmed by phone. |
| field.delivered | الكوموندات اللي توصلات | Orders delivered |
| help.delivered | الكوموندات اللي الكليان خداهم وخلص. | Orders the customer received and paid for. |

### Waterfall layers
| key | ar | en |
|---|---|---|
| layer.revenue | شيفر دافير | Revenue |
| layer.gross | المارج الخام (مور البرودوي) | Gross margin (after product cost) |
| layer.afterAds | مور الأدز | After ads |
| layer.afterShipping | مور الليفريزون | After shipping |
| layer.afterTools | مور الأدوات | After tools |
| layer.operating | ربح النشاط | Operating profit |
| layer.net | الربح الصافي | Net profit |
| wf.removed | − {line} {value} | − {line} {value} |
| wf.loss | خسارة | loss |
| wf.ofRevenue | من الشيفر دافير | of revenue |
| wf.reading | على كل 100 درهم كتبيع، كيبقاو ليك {net}. أكبر حاجة كتاكل المارج هي {line} ({pct}). | Out of every 100 you sell, {net} stay with you. The biggest cut is {line} ({pct}). |
| wf.readingLoss | على كل 100 درهم كتبيع، كتخسر {net}. أكبر حاجة كتاكل المارج هي {line} ({pct}). | Out of every 100 you sell, you lose {net}. The biggest cut is {line} ({pct}). |
| wf.noRevenue | زيد الشيفر دافير ديال هاد الربع باش تبان ليك الواترفول. | Add revenue for this quarter to see the waterfall. |

(In `wf.reading` en, "100" is followed by the currency word: render "100 DH"/"$100"/"100 €" via format; ar keeps "100 درهم" only for MAD, else "100 $"/"100 €".)

### Section titles & labels
| key | ar | en |
|---|---|---|
| overview.title | الملخص | Overview |
| overview.last3 | آخر 3 شهور | Last 3 months |
| overview.last6 | آخر 6 شهور | Last 6 months |
| overview.last12 | آخر 12 شهر | Last 12 months |
| overview.revenue | شيفر دافير | Revenue |
| overview.netMargin | الربح الصافي | Net margin |
| overview.cash | الكاش فلو | Cash flow |
| overview.coverage | {n}/{total} شهور فيهم أرقام | {n}/{total} months with data |
| overview.partial | غير {n} من {total} شهور فيهم أرقام | Only {n} of {total} months have data |
| overview.noData | مازال ما كاينش أرقام كافيين | Not enough data yet |
| diag.title | شنو تبدل: {curr} مقارنة مع {prev} | What changed: {curr} vs {prev} |
| diag.needTwo | زيد على الأقل جوج أرباع (6 شهور) باش نقارنو. | Add at least 2 quarters (6 months) to compare. |
| diag.critical | عاجل | Urgent |
| diag.warning | رد البال | Watch |
| diag.info | معلومة | Note |
| diag.investigate | فين تقلب: | Investigate here: |
| diag.seeWaterfall | شوف فالواترفول | See in waterfall |
| diag.seeTable | شوف فالجدول | See in table |
| wf.title | المارج طبقة بطبقة | Margin, layer by layer |
| wf.subtitle | منين كيمشي كل درهم من الشيفر دافير. | Where each unit of revenue goes. |
| wf.period | الربع | Quarter |
| q.title | مقارنة الأرباع | Quarter comparison |
| q.subtitle | كل 3 شهور، گلس وشوف شمن طبقة اللي تنقصات. | Every 3 months, sit down and check which layer shrank. |
| q.margins | المارجات (% من الشيفر دافير) | Margins (% of revenue) |
| q.costs | المصاريف (% من الشيفر دافير) | Costs (% of revenue) |
| q.pts | نقطة | pts |
| q.legend | الأخضر = مزيان ليك، الحمر = خايب. فالمصاريف، إلا طلعو راه خايب. | Green = better for you, red = worse. For costs, going up is worse. |
| q.aria.better | {dir} {delta} نقطة، أحسن | {dir} {delta} points, better |
| q.aria.worse | {dir} {delta} نقطة، كفس | {dir} {delta} points, worse |
| q.up / q.down | طلع / نزل | up / down |
| cash.title | الكاش فلو مقابل البيلون | Cash flow vs P&L |
| cash.profit | الربح فالورق | Profit on paper |
| cash.net | الكاش اللي تحرك | Cash that moved |
| cash.revGrowth | نمو الشيفر دافير | Revenue growth |
| cash.cashGrowth | نمو الكاش فلو | Cash flow growth |
| cash.collection | نسبة التحصيل | Collection rate |
| cash.low | ناقصة | low |
| cash.explain | البيلون كيقول ليك شحال ربحتي فالحساب. الكاش فلو كيقول ليك شحال دخل لجيبك بصح. يقدرو يختالفو: الفلوس تقدر تكون باقا عند شركة الليفريزون، ولا محبوسة فالستوك اللي شريتي. بيزنس مزيان خاص الربح والكاش يكبرو بجوج. | The P&L tells you what you earned on paper. Cash flow tells you what actually reached your pocket. They can differ: money can still be at the delivery company, or locked in stock you bought. A healthy business grows both together. |
| numbers.title | الأرقام ديالي | My numbers |
| numbers.subtitle | دخل الأرقام ديال كل شهر بـ {currency}. كيتسجلو بوحدهم. | Enter each month's numbers in {currency}. They save automatically. |
| numbers.addMonth | + زيد شهر | + Add month |
| numbers.deleteMonth | مسح {month} | Delete {month} |
| numbers.renameMonth | بدل الشهر | Change month |
| numbers.swipe | سحب للجنب باش تشوف كاع الشهور | Swipe sideways to see all months |
| numbers.saved | تسجل فهاد الجهاز · {time} | Saved on this device at {time} |
| numbers.invalid | {field}، {month}: {problem} | {field}, {month}: {problem} |
| numbers.duplicate | هاد الشهر ديجا كاين. | This month already exists. |

### Buttons, empty state, dialogs, toasts
| key | ar | en |
|---|---|---|
| btn.example | جرب بأرقام مثال | Load example data |
| btn.start | بدا بالأرقام ديالي | Start with my numbers |
| btn.import | استورد | Import |
| btn.export | صدر | Export |
| btn.exportJson | JSON (نسخة احتياطية) | JSON (backup) |
| btn.exportExcel | حل فـ Excel | Open in Excel |
| btn.clear | بدا من الصفر | Start from zero |
| btn.cancel | لا، رجع | Cancel |
| btn.undo | رجعها | Undo |
| btn.delete | مسح | Delete |
| btn.replace | بدل الأرقام | Replace numbers |
| empty.title | عرف واش البيزنس ديالك رابح بصح | Find out if your shop really makes money |
| empty.intro | شهر واحد كيكذب بسبب الستوك. شوف 3، 6 و12 شهر. | One month lies because of stock. Look at 3, 6 and 12 months. |
| empty.step1.t | دخل الأرقام ديال كل شهر | Enter each month's numbers |
| empty.step1.d | الشيفر دافير والمصاريف من البيلون، والفلوس اللي دخلات وخرجات. | Revenue and costs from your P&L, plus the money that came in and went out. |
| empty.step2.t | شوف المارج طبقة بطبقة | See your margin layer by layer |
| empty.step2.d | منين كيمشي كل درهم: البرودوي، الأدز، الليفريزون… | Where each unit goes: product, ads, shipping… |
| empty.step3.t | قارن كل 3 شهور | Compare every 3 months |
| empty.step3.d | شوف شمن طبقة تنقصات وفين خاصك تقلب. | See which layer shrank and where to look. |
| confirm.clear.t | تمسح كاع الأرقام؟ | Clear all your numbers? |
| confirm.clear.b | غادي يتمسحو كاع الشهور من هاد الجهاز. ما يمكنش ترجعهم إلا إلا صدرتي نسخة. | All months will be deleted from this device. You can't get them back unless you exported a copy. |
| confirm.clear.export | صدر JSON قبل | Export JSON first |
| confirm.clear.ok | مسح كلشي | Clear all |
| confirm.delete.t | تمسح {month}؟ | Delete {month}? |
| confirm.delete.b | غادي تمسح كاع الأرقام ديال هاد الشهر. | All numbers for this month will be deleted. |
| confirm.import.t | تبدل الأرقام اللي عندك؟ | Replace your current numbers? |
| confirm.import.b | الملف غادي ياخد بلاصة الأرقام اللي كاينين دابا. | The file will replace the numbers you have now. |
| toast.cleared | تمسحو كاع الأرقام. | All numbers cleared. |
| toast.deleted | تمسح {month}. | {month} deleted. |
| toast.example | تزادو 12 شهر ديال المثال. | 12 example months loaded. |
| toast.imported | تزادو {n} شهور. | {n} months imported. |
| toast.exported | تصدر الملف. | File exported. |
| toast.importError | ما قدرناش نقراو الملف: {reason} | Couldn't read the file: {reason} |
| err.format | ماشي ملف JSON ولا Excel ولا CSV ديال هامش. | Not a Hamesh JSON, Excel or CSV file. |
| err.version | نسخة ديال الملف ما معروفاش. | Unknown file version. |
| err.noMonths | ما لقينا حتى شهر فالملف. | No months found in the file. |

### Diagnosis sentences
| key | ar | en |
|---|---|---|
| diag.costUp | {line} طلع من {from} حتى {to} من الشيفر دافير ({delta}). | {line} rose from {from} to {to} of revenue ({delta}). |
| diag.marginDown | الربح الصافي نزل من {from} حتى {to} ({delta}). | Net margin fell from {from} to {to} ({delta}). |
| diag.cashNegative | الكاش فلو ديال هاد الربع ناقص: {value}. خرجو فلوس كثر من اللي دخلو. | Cash flow this quarter is negative: {value}. More money went out than came in. |
| diag.cashLagging | الشيفر دافير تبدل بـ {revenueGrowth} ولكن الكاش فلو تبدل غير بـ {cashGrowth}. الفلوس ما تابعاش المبيعات. | Revenue changed {revenueGrowth} but cash flow only {cashGrowth}. Cash isn't keeping up with sales. |
| diag.lowCollection | غير {value} من الشيفر دافير اللي وصلك كاش. | Only {value} of your revenue reached you as cash. |
| diag.deliveryDown | نسبة الكوموندات اللي توصلات نزلات من {from} حتى {to}. | Delivery rate dropped from {from} to {to}. |
| diag.healthy | ما بان حتى مشكل كبير بين هاد الربع واللي قبلو. كمل تراقب كل 3 شهور. | No big problem between this quarter and the last. Keep checking every 3 months. |

### Investigate-here hints
| key | ar | en |
|---|---|---|
| hint.productCost | شوف ثمن الفورنيسور واش طلع، مصاريف الجلب والديوانة، والسلعة اللي تخسرات ولا ضاعت. | Check supplier prices, import and customs (landing cost), and damaged or lost stock. |
| hint.ads | شوف الـ CPA (شحال كتخلص على كل كوموند)، واش الكريياتيف عياو، والـ ROAS ديال كل كومبانيا. | Check CPA (cost per order), tired creatives, and ROAS per campaign. |
| hint.shipping | شوف نسبة الروتور، الثمن ديال كل كوليا، وواش شركة الليفريزون بدلات التعريفة. | Check the return rate, price per parcel, and whether the delivery company changed rates. |
| hint.tools | راجع الأبونمونات: شي أبليكاسيون ما بقيتيش خدام بيها؟ شي حاجة كتخلصها جوج مرات؟ | Review subscriptions: apps you no longer use? Anything paid twice? |
| hint.expenses | شوف الخلصة، الكرا والفريلانسرز: واش المصاريف كبرو قبل ما تكبر المبيعات؟ | Check salaries, rent and freelancers: did costs grow before sales did? |
| hint.tax | هضر مع محاسب باش تفهم علاش تبدلات الضرائب وتكون مقاد مع القانون. | Talk to an accountant to understand why taxes changed and stay compliant. |
| hint.marginDown | شوف الواترفول: شمن طبقة كبرات كثر، وبدا منها. | Look at the waterfall: find the layer that grew most and start there. |
| hint.cashNegative | شوف شرا السلعة (شريتي ستوك كبير؟) والفلوس اللي باقا عند شركة الليفريزون ما خلصاتكش. | Check stock purchases (did you buy a lot of stock?) and money still held by the delivery company. |
| hint.cashLagging | الفلوس تقدر تكون محبوسة فالستوك ولا عند شركة الليفريزون. قارن الكاش اللي دخل مع الكوموندات اللي توصلات. | Cash may be stuck in stock or at the delivery company. Compare cash in with delivered orders. |
| hint.lowCollection | طلب من شركة الليفريزون الكشف ديال الحساب وقارنو مع الكوموندات اللي توصلات. | Ask the delivery company for your statement and match it to delivered orders. |
| hint.deliveryDown | شوف الكونفيرماسيون (واش الكليان جديين؟)، المدن اللي فيها بزاف ديال الروتور، والوقت ديال الليفريزون. | Check confirmation quality, cities with many returns, and delivery times. |

### Footer & notes
| key | ar | en |
|---|---|---|
| privacy | الأرقام ديالك ما كيخرجوش من هاد الجهاز. كيتسجلو غير فالبراوزر ديالك. | Your numbers never leave this device. They are stored only in your browser. |
| disclaimer | هامش أداة باش تفهم الأرقام ديالك، ماشي استشارة محاسبة ولا ضرائب. للقرارات المهمة، سول محاسب. | Hamesh helps you read your numbers. It is not accounting or tax advice. For important decisions, ask an accountant. |
| opensource | مجاني ومفتوح المصدر. | Free and open source. |
| opensource.link | الكود فـ GitHub | Code on GitHub |

---

### Partial quarters & cash-flow change (added in v1.1)
| key | Darija | English |
|---|---|---|
| q.partial | ناقص: {n} من {total} شهور | partial: {n}/{total} months |
| q.avgNote | الربع الناقص كيتقارن بالمعدل ديال الشهر، ماشي بالمجموع. | A partial quarter is compared by its monthly average, not its total. |
| diag.partialSkip | {quarter} باقي ما كملش ({n} من {total} شهور فيهم أرقام)، داكشي علاش كنقارنو آخر جوج أرباع كاملين. | {quarter} is not complete yet ({n} of {total} months with data), so this compares the last two complete quarters. |
| diag.partialAvg | {quarter} باقي ما كملش ({n} من {total} شهور فيهم أرقام)، داكشي علاش الشيفر دافير والكاش كيتقارنو بالمعدل ديال الشهر. النتيجة تقدر تبدل حتى يكمل الربع. | {quarter} is not complete yet ({n} of {total} months with data), so revenue and cash are compared as monthly averages. Results may change until the quarter is complete. |
| diag.cashLaggingAmount | الشيفر دافير تبدل بـ {revenueGrowth}، والكاش فلو مشى من {from} لـ {to}{unit}. الفلوس ما تابعاش المبيعات. | Revenue changed by {revenueGrowth} while cash flow went from {from} to {to}{unit}. Cash isn't keeping up with sales. |
| unit.perMonth | " فالشهر" | " per month" |
| cash.fromTo | من {from} لـ {to} | from {from} to {to} |
| cash.cashGrowth (renamed) | تبدل الكاش فلو | Cash flow change |
| err.tooLarge | الملف كبير بزاف (على الأكثر {max} شهر). | The file is too large (at most {max} months). |
| err.cellJson | {month}، {column}: «{value}» ماشي رقم 0 ولا كثر. | {month}, {column}: “{value}” is not a number 0 or more. |
| toast.importedOne | دخل شهر واحد من الفيشي (تبدلو الأرقام القدام). | 1 month imported (replaced your previous numbers). |
| diag.noRevenue | الشيفر دافير ديال هاد الربع 0، داكشي علاش ما نقدروش نحسبو المارج. المصاريف ديالو: {costs}. | Revenue this quarter is 0, so margins can't be computed. Costs this quarter: {costs}. |
| q.noRevenueTag | الشيفر دافير ما مدخلش | revenue not entered |
| q.swipe | سحب للجنب باش تشوف الأرباع الأخرى | Swipe sideways to see the other quarters |
| hint.noRevenue | تأكد واش دخلتي الشيفر دافير ديال كل شهر (المبيعات ديال الكوموندات اللي توصلات). إلا كان بصح 0، شوف علاش المصاريف خدامة بلا مبيعات. | Check that each month's revenue (delivered orders) is entered. If it really is 0, find out why costs are running without sales. |

The partial tag is a small `--warning` coloured line under the quarter label (`.partial-tag`).
When the cash-flow change has no meaningful % (sign flip or previous ≤ 0), the cell and the
diagnosis show the two signed amounts ("from +31,000 DH to −54,100 DH") instead.

## 7. Accessibility checklist
- [ ] Landmarks: `header`, `nav aria-label`, `main`, each section `<section aria-labelledby>`, `footer`.
- [ ] Skip link "Skip to my numbers" / "دوز للأرقام ديالي" first in tab order, visible on focus.
- [ ] Focus order = DOM order: header controls → nav → sections top to bottom; grid: month
      header controls, then row by row; "Add month" last in each header row.
- [ ] Visible focus everywhere: `:focus-visible { outline: 2px solid var(--focus);
      outline-offset: 2px; }` (grid inputs use offset −2px). Never remove outlines.
- [ ] Grid: real `<table>` with `<caption>` (visually hidden), `th scope="col"` for months,
      `th scope="row"` for fields; each input has `aria-label="{field}, {month}"` and
      `aria-describedby` → help text + error message if invalid.
- [ ] Scroll regions (`.grid-scroll`, quarter table) are focusable (`tabindex=0`) with a name.
- [ ] Collapsible groups: `button[aria-expanded][aria-controls]`.
- [ ] Toggletips: `button[aria-expanded][aria-controls]`, Esc closes and returns focus.
- [ ] Language and currency: labelled `<select>`; export menu: menu pattern.
- [ ] Dialogs: native `<dialog>` modal, focus trapped, initial focus on Cancel, restore focus.
- [ ] Toasts in `role="status"`; validation errors in an `aria-live="polite"` region.
- [ ] Colour is never alone: signs (+/−), glyphs (▲▼●✓), words ("loss", "low", "worse").
- [ ] Charts have text equivalents (aria-labels + hidden table + reading sentence).
- [ ] Touch targets ≥44×44px (buttons, inputs, chips, "?", delete month); 8px between targets.
- [ ] Text resizes to 200% without loss; layout holds at 320px CSS width without page-level
      horizontal scroll (only inside the grid/table regions).
- [ ] `prefers-reduced-motion`: no bar growth, no chevron rotation transition, no smooth scroll.
- [ ] `lang` on html updated on toggle; mixed-language snippets get their own `lang`.

---

## 8. Print view (`@media print`)
- Page: `@page { size: A4; margin: 14mm; }`. Background white, text black, `--accent` kept
  for bars (`print-color-adjust: exact` on bars, pills, finding borders only).
- Hide: header controls (toggle, currency), nav, toasts, dialogs, help buttons, all buttons
  and the import/export toolbar, empty state, the margin rule decoration, scroll hints.
- Show a print header: app name, promise, "Report generated {date}", currency.
- Order: overview (3 tiles in a row), diagnosis (cards as bordered boxes, 1 column),
  waterfall for selected quarter, quarter table (last 4 quarters only if wider than page —
  add `.print-hide` to older columns), cash vs P&L, then the data grid last.
- Remove sticky/overflow: `position: static; overflow: visible`; grid with >6 months prints
  in landscape blocks of 6 months (engineer may simply set `font-size: 10pt` and let it
  wrap into a second table chunk).
- `break-inside: avoid` on tiles, finding cards, waterfall, table rows; `break-before: page`
  before "My numbers".
- Footer printed: privacy note + disclaimer.
- Links print their text only (no URL expansion), except the repo link.
