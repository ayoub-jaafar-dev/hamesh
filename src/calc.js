// Hamesh — calculation engine. Pure functions, no DOM, no dependencies.
// Contract: SPEC.md, sections "Data model" and "Calculations".
// Nothing here rounds: rounding happens only at display time (src/format.js).

/**
 * @typedef {"pnl"|"cash"|"funnel"} FieldGroup
 * @typedef {{ key: string, group: FieldGroup }} FieldDef
 *
 * @typedef {Object} Month
 * @property {string} id  "YYYY-MM"
 * Every key of FIELDS: number >= 0, or null (not entered).
 *
 * @typedef {Object} Totals
 * Every key of FIELDS as a number (nulls summed as 0), plus
 * @property {number} monthCount  months having data (revenue !== null)
 *
 * @typedef {{ key: string, amount: number, pct: number|null }} Layer
 * @typedef {{ line: string, amount: number, share: number|null }} CostShare
 * @typedef {{ cashIn: number, cashOut: number, net: number, collectionRate: number|null }} CashFlow
 * @typedef {{ orders: number, confirmed: number, delivered: number,
 *             confirmationRate: number|null, deliveryRate: number|null }} Funnel
 * @typedef {{ id: string, year: number, quarter: number, months: Month[], totals: Totals }} Quarter
 * @typedef {{ n: number, from: string|null, to: string|null, months: Month[],
 *             totals: Totals, monthCount: number }} TrailingResult
 *
 * @typedef {Object} Finding
 * @property {"critical"|"warning"|"info"} level
 * @property {"costUp"|"marginDown"|"cashNegative"|"cashLagging"|"lowCollection"|"deliveryDown"} type
 * Extra keys by type:
 *  costUp:        line, from, to, delta   (shares in %, delta in pts)
 *  marginDown:    from, to, delta         (net margin %, delta in pts, negative)
 *  cashNegative:  value                   (current cash-flow net, money)
 *  cashLagging:   revenueGrowth, cashGrowth, gap, cashFrom, cashTo, perMonth
 *                 revenueGrowth: % (per-month averages); cashGrowth: % or null when a % would
 *                 mislead (see cashChange) — then read cashFrom → cashTo (money; per month
 *                 when perMonth is true, else quarter totals); gap: pts or null
 *  lowCollection: value                   (collection rate %)
 *  deliveryDown:  from, to, delta         (delivery rate %, delta in pts, negative)
 *  noRevenue:     costs                   (current revenue is 0: sum of cost lines, money)
 */

/** Ordered numeric fields of a Month, with their UI group. @type {ReadonlyArray<FieldDef>} */
export const FIELDS = Object.freeze([
  { key: "revenue", group: "pnl" },
  { key: "productCost", group: "pnl" },
  { key: "ads", group: "pnl" },
  { key: "shipping", group: "pnl" },
  { key: "tools", group: "pnl" },
  { key: "expenses", group: "pnl" },
  { key: "tax", group: "pnl" },
  { key: "cashIn", group: "cash" },
  { key: "cashOut", group: "cash" },
  { key: "orders", group: "funnel" },
  { key: "confirmed", group: "funnel" },
  { key: "delivered", group: "funnel" },
].map(Object.freeze));

/** Just the keys of FIELDS, in order. */
export const FIELD_KEYS = Object.freeze(FIELDS.map((f) => f.key));

/** Cost lines, in waterfall order. */
export const COST_LINES = Object.freeze(["productCost", "ads", "shipping", "tools", "expenses", "tax"]);

/** Waterfall layers, in order; LAYERS[i] = previous layer − COST_LINES[i]. */
export const LAYERS = Object.freeze(["gross", "afterAds", "afterShipping", "afterTools", "operating", "net"]);

/** Findings sort order. */
export const LEVELS = Object.freeze(["critical", "warning", "info"]);

const EPS = 1e-9; // tolerance for float noise in threshold comparisons
const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const pctOf = (part, whole) => (whole === 0 || !Number.isFinite(whole) ? null : (part / whole) * 100);

/** True when `id` is a valid "YYYY-MM" month id. */
export function isMonthId(id) {
  return typeof id === "string" && MONTH_RE.test(id);
}

/** A month with every field null. @returns {Month} */
export function emptyMonth(id) {
  const m = { id };
  for (const k of FIELD_KEYS) m[k] = null;
  return m;
}

