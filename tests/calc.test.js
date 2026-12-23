import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  FIELDS, FIELD_KEYS, COST_LINES, LAYERS, emptyMonth, hasData, isMonthId, sumMonths, waterfall, costShares,
  cashFlow, funnel, summarize, netMargin, quarterOf, groupByQuarter, trailing, growth, compare,
  nextMonthId, shiftMonth, monthIdOf, sortMonths,
} from "../src/calc.js";

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≉ ${b}`);
const month = (id, vals = {}) => ({ ...emptyMonth(id), ...vals });
const totals = (vals = {}) => ({ ...sumMonths([]), ...vals });

describe("constants", () => {
  test("FIELDS ordered with groups", () => {
    assert.deepEqual(FIELD_KEYS, ["revenue", "productCost", "ads", "shipping", "tools", "expenses", "tax", "cashIn", "cashOut", "orders", "confirmed", "delivered"]);
    assert.deepEqual(FIELDS.filter((f) => f.group === "pnl").map((f) => f.key), ["revenue", ...COST_LINES]);
    assert.deepEqual(FIELDS.filter((f) => f.group === "cash").map((f) => f.key), ["cashIn", "cashOut"]);
    assert.deepEqual(FIELDS.filter((f) => f.group === "funnel").map((f) => f.key), ["orders", "confirmed", "delivered"]);
    assert.ok(Object.isFrozen(FIELDS) && Object.isFrozen(FIELDS[0]));
  });
  test("LAYERS and COST_LINES align", () => {
    assert.equal(LAYERS.length, COST_LINES.length);
    assert.deepEqual(LAYERS, ["gross", "afterAds", "afterShipping", "afterTools", "operating", "net"]);
  });
});

describe("emptyMonth / hasData / isMonthId", () => {
  test("emptyMonth has every field null", () => {
    const m = emptyMonth("2026-03");
    assert.equal(m.id, "2026-03");
    for (const k of FIELD_KEYS) assert.equal(m[k], null);
    assert.equal(Object.keys(m).length, FIELD_KEYS.length + 1);
  });
  test("hasData depends on revenue only", () => {
    assert.equal(hasData(emptyMonth("2026-01")), false);
    assert.equal(hasData(month("2026-01", { ads: 100 })), false);
    assert.equal(hasData(month("2026-01", { revenue: 0 })), true);
    assert.equal(hasData(null), false);
  });
  test("isMonthId", () => {
    assert.ok(isMonthId("2026-01") && isMonthId("1999-12"));
    for (const bad of ["2026-13", "2026-00", "2026-1", "26-01", "", null, 202601]) assert.equal(isMonthId(bad), false);
  });
});

describe("sumMonths", () => {
  test("empty input → zeros, monthCount 0", () => {
    const t = sumMonths([]);
    for (const k of FIELD_KEYS) assert.equal(t[k], 0);
    assert.equal(t.monthCount, 0);
    assert.deepEqual(sumMonths(undefined), t);
  });
  test("nulls count as 0; monthCount = months with revenue", () => {
    const t = sumMonths([
      month("2026-01", { revenue: 1000, ads: 200 }),
      month("2026-02", { ads: 50 }),
      month("2026-03", { revenue: 500, productCost: null }),
    ]);
    assert.equal(t.revenue, 1500);
    assert.equal(t.ads, 250);
    assert.equal(t.productCost, 0);
    assert.equal(t.monthCount, 2);
  });
  test("ignores non-finite garbage", () => {
    const t = sumMonths([{ id: "2026-01", revenue: NaN, ads: "12", tools: Infinity }, null]);
    assert.equal(t.revenue, 0);
    assert.equal(t.ads, 0);
    assert.equal(t.tools, 0);
    assert.equal(t.monthCount, 0);
  });
});

describe("waterfall", () => {
  test("layers and pct", () => {
    const w = waterfall(totals({ revenue: 1000, productCost: 300, ads: 200, shipping: 100, tools: 50, expenses: 100, tax: 50 }));
    assert.deepEqual(w.map((l) => l.key), LAYERS);
    assert.deepEqual(w.map((l) => l.amount), [700, 500, 400, 350, 250, 200]);
    assert.deepEqual(w.map((l) => l.pct), [70, 50, 40, 35, 25, 20]);
  });
  test("revenue 0 → pct null, amounts still computed (negative)", () => {
    const w = waterfall(totals({ revenue: 0, ads: 100 }));
    assert.equal(w[1].amount, -100);
    assert.ok(w.every((l) => l.pct === null));
  });
  test("negative layers", () => {
    const w = waterfall(totals({ revenue: 100, productCost: 80, ads: 50 }));
    assert.equal(w[1].amount, -30);
    assert.equal(w[1].pct, -30);
    assert.equal(w[5].pct, -30);
  });
  test("empty / missing totals", () => {
    const w = waterfall(undefined);
    assert.equal(w.length, 6);
    assert.ok(w.every((l) => l.amount === 0 && l.pct === null));
  });
  test("netMargin", () => {
    assert.equal(netMargin(totals({ revenue: 200, productCost: 50 })), 75);
    assert.equal(netMargin(totals()), null);
  });
});

describe("costShares", () => {
  test("shares per line", () => {
    const s = costShares(totals({ revenue: 400, productCost: 100, ads: 80, tax: 4 }));
    assert.deepEqual(s.map((x) => x.line), COST_LINES);
    assert.deepEqual(s.map((x) => x.share), [25, 20, 0, 0, 0, 1]);
    assert.equal(s[0].amount, 100);
  });
  test("revenue 0 → null", () => {
    assert.ok(costShares(totals({ ads: 10 })).every((x) => x.share === null));
  });
});

describe("cashFlow", () => {
  test("net and collection rate", () => {
    const c = cashFlow(totals({ revenue: 1000, cashIn: 900, cashOut: 1200 }));
    assert.equal(c.net, -300);
    assert.equal(c.collectionRate, 90);
    assert.equal(c.cashIn, 900);
    assert.equal(c.cashOut, 1200);
  });
  test("revenue 0 → collectionRate null", () => {
    const c = cashFlow(totals({ cashIn: 10 }));
    assert.equal(c.net, 10);
    assert.equal(c.collectionRate, null);
  });
});

describe("funnel", () => {
  test("rates", () => {
    const f = funnel(totals({ orders: 200, confirmed: 140, delivered: 105 }));
    assert.equal(f.confirmationRate, 70);
    assert.equal(f.deliveryRate, 75);
  });
  test("zero denominators → null", () => {
    const f = funnel(totals({ delivered: 5 }));
    assert.equal(f.confirmationRate, null);
    assert.equal(f.deliveryRate, null);
    const g = funnel(totals({ orders: 10 }));
    assert.equal(g.confirmationRate, 0);
    assert.equal(g.deliveryRate, null);
  });
});

test("summarize bundles everything", () => {
  const t = totals({ revenue: 100, ads: 10, cashIn: 90, orders: 10, confirmed: 7, delivered: 5 });
  const s = summarize(t);
  assert.deepEqual(Object.keys(s).sort(), ["cashFlow", "costShares", "funnel", "waterfall"]);
  assert.deepEqual(s.waterfall, waterfall(t));
  assert.deepEqual(s.costShares, costShares(t));
  assert.deepEqual(s.cashFlow, cashFlow(t));
  assert.deepEqual(s.funnel, funnel(t));
});

describe("month ids", () => {
  test("quarterOf", () => {
    assert.equal(quarterOf("2026-01"), "2026-Q1");
    assert.equal(quarterOf("2026-03"), "2026-Q1");
    assert.equal(quarterOf("2026-04"), "2026-Q2");
    assert.equal(quarterOf("2026-05"), "2026-Q2");
    assert.equal(quarterOf("2026-09"), "2026-Q3");
    assert.equal(quarterOf("2026-10"), "2026-Q4");
    assert.equal(quarterOf("2026-12"), "2026-Q4");
    assert.equal(quarterOf("bad"), null);
  });
  test("nextMonthId crosses years", () => {
    assert.equal(nextMonthId("2026-01"), "2026-02");
    assert.equal(nextMonthId("2026-12"), "2027-01");
    assert.equal(nextMonthId("nope"), null);
  });
  test("shiftMonth both ways", () => {
    assert.equal(shiftMonth("2026-01", -1), "2025-12");
    assert.equal(shiftMonth("2026-02", -14), "2024-12");
    assert.equal(shiftMonth("2026-11", 14), "2028-01");
    assert.equal(shiftMonth("2026-05", 0), "2026-05");
  });
  test("monthIdOf", () => {
    assert.equal(monthIdOf(new Date(2026, 0, 15)), "2026-01");
    assert.equal(monthIdOf(new Date(2026, 11, 31)), "2026-12");
    assert.match(monthIdOf(), /^\d{4}-\d{2}$/);
  });
  test("sortMonths does not mutate", () => {
    const arr = [month("2026-02"), month("2025-12")];
    const s = sortMonths(arr);
    assert.deepEqual(s.map((m) => m.id), ["2025-12", "2026-02"]);
    assert.equal(arr[0].id, "2026-02");
  });
});

describe("groupByQuarter", () => {
  test("empty", () => assert.deepEqual(groupByQuarter([]), []));
  test("groups across years, sorted ascending, unsorted input", () => {
    const q = groupByQuarter([
      month("2026-02", { revenue: 20 }),
      month("2025-11", { revenue: 10 }),
      month("2026-01", { revenue: 30 }),
      month("2025-12"),
      month("2026-04", { revenue: 5 }),
      { id: "garbage", revenue: 1000 },
    ]);
    assert.deepEqual(q.map((x) => x.id), ["2025-Q4", "2026-Q1", "2026-Q2"]);
    assert.deepEqual(q[0].months.map((m) => m.id), ["2025-11", "2025-12"]);
    assert.equal(q[0].totals.revenue, 10);
    assert.equal(q[0].totals.monthCount, 1);
    assert.deepEqual(q[1].months.map((m) => m.id), ["2026-01", "2026-02"]);
    assert.equal(q[1].totals.revenue, 50);
    assert.equal(q[1].year, 2026);
    assert.equal(q[1].quarter, 1);
  });
  test("Q4 2025 sorts before Q1 2026 (not lexicographic by quarter only)", () => {
    const q = groupByQuarter([month("2026-01"), month("2025-10")]);
    assert.deepEqual(q.map((x) => x.id), ["2025-Q4", "2026-Q1"]);
  });
});

describe("trailing", () => {
  test("no data → empty", () => {
    const r = trailing([], 3);
    assert.equal(r.from, null);
    assert.equal(r.to, null);
    assert.equal(r.monthCount, 0);
    assert.equal(r.totals.revenue, 0);
    const r2 = trailing([month("2026-01", { ads: 5 })], 3);
    assert.equal(r2.to, null);
  });
  test("anchors at latest month WITH data, ignores later empty months", () => {
    const ms = [
      month("2026-01", { revenue: 1 }),
      month("2026-02", { revenue: 2 }),
      month("2026-03", { revenue: 4 }),
      month("2026-04", { revenue: 8 }),
      month("2026-05", { ads: 999 }), // no revenue → no data, after anchor
    ];
    const r = trailing(ms, 3);
    assert.equal(r.from, "2026-02");
    assert.equal(r.to, "2026-04");
    assert.equal(r.totals.revenue, 14);
    assert.equal(r.totals.ads, 0);
    assert.equal(r.monthCount, 3);
    assert.deepEqual(r.months.map((m) => m.id), ["2026-02", "2026-03", "2026-04"]);
  });
  test("crosses year boundary", () => {
    const ms = [month("2025-10", { revenue: 1 }), month("2025-11", { revenue: 2 }), month("2025-12", { revenue: 4 }), month("2026-01", { revenue: 8 })];
    const r = trailing(ms, 3);
    assert.equal(r.from, "2025-11");
    assert.equal(r.to, "2026-01");
    assert.equal(r.totals.revenue, 14);
    assert.equal(r.monthCount, 3);
  });
  test("gaps count as no data (calendar window, not last n entries)", () => {
    const ms = [month("2025-06", { revenue: 100 }), month("2025-12", { revenue: 10 }), month("2026-02", { revenue: 20 })];
    const r = trailing(ms, 3);
    assert.equal(r.from, "2025-12");
    assert.equal(r.to, "2026-02");
    assert.equal(r.totals.revenue, 30);
    assert.equal(r.monthCount, 2); // 2026-01 missing
    const r12 = trailing(ms, 12);
    assert.equal(r12.from, "2025-03");
    assert.equal(r12.totals.revenue, 130);
    assert.equal(r12.monthCount, 3);
  });
  test("month in window without revenue sums but doesn't count", () => {
    const r = trailing([month("2026-01", { revenue: 10, ads: 1 }), month("2026-02", { ads: 2 }), month("2026-03", { revenue: 5 })], 3);
    assert.equal(r.totals.ads, 3);
    assert.equal(r.monthCount, 2);
  });
  test("n larger than history, unsorted input, n=1", () => {
    const ms = [month("2026-03", { revenue: 3 }), month("2026-01", { revenue: 1 })];
    assert.equal(trailing(ms, 6).totals.revenue, 4);
    assert.equal(trailing(ms, 6).monthCount, 2);
    assert.equal(trailing(ms, 1).totals.revenue, 3);
    assert.equal(trailing(ms, 0).monthCount, 0);
  });
});

describe("growth", () => {
  test("basic", () => {
    assert.equal(growth(100, 150), 50);
    assert.equal(growth(100, 50), -50);
    assert.equal(growth(100, 100), 0);
  });
  test("prev 0 → null", () => assert.equal(growth(0, 100), null));
  test("negative prev uses |prev|", () => {
    assert.equal(growth(-100, -50), 50); // improved
    assert.equal(growth(-100, 50), 150);
    assert.equal(growth(-100, -200), -100); // worse
    assert.equal(growth(100, -50), -150);
  });
  test("null / NaN inputs → null", () => {
    assert.equal(growth(null, 1), null);
    assert.equal(growth(1, null), null);
    assert.equal(growth(NaN, 1), null);
  });
});

describe("compare", () => {
  const base = {
    revenue: 1000, productCost: 300, ads: 200, shipping: 100, tools: 20, expenses: 50, tax: 10,
    cashIn: 950, cashOut: 800, orders: 100, confirmed: 70, delivered: 50,
  };
  const t = (over = {}) => totals({ ...base, ...over });

  test("identical periods → []", () => assert.deepEqual(compare(t(), t()), []));
  test("empty inputs → []", () => {
    assert.deepEqual(compare(totals(), totals()), []);
    assert.deepEqual(compare(undefined, undefined), []);
  });

  test("costUp exactly at threshold (2 pts) triggers; just below doesn't", () => {
    // ads 20% → 22% exactly. Revenue scaled so net margin drop is also exactly 2 pts.
    const f = compare(t(), t({ ads: 220 }));
    const ads = f.find((x) => x.type === "costUp");
    assert.ok(ads, "costUp at exactly 2 pts");
    assert.equal(ads.line, "ads");
    assert.equal(ads.level, "warning");
    close(ads.from, 20);
    close(ads.to, 22);
    close(ads.delta, 2);
    assert.ok(f.find((x) => x.type === "marginDown"), "marginDown at exactly 2 pts");
    const g = compare(t(), t({ ads: 219.9 }));
    assert.equal(g.find((x) => x.type === "costUp"), undefined);
    assert.equal(g.find((x) => x.type === "marginDown"), undefined);
  });
  test("threshold at 2 pts with float noise (shares from non-round revenue)", () => {
    // prev ads 7/30 = 23.333..%, curr 7.6/30 = 25.333..% → delta 2 (± float)
    const prev = totals({ revenue: 30, ads: 7, cashIn: 30 });
    const curr = totals({ revenue: 30, ads: 7.6, cashIn: 30 });
    const f = compare(prev, curr);
    assert.ok(f.some((x) => x.type === "costUp" && x.line === "ads"));
  });
  test("custom threshold", () => {
    assert.equal(compare(t(), t({ ads: 230 }), 5).length, 0);
    assert.ok(compare(t(), t({ ads: 250 }), 5).some((x) => x.type === "costUp"));
  });
  test("every cost line can trigger", () => {
    for (const line of COST_LINES) {
      const f = compare(t(), t({ [line]: base[line] + 50 }));
      assert.ok(f.some((x) => x.type === "costUp" && x.line === line), line);
    }
  });
  test("cost share falling does not trigger", () => {
    assert.deepEqual(compare(t(), t({ ads: 100 })), []);
  });
  test("marginDown fields", () => {
    const f = compare(t(), t({ productCost: 330, ads: 210 })).filter((x) => x.type === "marginDown");
    assert.equal(f.length, 1);
    close(f[0].from, 32);
    close(f[0].to, 28);
    close(f[0].delta, -4);
  });
  test("cashNegative is critical and first", () => {
    const f = compare(t(), t({ cashOut: 1000, ads: 300 }));
    assert.equal(f[0].type, "cashNegative");
    assert.equal(f[0].level, "critical");
    assert.equal(f[0].value, -50);
  });
  test("cashNegative when curr has no revenue", () => {
    const f = compare(t(), totals({ cashOut: 10 }));
    assert.deepEqual(f.map((x) => x.type), ["cashNegative"]);
  });
  test("cashLagging: revenue +50%, cash +0% → gap 50", () => {
    const f = compare(t(), t({ revenue: 1500, productCost: 450, ads: 300, shipping: 150, tools: 30, expenses: 75, tax: 15, cashIn: 1100, cashOut: 950 }));
    const c = f.find((x) => x.type === "cashLagging");
    assert.ok(c);
    close(c.revenueGrowth, 50);
    close(c.cashGrowth, 0);
    close(c.gap, 50);
  });
  test("cashLagging: gap exactly 20 doesn't trigger (strict >)", () => {
    // revenue +20%, cash flat
    const f = compare(t(), t({ revenue: 1200, productCost: 360, ads: 240, shipping: 120, tools: 24, expenses: 60, tax: 12, cashIn: 950, cashOut: 800 }));
    assert.equal(f.find((x) => x.type === "cashLagging"), undefined);
  });
  test("cashLagging not computable when prev cash net is 0", () => {
    const f = compare(t({ cashIn: 800 }), t({ revenue: 2000 }));
    assert.equal(f.find((x) => x.type === "cashLagging"), undefined);
  });
  test("cashLagging with negative prev cash (improving) doesn't trigger", () => {
    const f = compare(t({ cashIn: 700 }), t({ cashIn: 790, revenue: 1050 }));
    assert.equal(f.find((x) => x.type === "cashLagging"), undefined);
  });
  test("lowCollection info below 80%, not at 80%", () => {
    const f = compare(t(), t({ cashIn: 790, cashOut: 700 }));
    const lc = f.find((x) => x.type === "lowCollection");
    assert.equal(lc.level, "info");
    close(lc.value, 79);
    assert.equal(compare(t(), t({ cashIn: 800, cashOut: 700 })).find((x) => x.type === "lowCollection"), undefined);
  });
  test("deliveryDown at exactly 5 pts; not at 4.9", () => {
    const f = compare(t({ confirmed: 100, delivered: 75 }), t({ confirmed: 100, delivered: 70 }));
    const d = f.find((x) => x.type === "deliveryDown");
    assert.ok(d);
    assert.equal(d.level, "warning");
    assert.equal(d.from, 75);
    assert.equal(d.to, 70);
    close(d.delta, -5);
    const g = compare(t({ confirmed: 1000, delivered: 750 }), t({ confirmed: 1000, delivered: 701 }));
    assert.equal(g.find((x) => x.type === "deliveryDown"), undefined);
  });
  test("deliveryDown skipped when funnel missing", () => {
    assert.equal(compare(t({ confirmed: 0, delivered: 0 }), t({ delivered: 10 })).find((x) => x.type === "deliveryDown"), undefined);
  });
  test("revenue 0 in either period → no share/margin findings", () => {
    const f = compare(totals({ ads: 100 }), t());
    assert.ok(!f.some((x) => x.type === "costUp" || x.type === "marginDown"));
    const g = compare(t(), totals({ ads: 100 }));
    assert.ok(!g.some((x) => x.type === "costUp" || x.type === "marginDown" || x.type === "lowCollection"));
  });
  test("sorted critical → warning → info", () => {
    const f = compare(t(), t({ ads: 400, cashIn: 500, cashOut: 900, delivered: 30 }));
    const order = { critical: 0, warning: 1, info: 2 };
    for (let i = 1; i < f.length; i++) assert.ok(order[f[i - 1].level] <= order[f[i].level]);
    assert.deepEqual([...new Set(f.map((x) => x.level))], ["critical", "warning", "info"]);
    assert.deepEqual(f.map((x) => x.type), ["cashNegative", "costUp", "marginDown", "cashLagging", "deliveryDown", "lowCollection"]);
  });
});
