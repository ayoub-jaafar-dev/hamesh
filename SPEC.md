# Hamesh (هامش) — v1 spec

A free, open-source, browser-only tool for e-commerce sellers (Moroccan COD sellers first)
to check their **margins layer by layer**, compare them **quarter over quarter**, and see
whether their **cash flow** is positive and growing with revenue.

Based on one idea: the P&L (البيلون) is not the cash flow (الكاش فلو), and a single month
lies because of stock. Look at 3 / 6 / 12 months, peel the margin layer by layer, and every
quarter check which layer shrank.

## Constraints
- Static site: `index.html` + `src/*.js` (ES modules) + `src/styles.css`. No build step, no
  framework, no backend, no third-party requests (no CDN; the one font is served from `src/fonts/`). Opens via any
  static server; deployable to GitHub Pages.
- Data lives in `localStorage` only. Say so in the UI ("your numbers never leave this device").
- Languages: Darija in Arabic script (default, key `ar`), Standard Arabic (`arb`), French (`fr`) and
  English (`en`), menu in the header, choice persisted. Strings in `src/i18n.js` and `src/lang/`, same keys
  and placeholders in all four (tested). Numbers always in Western digits: `12,500.5` and `21.9%`, except
  in French, where a comma is the decimal mark: `12 500,5` and `21,9 %`, currency symbol after the amount.
- Currency selectable: MAD (default), USD, EUR, SAR, AED, QAR, KWD, BHD, OMR. Display only, no conversion.
  The one list is `CURRENCIES` in `src/format.js`. Amounts keep 3 decimals in KWD, BHD and OMR, else 2.
- Typed and pasted numbers: a currency may stand before or after the number, never inside it. 1 to 3 digits
  (not starting with 0), a dot and exactly 3 digits (`12.000`) keep their reading, 12, and the app asks under
  the box if 12,000 was meant. With 3-decimal currencies the dot is normal, and only `12,345` in French asks
  (read 12 345, or 12,345?); order counts follow the dot rule in every currency. The question blocks nothing
  and stays until its button is pressed, or the number or the currency changes. Files are read without asking.
- Works on mobile (≥360px) and desktop. Keyboard accessible, visible focus, WCAG AA contrast.

## Data model
`state = { version: 1, lang: "ar"|"arb"|"fr"|"en", currency: "MAD"|"USD"|"EUR"|"SAR"|"AED"|"QAR"|"KWD"|"BHD"|"OMR", months: Month[] }`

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

## Screens (one page, three views)
Header: name, view tabs (a bottom bar on phones), currency, language, dark mode (light by default
whatever the browser prefers; the choice is stored in `hamesh:theme`).

1. **First visit** (no month has revenue): 5 questions about one month (sales, product cost, ads,
   shipping and returns, everything else → `expenses`) with the live answer next to them; the
   example month shows until sales are typed. "See a full example" opens the sample shop as a demo
   that is never saved and never touches the user's months. "Open a file" imports.
2. **Result**: "out of every 100 you sell, you keep X" for the last 3 / 6 / 12 months (a period is
   offered only when it adds months with data), the strip that cuts the 100 into what stays and what
   each cost takes, the amounts, sales / net profit / cash. Below it the **diagnosis**: findings for
   the latest quarter vs previous (if the latest is partial: the last two complete quarters, with a
   note; if there are not two, monthly averages, with a note), one line each, opening to the sentence,
   the "investigate here" hint and a link to the number. Tax hint: "talk to an accountant", never
   tax-avoidance advice. With fewer than 2 quarters: a button to add the previous month.
3. **Details**: quarter comparison table (delta in pts vs previous quarter; partial quarters tagged
   "partial: n/3 months", growth on monthly averages), the margin waterfall for a chosen quarter, and
   cash flow vs P&L.
4. **My numbers**: month by month (month picker, one form with help under every field, that month's
   live result) or the full table. Autosave. Add the next or the previous month, change or delete a
   month (with undo). "See a full example" and "Start from zero" (confirm, then undo) at the top. "Copies and
   files": JSON copy, Excel file, open a file (JSON, Excel, CSV).
5. Footer: privacy note, disclaimer (not accounting advice), open-source note.

## Quality bar
- `node --test` passes (tests in `tests/`).
- No console errors. No layout overflow at 360px. RTL and LTR both correct.
- Print view (`@media print`) gives a clean one-report page.
