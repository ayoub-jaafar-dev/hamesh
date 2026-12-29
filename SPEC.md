# Hamesh (هامش) — v1 spec

A free, open-source, browser-only tool for e-commerce sellers (Moroccan COD sellers first)
to check their **margins layer by layer**, compare them **quarter over quarter**, and see
whether their **cash flow** is positive and growing with revenue.

Based on one idea: the P&L (البيلون) is not the cash flow (الكاش فلو), and a single month
lies because of stock. Look at 3 / 6 / 12 months, peel the margin layer by layer, and every
quarter check which layer shrank.

## Constraints
- Static site: `index.html` + `src/*.js` (ES modules) + `src/styles.css`. No build step, no
  framework, no backend, no external network requests (no CDN fonts/libs). Opens via any
  static server; deployable to GitHub Pages.
- Data lives in `localStorage` only. Say so in the UI ("your numbers never leave this device").
- Languages: Darija in Arabic script (default, `dir="rtl"`) and English (`dir="ltr"`), toggle
  in header, choice persisted. All strings in `src/i18n.js`. Numbers always in Western digits.
- Currency selectable: MAD (default), USD, EUR. Display only, no conversion.
- Works on mobile (≥360px) and desktop. Keyboard accessible, visible focus, WCAG AA contrast.

## Data model
`state = { version: 1, lang: "ar"|"en", currency: "MAD"|"USD"|"EUR", months: Month[] }`

`Month` — keyed by `id: "YYYY-MM"`; every numeric field is a number ≥ 0 or `null` (not entered):
| field | meaning |
|---|---|
| revenue | Sales revenue (شيفر دافير) of **delivered** orders |
| productCost | Cost of the products sold (ثمن البرودوي) |
| ads | Ad spend (Meta, TikTok, Google…) |
| shipping | Delivery fees + COD fees + cost of returned orders |
| tools | Tools & subscriptions (Shopify/YouCan, apps, confirmation…) |
| expenses | Other business expenses (salaries, rent, freelancers…) |
| tax | Taxes paid |
| cashIn | Money that actually arrived in the bank/hand (e.g. payouts from delivery company) |
| cashOut | All money that actually left (stock purchases, ads, salaries… everything) |
| orders | Orders placed (optional, COD funnel) |
| confirmed | Orders confirmed (optional) |
| delivered | Orders delivered (optional) |

`null` counts as 0 in sums, but a month counts as "having data" only if `revenue` is not null.

## Calculations (`src/calc.js`, pure functions, no DOM)
- `sumMonths(months)` → totals object of every numeric field (nulls → 0) + `monthCount`
  (months having data).
- **Waterfall** `waterfall(totals)` → ordered layers, each `{ key, amount, pct }` where
  `pct = amount / revenue * 100`, or `null` when revenue is 0:
  1. `gross` = revenue − productCost
  2. `afterAds` = gross − ads
  3. `afterShipping` = afterAds − shipping
  4. `afterTools` = afterShipping − tools
  5. `operating` = afterTools − expenses
  6. `net` = operating − tax
- **Cost shares** `costShares(totals)` → for each cost line (productCost, ads, shipping, tools,
  expenses, tax) `share = line / revenue * 100` (null if revenue 0).
- **Cash flow** `cashFlow(totals)` → `{ net: cashIn − cashOut, collectionRate: cashIn / revenue * 100 | null }`.
- **COD funnel** `funnel(totals)` → `confirmationRate = confirmed / orders * 100`,
  `deliveryRate = delivered / confirmed * 100` (null when the denominator is 0).
- **Periods**
  - `quarterOf("2026-05")` → `"2026-Q2"`. `groupByQuarter(months)` → quarters sorted ascending,
    each with its months and totals.
  - `trailing(months, n)` → the n calendar months ending at the latest month that has data
    (inclusive), returns totals + `monthCount` (how many of the n had data).
- **Partial quarter**: a quarter with fewer than 3 months having data (`isPartialQuarter(q)`,
  usually the quarter in progress). `perMonth(totals, key)` = `totals[key] / monthCount`
  (divide by 1 when monthCount is 0 or missing).
- **Shown quarters** `reportQuarters(months)`: every quarter with any value entered. One with
  costs or cash but no revenue entered (monthCount 0) stays in the tables, tagged "revenue not
  entered", with "—" for ratios and growth; the diagnosis skips it.
- **Growth** `growth(prev, curr)` → `(curr − prev) / |prev| * 100`, null if prev is 0.
  `periodGrowth(prevTotals, currTotals, key)` = growth of the monthly averages, used for every
  quarter-over-quarter revenue growth so a partial quarter is not shown as a fake drop.
