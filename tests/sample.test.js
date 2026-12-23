import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { sampleMonths } from "../src/sample.js";
import { FIELD_KEYS, sumMonths, summarize, groupByQuarter, compare, growth, netMargin, cashFlow, funnel, trailing, nextMonthId } from "../src/calc.js";

const months = sampleMonths();
const quarters = groupByQuarter(months);
const [q1, q2, q3, q4] = quarters;
const shareOf = (t, line) => summarize(t).costShares.find((s) => s.line === line).share;

describe("sample data shape", () => {
  test("12 consecutive months 2026-01 … 2026-12, all fields filled", () => {
    assert.equal(months.length, 12);
    assert.equal(months[0].id, "2026-01");
    for (let i = 1; i < 12; i++) assert.equal(months[i].id, nextMonthId(months[i - 1].id));
    for (const m of months) for (const k of FIELD_KEYS) assert.ok(typeof m[k] === "number" && m[k] >= 0, `${m.id}.${k}`);
  });
  test("returns fresh objects each call", () => {
    const a = sampleMonths();
    a[0].revenue = 1;
    assert.notEqual(sampleMonths()[0].revenue, 1);
  });
  test("realistic ranges per month", () => {
    for (const m of months) {
      assert.ok(m.revenue >= 60000 && m.revenue <= 120000, `${m.id} revenue`);
      const s = summarize(sumMonths([m]));
      const sh = (l) => s.costShares.find((x) => x.line === l).share;
      assert.ok(sh("productCost") >= 30 && sh("productCost") <= 35, `${m.id} productCost`);
      assert.ok(sh("ads") >= 20 && sh("ads") <= 25, `${m.id} ads`);
      assert.ok(sh("shipping") >= 8 && sh("shipping") <= 12, `${m.id} shipping`);
      assert.ok(s.funnel.confirmationRate >= 68 && s.funnel.confirmationRate <= 72, `${m.id} confirmation`);
      assert.ok(s.funnel.deliveryRate >= 64 && s.funnel.deliveryRate <= 76, `${m.id} delivery`);
      assert.ok(m.delivered <= m.confirmed && m.confirmed <= m.orders);
    }
  });
  test("revenue grows every month", () => {
    for (let i = 1; i < 12; i++) assert.ok(months[i].revenue > months[i - 1].revenue);
  });
  test("exactly one negative cash-flow month, in Q4", () => {
    const neg = months.filter((m) => cashFlow(sumMonths([m])).net < 0);
    assert.deepEqual(neg.map((m) => m.id), ["2026-11"]);
  });
});

describe("sample data story: Q4 vs Q3", () => {
  test("four quarters of 2026", () => assert.deepEqual(quarters.map((q) => q.id), ["2026-Q1", "2026-Q2", "2026-Q3", "2026-Q4"]));
  test("margin drops visibly in Q4", () => {
    assert.ok(netMargin(q3.totals) - netMargin(q4.totals) >= 3);
  });
  test("ads share rises >= 3 pts and is the main driver", () => {
    const adsDelta = shareOf(q4.totals, "ads") - shareOf(q3.totals, "ads");
    assert.ok(adsDelta >= 3, `ads +${adsDelta}`);
    for (const line of ["productCost", "shipping", "tools", "expenses", "tax"]) {
      assert.ok(shareOf(q4.totals, line) - shareOf(q3.totals, line) < adsDelta, line);
    }
  });
  test("delivery rate drops >= 5 pts", () => {
    assert.ok(funnel(q3.totals).deliveryRate - funnel(q4.totals).deliveryRate >= 5);
  });
  test("Q4 cash-flow net negative while revenue grows", () => {
    assert.ok(cashFlow(q4.totals).net < 0);
    assert.ok(growth(q3.totals.revenue, q4.totals.revenue) > 0);
  });
  test("compare(Q3, Q4) triggers the intended findings, critical first", () => {
    const f = compare(q3.totals, q4.totals);
    assert.deepEqual(
      f.map((x) => x.type + (x.line ? ":" + x.line : "")),
      ["cashNegative", "costUp:ads", "marginDown", "cashLagging", "deliveryDown"],
    );
    assert.equal(f[0].level, "critical");
  });
  test("earlier quarters are healthy", () => {
    assert.deepEqual(compare(q1.totals, q2.totals), []);
    assert.deepEqual(compare(q2.totals, q3.totals), []);
  });
  test("trailing 3 months = Q4", () => {
    const r = trailing(months, 3);
    assert.equal(r.from, "2026-10");
    assert.equal(r.monthCount, 3);
    assert.deepEqual(r.totals, q4.totals);
    assert.equal(trailing(months, 12).monthCount, 12);
  });
});