/** A month "has data" when revenue is entered. */
export function hasData(month) {
  return !!month && typeof month.revenue === "number" && Number.isFinite(month.revenue);
}

/** Months in a full quarter. A quarter with fewer months having data is "partial". */
export const QUARTER_MONTHS = 3;

/** True when a quarter has fewer than 3 months with data (e.g. the quarter in progress). */
export function isPartialQuarter(quarter) {
  return !!quarter && num(quarter.totals?.monthCount) < QUARTER_MONTHS;
}

/** True when any field of any month is entered (a quarter can have costs but no revenue yet). */
export function hasAnyValue(months) {
  return (months || []).some((m) => !!m && FIELD_KEYS.some((k) => typeof m[k] === "number" && Number.isFinite(m[k])));
}

/**
 * Quarters the report shows: every quarter with something entered, even without revenue
 * (monthCount 0), so its costs and cash never disappear from the tables.
 * @param {Month[]} months
 * @returns {Quarter[]}
 */
export function reportQuarters(months) {
  return groupByQuarter(months).filter((q) => hasAnyValue(q.months));
}

/** Months to divide by for a per-month average: monthCount, or 1 when unknown/0. */
function monthsOf(totals) {
  const n = num(totals?.monthCount);
  return n > 0 ? n : 1;
}

/** Monthly average of one field of a totals object (see monthsOf). */
export function perMonth(totals, key) {
  return num(totals?.[key]) / monthsOf(totals);
}

/**
 * Growth % of the monthly average of `key` from prev to curr, so a partial quarter
 * (e.g. 1 month) is compared fairly with a full one. Equal month counts → same as growth().
 */
export function periodGrowth(prevTotals, currTotals, key) {
  return growth(perMonth(prevTotals, key), perMonth(currTotals, key));
}

/**
 * How cash-flow net changed between two periods.
 * A % is only meaningful when the previous cash flow was positive and the new one is not
 * negative; otherwise (sign flip, previous ≤ 0) pct is null and the change must be shown as
 * "from → to". Amounts are quarter totals when both periods have the same month count,
 * else monthly averages (perMonth: true).
 * @returns {{ pct: number|null, from: number, to: number, perMonth: boolean }}
 */
/**
 * True when a period has any cash data (cashIn or cashOut entered and not 0). Without it,
 * cash findings and cash comparisons are skipped instead of reading "cash −100%" or
 * "0% collected" for numbers that were simply not typed yet.
 */
export function hasCashData(totals) {
  return num(totals?.cashIn) !== 0 || num(totals?.cashOut) !== 0;
}

export function cashChange(prevTotals, currTotals) {
  const same = monthsOf(prevTotals) === monthsOf(currTotals);
  const net = (t) => num(t?.cashIn) - num(t?.cashOut);
  const from = same ? net(prevTotals) : net(prevTotals) / monthsOf(prevTotals);
  const to = same ? net(currTotals) : net(currTotals) / monthsOf(currTotals);
  let pct = null;
  if (from === to) pct = 0;
  else if (from > 0 && to >= 0) pct = growth(from, to);
  return { pct, from, to, perMonth: !same };
}

