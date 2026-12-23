// Partial latest quarter (3a) and cash-flow change with sign flips (3b).
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  groupByQuarter, compare, isPartialQuarter, perMonth, periodGrowth, cashChange, sumMonths, emptyMonth,
} from "../src/calc.js";
import { sampleMonths } from "../src/sample.js";
import { diagnosisPair, renderDiagnosis, renderQuarters, renderCash, quarterOptionLabel } from "../src/ui/report.js";
import { setLang } from "../src/i18n.js";

const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} vs ${b}`);
const month = (id, vals) => ({ ...emptyMonth(id), ...vals });
const quartersOf = (months) => groupByQuarter(months).filter((q) => q.totals.monthCount > 0);
const ctxOf = (months, lang = "en") => {
  setLang(lang);
  return { lang, currency: "MAD", months, quarters: quartersOf(months) };
};
const text = (html) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");

// Example data without November and December: Q4 has October only.
const octOnly = () => sampleMonths().filter((m) => m.id <= "2026-10");
// Example data plus January 2027 with only revenue typed (the user just started the month).
const newMonth = () => [...sampleMonths(), month("2027-01", { revenue: 40000 })];

describe("partial quarter helpers", () => {
  test("isPartialQuarter uses months with data", () => {
    const qs = quartersOf(octOnly());
    assert.equal(isPartialQuarter(qs[2]), false);
    assert.equal(isPartialQuarter(qs[3]), true);
    // An empty month (no revenue) in the quarter does not make it complete.
    const q = quartersOf([month("2026-10", { revenue: 1 }), emptyMonth("2026-11"), emptyMonth("2026-12")])[0];
    assert.equal(q.months.length, 3);
    assert.equal(isPartialQuarter(q), true);
    assert.equal(isPartialQuarter(null), false);
  });

  test("perMonth divides by monthCount, or by 1 when unknown", () => {
    assert.equal(perMonth({ revenue: 300, monthCount: 3 }, "revenue"), 100);
    assert.equal(perMonth({ revenue: 300, monthCount: 0 }, "revenue"), 300);
    assert.equal(perMonth({ revenue: 300 }, "revenue"), 300);
    assert.equal(perMonth(undefined, "revenue"), 0);
  });

  test("periodGrowth compares monthly averages (no fake drop for 1 month vs 3)", () => {
    const [, , q3, q4] = quartersOf(octOnly());
    // Totals would say −63.1%; per month October (104,000) vs Q3 average (94,000) is +10.6%.
    close(periodGrowth(q3.totals, q4.totals, "revenue"), (104000 - 282000 / 3) / (282000 / 3) * 100);
    // Equal month counts: same as plain growth on totals.
    const [, , a, b] = quartersOf(sampleMonths());
    close(periodGrowth(a.totals, b.totals, "revenue"), (332000 - 282000) / 282000 * 100);
  });
});

describe("cashChange", () => {
  const T = (net, monthCount = 3) => ({ ...sumMonths([]), cashIn: Math.max(net, 0), cashOut: Math.max(-net, 0), monthCount });

  test("positive → lower positive: a %", () => {
    const c = cashChange(T(30000), T(15000));
    assert.equal(c.pct, -50);
    assert.equal(c.perMonth, false);
  });
  test("positive → 0 is −100% (meaningful)", () => assert.equal(cashChange(T(30000), T(0)).pct, -100));
  test("sign flips and previous ≤ 0 give no %, only from → to", () => {
    for (const [a, b] of [[31000, -54100], [-30000, 15000], [-30000, -60000], [-60000, -30000], [0, -30000], [0, 5000]]) {
      const c = cashChange(T(a), T(b));
      assert.equal(c.pct, null, `${a} → ${b}`);
      assert.equal(c.from, a);
      assert.equal(c.to, b);
    }
  });
  test("unchanged is 0%, even at 0 or negative", () => {
    assert.equal(cashChange(T(0), T(0)).pct, 0);
    assert.equal(cashChange(T(-5), T(-5)).pct, 0);
  });
  test("different month counts → monthly averages", () => {
    const c = cashChange(T(31000, 3), T(3700, 1));
    assert.equal(c.perMonth, true);
    close(c.from, 31000 / 3);
    assert.equal(c.to, 3700);
    close(c.pct, (3700 - 31000 / 3) / (31000 / 3) * 100);
  });
});

describe("compare: cashLagging with sign flips", () => {
  const base = { revenue: 1000, productCost: 300, ads: 200, shipping: 100, tools: 20, expenses: 50, tax: 10, monthCount: 3 };
  const T = (cash, revenue = 1000) => ({ ...sumMonths([]), ...base, revenue, cashIn: Math.max(cash, 0), cashOut: Math.max(-cash, 0) });
  const lag = (a, b) => compare(a, b).find((f) => f.type === "cashLagging");

  test("+31,000 → −54,100 with revenue up: fires with amounts, no absurd %", () => {
    const f = lag(T(31000), T(-54100, 1177));
    assert.ok(f);
    assert.equal(f.cashGrowth, null);
    assert.equal(f.gap, null);
    assert.equal(f.cashFrom, 31000);
    assert.equal(f.cashTo, -54100);
  });
  test("negative → positive (improved) does not fire", () => assert.equal(lag(T(-300000), T(3000, 2500)), undefined));
  test("negative → more negative with revenue up fires", () => assert.ok(lag(T(-30000), T(-60000, 1100))));
  test("negative → less negative does not fire", () => assert.equal(lag(T(-60000), T(-30000, 1100)), undefined));
  test("cash got worse but revenue fell: not 'not keeping up with sales'", () => assert.equal(lag(T(15000), T(-30000, 267)), undefined));
  test("comparable %: unchanged rule (gap > 20 pts)", () => {
    const f = lag(T(1000), T(1000, 1500));
    assert.ok(f);
    close(f.cashGrowth, 0);
    close(f.gap, 50);
  });
});

describe("diagnosis quarter choice", () => {
  test("latest complete → latest vs previous", () => {
    const p = diagnosisPair(quartersOf(sampleMonths()));
    assert.equal(p.mode, "normal");
    assert.deepEqual([p.prev.id, p.curr.id], ["2026-Q3", "2026-Q4"]);
    assert.equal(p.partial, null);
  });
  test("latest partial → the last two complete quarters", () => {
    const p = diagnosisPair(quartersOf(newMonth()));
    assert.equal(p.mode, "skip");
    assert.deepEqual([p.prev.id, p.curr.id], ["2026-Q3", "2026-Q4"]);
    assert.equal(p.partial.id, "2027-Q1");
  });
  test("latest partial and fewer than two complete → latest vs previous on monthly averages", () => {
    const months = sampleMonths().filter((m) => m.id >= "2026-07" && m.id <= "2026-10");
    const p = diagnosisPair(quartersOf(months));
    assert.equal(p.mode, "avg");
    assert.deepEqual([p.prev.id, p.curr.id], ["2026-Q3", "2026-Q4"]);
  });
  test("fewer than two quarters → null", () => {
    assert.equal(diagnosisPair(quartersOf(sampleMonths().slice(0, 3))), null);
    assert.equal(diagnosisPair([]), null);
  });
});

describe("rendered report", () => {
  test("example data: the diagnosis shows from → to instead of −274.5%", () => {
    for (const lang of ["en", "ar"]) {
      const d = renderDiagnosis(ctxOf(sampleMonths(), lang));
      assert.ok(!d.html.includes("274.5"), lang);
      assert.ok(d.html.includes("+31,000"), lang);
      assert.ok(d.html.includes("−54,100"), lang);
      const c = renderCash(ctxOf(sampleMonths(), lang));
      assert.ok(!c.includes("274.5"), lang);
    }
    assert.match(text(renderDiagnosis(ctxOf(sampleMonths(), "en")).html), /cash flow went from \+31,000 DH to −54,100 DH\./);
  });

  test("new month started: diagnosis keeps the last two complete quarters and says why", () => {
    const d = renderDiagnosis(ctxOf(newMonth(), "en"));
    assert.equal(d.title, "What changed: Q4 2026 vs Q3 2026");
    assert.equal(d.currId, "2026-Q4");
    assert.match(text(d.html), /Q1 2027 is not complete yet \(1 of 3 months with data\)/);
    // Same findings as with the full example data.
    assert.equal((d.html.match(/class="finding lvl-/g) || []).length, 5);
    // Links point to the diagnosed quarter, not the partial latest one.
    assert.ok(d.html.includes('data-goto="wf:afterAds:2026-Q4"'));
    assert.ok(d.html.includes('data-goto="cash:2026-Q4"'));
  });

  test("quarter table: partial tag and no fake revenue drop", () => {
    const html = renderQuarters(ctxOf(octOnly(), "en"));
    assert.match(text(html), /Q4 2026partial: 1\/3 months/);
    assert.ok(!html.includes("63.1"));
    assert.ok(html.includes("+10.6%"));
    assert.match(text(html), /A partial quarter is compared by its monthly average/);
    assert.ok(!renderQuarters(ctxOf(sampleMonths(), "en")).includes("partial"));
  });

  test("cash table: partial quarter growth on monthly averages, amounts per month on a flip", () => {
    const html = text(renderCash(ctxOf(octOnly(), "en")));
    assert.ok(!html.includes("63.1") && !html.includes("88.1"));
    assert.ok(html.includes("+10.6%"));
    const flip = text(renderCash(ctxOf([...sampleMonths(), month("2027-01", { revenue: 100000, cashIn: 90000, cashOut: 80000 })], "en")));
    // Q4 (3 months, −54,100) → Q1 2027 (1 month, +10,000): −18,033 per month → +10,000 per month.
    assert.ok(flip.includes("from −18,033 DH to +10,000 DH per month"), flip);
  });

  test("waterfall option label marks a partial quarter", () => {
    setLang("en");
    const q = quartersOf(octOnly())[3];
    assert.equal(quarterOptionLabel(q), "Q4 2026 (partial: 1/3 months)");
    assert.equal(quarterOptionLabel(quartersOf(sampleMonths())[3]), "Q4 2026");
    setLang("ar");
  });
});