// Independent QA cross-check: values computed by hand from the raw ROWS (not via calc.js),
// so a change in the sample or in the engine that shifts any displayed figure is caught.
describe("sample data: hand-computed reference values", () => {
  const ref = {
    "2026-Q1": { revenue: 199500, layers: [134500, 92900, 75100, 67800, 49600, 46750], cash: 22900 },
    "2026-Q2": { revenue: 240500, layers: [162700, 112500, 91100, 83400, 64200, 60750], cash: 27700 },
    "2026-Q3": { revenue: 282000, layers: [191300, 132200, 106900, 98700, 77500, 73450], cash: 31000 },
    "2026-Q4": { revenue: 332000, layers: [224700, 143500, 108200, 99600, 77100, 72550], cash: -54100 },
  };
  const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);
  for (const q of quarters) {
    test(`${q.id}: revenue, every layer amount and %, cash net`, () => {
      const r = ref[q.id];
      assert.equal(q.totals.revenue, r.revenue);
      const s = summarize(q.totals);
      s.waterfall.forEach((l, i) => {
        assert.equal(l.amount, r.layers[i]);
        close(l.pct, (r.layers[i] / r.revenue) * 100);
      });
      assert.equal(s.cashFlow.net, r.cash);
    });
  }
  test("Q4 vs Q3 rates and findings", () => {
    const s3 = summarize(q3.totals), s4 = summarize(q4.totals);
    close(s4.cashFlow.collectionRate, (295300 / 332000) * 100);
    close(s3.funnel.deliveryRate, (1025 / 1383) * 100);
    close(s4.funnel.deliveryRate, (1148 / 1762) * 100);
    close(s4.funnel.confirmationRate, (1762 / 2506) * 100);
    const f = compare(q3.totals, q4.totals);
    assert.deepEqual(f.map((x) => x.type), ["cashNegative", "costUp", "marginDown", "cashLagging", "deliveryDown"]);
    assert.equal(f[1].line, "ads");
    close(f[1].delta, (29200 + 27000 + 25000) / 332000 * 100 - (18700 + 19700 + 20700) / 282000 * 100);
    close(f[3].revenueGrowth, (332000 - 282000) / 282000 * 100);
    // Cash flow flips from +31,000 to −54,100: no % (it would read −274.5%), shown as from → to.
    assert.equal(f[3].cashGrowth, null);
    assert.equal(f[3].gap, null);
    assert.equal(f[3].cashFrom, 31000);
    assert.equal(f[3].cashTo, -54100);
    assert.equal(f[3].perMonth, false);
  });
  test("trailing 6 / 12 totals", () => {
    const t6 = trailing(months, 6), t12 = trailing(months, 12);
    assert.equal(t6.totals.revenue, 614000);
    assert.equal(cashFlow(t6.totals).net, -23100);
    assert.equal(summarize(t6.totals).waterfall[5].amount, 146000);
    assert.equal(t12.totals.revenue, 1054000);
    assert.equal(cashFlow(t12.totals).net, 27500);
    assert.equal(summarize(t12.totals).waterfall[5].amount, 253500);
  });
});