/** Month ids sorted ascending (YYYY-MM sorts lexicographically). Returns a new array. */
export function sortMonths(months) {
  return [...(months || [])].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/**
 * Sum every numeric field (nulls → 0) and count months having data.
 * @param {Month[]} months
 * @returns {Totals}
 */
export function sumMonths(months) {
  const t = {};
  for (const k of FIELD_KEYS) t[k] = 0;
  t.monthCount = 0;
  for (const m of months || []) {
    if (!m) continue;
    for (const k of FIELD_KEYS) t[k] += num(m[k]);
    if (hasData(m)) t.monthCount += 1;
  }
  return t;
}

/**
 * Margin waterfall: 6 layers from gross to net. pct = amount / revenue * 100, null if revenue is 0.
 * Amounts can be negative.
 * @param {Totals} totals
 * @returns {Layer[]}
 */
export function waterfall(totals) {
  const t = totals || {};
  const revenue = num(t.revenue);
  let running = revenue;
  return LAYERS.map((key, i) => {
    running -= num(t[COST_LINES[i]]);
    return { key, amount: running, pct: pctOf(running, revenue) };
  });
}

/**
 * Each cost line as a share of revenue (%), null if revenue is 0.
 * @param {Totals} totals
 * @returns {CostShare[]}
 */
export function costShares(totals) {
  const t = totals || {};
  const revenue = num(t.revenue);
  return COST_LINES.map((line) => ({ line, amount: num(t[line]), share: pctOf(num(t[line]), revenue) }));
}

/**
 * @param {Totals} totals
 * @returns {CashFlow} net = cashIn − cashOut; collectionRate = cashIn / revenue * 100 (null if revenue 0)
 */
export function cashFlow(totals) {
  const t = totals || {};
  const cashIn = num(t.cashIn);
  const cashOut = num(t.cashOut);
  return { cashIn, cashOut, net: cashIn - cashOut, collectionRate: pctOf(cashIn, num(t.revenue)) };
}

/**
 * COD funnel rates (%), null when the denominator is 0.
 * @param {Totals} totals
 * @returns {Funnel}
 */
export function funnel(totals) {
  const t = totals || {};
  const orders = num(t.orders);
  const confirmed = num(t.confirmed);
  const delivered = num(t.delivered);
  return {
    orders,
    confirmed,
    delivered,
    confirmationRate: pctOf(confirmed, orders),
    deliveryRate: pctOf(delivered, confirmed),
  };
}

/**
 * All derived metrics for one totals object.
 * @param {Totals} totals
 * @returns {{ waterfall: Layer[], costShares: CostShare[], cashFlow: CashFlow, funnel: Funnel }}
 */
export function summarize(totals) {
  return { waterfall: waterfall(totals), costShares: costShares(totals), cashFlow: cashFlow(totals), funnel: funnel(totals) };
}

/** Net margin % (net / revenue * 100), null if revenue 0. */
export function netMargin(totals) {
  return waterfall(totals)[LAYERS.length - 1].pct;
}

/** "2026-05" → "2026-Q2". Returns null for an invalid id. */
export function quarterOf(id) {
  if (!isMonthId(id)) return null;
  const [y, m] = id.split("-");
  return `${y}-Q${Math.ceil(Number(m) / 3)}`;
}

/**
 * Group months by calendar quarter, sorted ascending (across years).
 * Months with invalid ids are ignored. Each quarter's months are sorted.
 * @param {Month[]} months
 * @returns {Quarter[]}
 */
export function groupByQuarter(months) {
  const map = new Map();
  for (const m of sortMonths((months || []).filter((x) => x && isMonthId(x.id)))) {
    const q = quarterOf(m.id);
    if (!map.has(q)) map.set(q, []);
    map.get(q).push(m);
  }
  return [...map.keys()].sort().map((id) => {
    const [y, q] = id.split("-Q");
    const ms = map.get(id);
    return { id, year: Number(y), quarter: Number(q), months: ms, totals: sumMonths(ms) };
  });
}

/** "2026-12" → "2027-01". Returns null for an invalid id. */
export function nextMonthId(id) {
  return shiftMonth(id, 1);
}

/** Shift a month id by `delta` months (may be negative). Returns null for an invalid id. */
export function shiftMonth(id, delta) {
  if (!isMonthId(id)) return null;
  const [y, m] = id.split("-").map(Number);
  const idx = y * 12 + (m - 1) + delta;
  const ny = Math.floor(idx / 12);
  const nm = idx - ny * 12 + 1;
  return `${String(ny).padStart(4, "0")}-${String(nm).padStart(2, "0")}`;
}

/** Month id of a Date (local time), e.g. for "first month defaults to current month". */
export function monthIdOf(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * The n calendar months ending at the latest month that has data (inclusive).
 * Window is by calendar, so it crosses year boundaries; months missing from the input
 * (gaps) or without revenue count as "no data". Months after the anchor are excluded.
 * With no month having data: from/to null, empty totals, monthCount 0.
 * @param {Month[]} months
 * @param {number} n  window length in months (>= 1)
 * @returns {TrailingResult}
 */
export function trailing(months, n) {
  const size = Math.max(0, Math.floor(Number(n) || 0));
  const valid = sortMonths((months || []).filter((m) => m && isMonthId(m.id)));
  const withData = valid.filter(hasData);
  if (size === 0 || withData.length === 0) {
    return { n: size, from: null, to: null, months: [], totals: sumMonths([]), monthCount: 0 };
  }
  const to = withData[withData.length - 1].id;
  const from = shiftMonth(to, -(size - 1));
  const inWindow = valid.filter((m) => m.id >= from && m.id <= to);
  const totals = sumMonths(inWindow);
  return { n: size, from, to, months: inWindow, totals, monthCount: totals.monthCount };
}

/**
 * Growth % from prev to curr: (curr − prev) / |prev| * 100. Null if prev is 0 or either
 * value is not a finite number.
 */
export function growth(prev, curr) {
  if (typeof prev !== "number" || typeof curr !== "number") return null;
  if (!Number.isFinite(prev) || !Number.isFinite(curr) || prev === 0) return null;
  return ((curr - prev) / Math.abs(prev)) * 100;
}

/**
 * Diagnosis: compare two periods' totals.
 * Threshold is inclusive (a rise of exactly `threshold` pts triggers), with float tolerance.
 * Sorted critical → warning → info; generation order kept within a level.
 * @param {Totals} prevTotals
 * @param {Totals} currTotals
 * @param {number} [threshold=2]  percentage points
 * @returns {Finding[]}
 */
export function compare(prevTotals, currTotals, threshold = 2) {
  const prev = summarize(prevTotals);
  const curr = summarize(currTotals);
  const out = [];

  // Cost lines whose share of revenue rose by >= threshold pts.
  for (let i = 0; i < COST_LINES.length; i++) {
    const from = prev.costShares[i].share;
    const to = curr.costShares[i].share;
    if (from === null || to === null) continue;
    const delta = to - from;
    if (delta >= threshold - EPS) out.push({ level: "warning", type: "costUp", line: COST_LINES[i], from, to, delta });
  }

  // Net margin dropped >= threshold pts.
  const mFrom = prev.waterfall[LAYERS.length - 1].pct;
  const mTo = curr.waterfall[LAYERS.length - 1].pct;
  if (mFrom !== null && mTo !== null && mFrom - mTo >= threshold - EPS) {
    out.push({ level: "warning", type: "marginDown", from: mFrom, to: mTo, delta: mTo - mFrom });
  }

  // Current revenue is 0: shares and margins can't be computed, so say it instead of "healthy".
  if (num(currTotals?.revenue) === 0 && num(currTotals?.monthCount) > 0) {
    const costs = COST_LINES.reduce((s, l) => s + num(currTotals?.[l]), 0);
    out.push({ level: "warning", type: "noRevenue", costs });
  }

  // Current cash flow negative.
  if (curr.cashFlow.net < 0) out.push({ level: "critical", type: "cashNegative", value: curr.cashFlow.net });

  // Cash not following revenue (monthly averages, so a partial period compares fairly).
  //  - cash % comparable: revenue growth beats cash growth by > 20 pts;
  //  - otherwise (sign flip / previous ≤ 0): cash got worse while revenue did not fall.
  const revenueGrowth = periodGrowth(prevTotals, currTotals, "revenue");
  const cc = cashChange(prevTotals, currTotals);
  if (revenueGrowth !== null && hasCashData(prevTotals) && hasCashData(currTotals)) {
    const base = { level: "warning", type: "cashLagging", revenueGrowth, cashFrom: cc.from, cashTo: cc.to, perMonth: cc.perMonth };
    if (cc.pct !== null) {
      if (revenueGrowth - cc.pct > 20) out.push({ ...base, cashGrowth: cc.pct, gap: revenueGrowth - cc.pct });
    } else if (revenueGrowth >= 0 && cc.to < cc.from) {
      out.push({ ...base, cashGrowth: null, gap: null });
    }
  }

  // Low collection.
  if (hasCashData(currTotals) && curr.cashFlow.collectionRate !== null && curr.cashFlow.collectionRate < 80) {
    out.push({ level: "info", type: "lowCollection", value: curr.cashFlow.collectionRate });
  }

  // Delivery rate dropped >= 5 pts.
  const dFrom = prev.funnel.deliveryRate;
  const dTo = curr.funnel.deliveryRate;
  if (dFrom !== null && dTo !== null && dFrom - dTo >= 5 - EPS) {
    out.push({ level: "warning", type: "deliveryDown", from: dFrom, to: dTo, delta: dTo - dFrom });
  }

  return out
    .map((f, i) => ({ f, i }))
    .sort((a, b) => LEVELS.indexOf(a.f.level) - LEVELS.indexOf(b.f.level) || a.i - b.i)
    .map((x) => x.f);
}
