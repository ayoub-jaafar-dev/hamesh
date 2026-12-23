# Hamesh (هامش)

A free, open-source tool for e-commerce sellers (Moroccan cash-on-delivery sellers first) to
check their **margin layer by layer**, compare it **quarter over quarter**, and see whether
their **cash flow** grows with their revenue.

It is a static web page. There is no server, no account and no tracking: your numbers are
stored only in your browser (`localStorage`) and never leave your device.

## The idea

- **The P&L is not the cash flow.** The P&L says what you earned on paper. Cash flow says
  what actually reached your pocket. Money can still be at the delivery company, or locked in
  stock you bought. A healthy shop grows both together.
- **One month lies.** Stock purchases, payout delays and returns make a single month
  misleading. Hamesh shows the last **3, 6 and 12 months** side by side.
- **Peel the margin layer by layer.** Revenue → after product cost (gross margin) → after
  ads → after shipping & returns → after tools → operating profit → net profit. The
  waterfall shows what each cost takes out of every 100 you sell.
- **Every 3 months, sit down and check.** The quarter table shows which layer shrank, in
  percentage points, and the diagnosis turns it into plain sentences with a concrete
  "investigate here" hint (CPA and creatives for ads, return rate for shipping, supplier
  price for product cost, stock and delivery-company payouts for negative cash flow…).

The interface is in Darija (Arabic script, right-to-left) and English. Currency can be MAD,
USD or EUR (display only, no conversion).

## Run it

You need Python 3 (for a tiny static server) and, for the tests, Node.js 18 or newer.

```sh
npm start        # python3 -m http.server 8080
```

Then open <http://localhost:8080>. Any static server works; ES modules need `http://`, not
`file://`.

Click **Load example data** to see 12 months of a realistic COD shop, or start typing your
own numbers in **My numbers**.

## Run the tests

```sh
npm test         # node --test tests/*.test.js
```

## CSV format

Export and import use the same format. The first line is the header; one row per month:

```csv
month,revenue,productCost,ads,shipping,tools,expenses,tax,cashIn,cashOut,orders,confirmed,delivered
2026-01,62000,20300,13000,5600,2400,6000,900,57800,50800,445,312,226
2026-02,66500,21600,13900,5900,2400,6000,950,61600,54100,478,335,243
```

- `month` is required, as `YYYY-MM`. Every other column is optional and can be in any
  order; unknown columns are ignored.
- An empty cell means "not entered" (different from `0`).
- `;` works as a separator too (Excel in French locales). Numbers may use spaces or `,` as
  thousands separators, `.` or `,` as the decimal mark, and may carry `MAD`, `DH`, `$` or `€`.
  Negative numbers are rejected.

| column | what to put |
|---|---|
| revenue | Sales of orders actually **delivered** that month |
| productCost | Cost of the products sold (purchase + import and customs) |
| ads | Ad spend (Meta, TikTok, Google, influencers) |
| shipping | Delivery fees + COD fees + cost of returned orders |
| tools | Tools and subscriptions (Shopify/YouCan, apps, confirmation service…) |
| expenses | Other business expenses (salaries, rent, freelancers…) |
| tax | Taxes paid |
| cashIn | Money that really arrived (delivery-company payouts, cash, card) |
| cashOut | All money that really left (stock purchases, ads, salaries… everything) |
| orders, confirmed, delivered | Optional COD funnel counts |

JSON export (`hamesh-YYYY-MM-DD.json`) is a full backup, including currency and language.

## Privacy

- No network requests: no CDN, no fonts, no analytics.
- Data is kept in your browser's `localStorage` under the key `hamesh:v1`. Clearing your
  browser data deletes it, so export a JSON backup from time to time.

Hamesh helps you read your numbers. It is not accounting or tax advice. For important
decisions, ask an accountant.

## Project layout

```
index.html          the page
src/styles.css      design tokens and components (see DESIGN.md)
src/app.js          state, rendering, events
src/ui/             report sections, data grid, toasts and dialogs
src/i18n.js         every UI string, Darija and English
src/calc.js         calculation engine (pure functions)
src/format.js       number, money and percentage formatting
src/storage.js      localStorage, JSON and CSV import/export
src/sample.js       example data
tests/              node:test unit tests
SPEC.md, DESIGN.md  product and design specs
```

Pushing to `main` runs the tests and deploys the site to GitHub Pages
(`.github/workflows/pages.yml`).

## بالدارجة

**هامش** أداة مجانية ومفتوحة المصدر للناس اللي كيبيعو أونلاين (خصوصا COD فالمغرب). كتعاونك
تشوف المارج ديالك طبقة بطبقة، تقارن كل 3 شهور شمن طبقة تنقصات، وتعرف واش الكاش فلو كيكبر مع
المبيعات.

- البيلون ماشي هو الكاش فلو: الربح فالورق ماشي هو الفلوس اللي دخلات لجيبك.
- شهر واحد كيكذب بسبب الستوك، داكشي علاش كنشوفو 3، 6 و12 شهر.
- الأرقام ديالك ما كيخرجوش من الجهاز ديالك، كيتسجلو غير فالبراوزر.

باش تخدمها: `npm start` ومن بعد حل <http://localhost:8080>. ضغط على «جرب بأرقام مثال» باش
تشوف مثال ديال 12 شهر.

هامش ماشي استشارة محاسبة ولا ضرائب. للقرارات المهمة، سول محاسب.

## License

[MIT](LICENSE)