- **Cash-flow change** `cashChange(prevTotals, currTotals)` → `{ pct, from, to, perMonth }`.
  `pct` is the growth % only when the previous cash-flow net is > 0 and the new one is ≥ 0
  (0 when unchanged); on a sign flip or a previous net ≤ 0 it is null and the UI shows
  "from {from} to {to}" instead (a % like −274.5% would mislead). `from`/`to` are quarter totals
  when both periods have the same month count, else monthly averages (`perMonth: true`).
- **Diagnosis** `compare(prevTotals, currTotals, threshold = 2)` → list of findings, sorted
  critical first:
  - For each cost line whose share rose by ≥ threshold percentage points:
    `{ level: "warning", type: "costUp", line, from, to, delta }`.
  - Net margin pct dropped ≥ threshold pts: `{ level: "warning", type: "marginDown", ... }`.
  - Current revenue is 0 (with months having data): `{ level: "warning", type: "noRevenue",
    costs }` (sum of cost lines), so a quarter with costs and no sales is never "healthy".
  - Current cash flow net < 0: `{ level: "critical", type: "cashNegative", value }`.
  - Cash findings need cash data (`hasCashData(totals)`: cashIn or cashOut ≠ 0): cashLagging
    needs it in both periods, lowCollection in the current one. The UI shows "—" for the cash
    cells of a quarter without cash data.
  - Cash not following revenue: `{ level: "warning", type: "cashLagging", revenueGrowth,
    cashGrowth, gap, cashFrom, cashTo, perMonth }`, with `revenueGrowth` from `periodGrowth`
    and the cash values from `cashChange`. When `cashChange.pct` is a number: fires if
    revenueGrowth − pct > 20 pts. When it is null (sign flip / previous ≤ 0): fires if cash got
    worse (`to < from`) while revenue did not fall (revenueGrowth ≥ 0); then `cashGrowth` and
    `gap` are null and the sentence shows "from → to".
  - Collection rate < 80%: `{ level: "info", type: "lowCollection", value }`.
  - Delivery rate dropped ≥ 5 pts: `{ level: "warning", type: "deliveryDown", from, to }`.
  - Nothing found → `[]` (UI shows a "healthy" message).
- All functions must handle: empty input, revenue 0, nulls, negative results.
- Rounding only at display time (`src/format.js`: money with thousands separators + currency,
  pct with 1 decimal, pts delta with sign).

## Screens (single page)
1. **Header**: name + one-line promise, language toggle, currency select.
2. **Data entry**: a spreadsheet-like grid — rows = fields (grouped: P&L / Cash / COD funnel
   optional, collapsible), columns = months. "Add month" (defaults to next month after the
   latest; first month defaults to current month), delete month, edit month label. Inline
   help (tooltip/description) per field explaining what to put. Autosave on input.
   "Load example data" (12 months of realistic Moroccan COD shop data with a visible margin
   drop in the last quarter and one negative cash-flow month) and "Clear all" (confirm).
   Import/Export JSON and CSV.
3. **Overview cards**: Last 3 months / 6 months / 12 months — revenue, net margin %, cash flow
   net (green/red), months with data "x/3".
4. **Margin waterfall** for a selected period (quarter selector, default latest quarter):
   visual bars from revenue down to net, each layer amount + % of revenue.
5. **Quarter comparison** table: rows = layers (and cost shares), columns = quarters, with
   delta in pts vs previous quarter, colored up/down. This is the core "every 3 months, sit
   down and check" view. A partial quarter carries a "partial: n/3 months" tag (also in the
   waterfall quarter selector and the cash-flow table) and revenue growth uses monthly averages.
6. **Cash flow vs P&L**: per quarter, net profit vs cash-flow net, revenue growth vs
   cash-flow growth, collection rate. Plain-language explanation of the difference.
7. **Diagnosis**: findings for latest quarter vs previous (if the latest quarter is partial:
   the last two complete quarters, with a note saying the latest is not complete; if there are
   not two complete quarters, latest vs previous on monthly averages, with a note), each
   rendered as a sentence in the
   current language with a concrete "investigate here" hint per type/line (e.g. ads up →
   check CPA/creatives/ROAS; shipping up → returns rate, delivery partner; productCost up →
   supplier price, landing cost; cashNegative → stock purchases, money stuck at delivery
   company). Tax hint: "talk to an accountant", never tax-avoidance advice.
8. **Empty state**: when no data, explain the 3 steps and offer "Load example data".
9. Footer: open-source note, privacy note, disclaimer (not accounting advice).

## Quality bar
- `node --test` passes (tests in `tests/`).
- No console errors. No layout overflow at 360px. RTL and LTR both correct.
- Print view (`@media print`) gives a clean one-report page.
