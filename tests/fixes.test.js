// Follow-up fixes: JSON import rejects negative/garbage numbers, cash findings need cash data,
// a 0-revenue quarter is reported (not "healthy"), "1 month imported".
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { importJSON, importCSV, load, ImportError, STORAGE_KEY } from "../src/storage.js";
import { compare, sumMonths, groupByQuarter, emptyMonth, hasCashData, reportQuarters } from "../src/calc.js";
import { sampleMonths } from "../src/sample.js";
import { renderDiagnosis, renderCash, renderQuarters, renderWaterfall, quarterOptionLabel, diagnosisPair } from "../src/ui/report.js";
import { STRINGS, t, setLang } from "../src/i18n.js";

const month = (id, vals) => ({ ...emptyMonth(id), ...vals });
const ctxOf = (months, lang = "en") => {
  setLang(lang);
  return { lang, currency: "MAD", months, quarters: groupByQuarter(months).filter((q) => q.totals.monthCount > 0) };
};
const text = (html) => html.replace(/<[^>]+>/g, "").replace(/&#39;/g, "'").replace(/\s+/g, " ");
const catchErr = (fn) => {
  try {
    fn();
  } catch (e) {
    return e;
  }
  return assert.fail("expected a throw");
};

describe("JSON import rejects bad numbers, like CSV", () => {
  test("negative number → badCell with month, column, value", () => {
    const e = catchErr(() => importJSON(JSON.stringify({ months: [{ id: "2026-03", revenue: 1000, ads: -500 }] })));
    assert.ok(e instanceof ImportError);
    assert.equal(e.code, "badCell");
    assert.deepEqual(e.details, { month: "2026-03", column: "ads", value: "-500" });
  });
  test("non-numeric string, boolean and object → badCell", () => {
    for (const bad of ["abc", true, { x: 1 }, "-5"]) {
      const e = catchErr(() => importJSON(JSON.stringify([{ id: "2026-03", tax: bad }])));
      assert.equal(e.code, "badCell", JSON.stringify(bad));
      assert.equal(e.details.column, "tax");
      assert.equal(typeof e.details.value, "string");
    }
  });
  test("valid values still import (numbers, numeric strings, empty, null)", () => {
    const st = importJSON(JSON.stringify([{ id: "2026-03", revenue: "12 000", ads: 0, tax: "", tools: null }]));
    assert.equal(st.months[0].revenue, 12000);
    assert.equal(st.months[0].ads, 0);
    assert.equal(st.months[0].tax, null);
    assert.equal(st.months[0].tools, null);
  });
  test("JSON and CSV agree on a negative cell", () => {
    assert.equal(catchErr(() => importCSV("month,ads\n2026-03,-500\n")).code, "badCell");
    assert.equal(catchErr(() => importJSON('[{"id":"2026-03","ads":-500}]')).code, "badCell");
  });
  test("localStorage load stays lenient (bad value → null, nothing thrown)", () => {
    const store = new Map([[STORAGE_KEY, JSON.stringify({ months: [{ id: "2026-03", revenue: 5, ads: -500 }] })]]);
    const st = load({ getItem: (k) => store.get(k) ?? null });
    assert.equal(st.months[0].revenue, 5);
    assert.equal(st.months[0].ads, null);
  });
  test("the JSON error message names the month and the field", () => {
    setLang("en");
    assert.equal(t("err.cellJson", { month: "March 2026", column: "Ad spend", value: "-500" }), "March 2026, Ad spend: “-500” is not a number 0 or more.");
    setLang("ar");
    assert.ok(t("err.cellJson", { month: "مارس 2026", column: "الأدز", value: "-500" }).includes("-500"));
  });
});

describe("cash findings need cash data", () => {
  const base = { revenue: 1000, productCost: 300, ads: 200, shipping: 100, tools: 20, expenses: 50, tax: 10, monthCount: 3 };
  const T = (vals) => ({ ...sumMonths([]), ...base, ...vals });

  test("hasCashData", () => {
    assert.equal(hasCashData(T({})), false);
    assert.equal(hasCashData(T({ cashIn: 1 })), true);
    assert.equal(hasCashData(T({ cashOut: 1 })), true);
    assert.equal(hasCashData(undefined), false);
  });
  test("a shop that never types cash gets no cash findings", () => {
    const f = compare(T({}), T({ revenue: 2000 }));
    assert.ok(!f.some((x) => ["cashLagging", "lowCollection", "cashNegative"].includes(x.type)), JSON.stringify(f));
  });
  test("current period without cash: no 'cash −100%' and no '0% collected'", () => {
    const f = compare(T({ cashIn: 900, cashOut: 700 }), T({ revenue: 1200 }));
    assert.equal(f.find((x) => x.type === "cashLagging"), undefined);
    assert.equal(f.find((x) => x.type === "lowCollection"), undefined);
  });
  test("cash out typed but no cash in: 0% collection is real and still reported", () => {
    const f = compare(T({ cashIn: 900, cashOut: 700 }), T({ cashOut: 100 }));
    assert.ok(f.find((x) => x.type === "lowCollection"));
    assert.ok(f.find((x) => x.type === "cashNegative"));
  });

  test("UI: a new month with only revenue typed (monthly-average mode)", () => {
    // Q3 complete + October with revenue only → Q4 partial, fewer than 2 complete quarters.
    const months = [...sampleMonths().filter((m) => m.id >= "2026-07" && m.id <= "2026-09"), month("2026-10", { revenue: 100000 })];
    const d = text(renderDiagnosis(ctxOf(months)).html);
    assert.ok(!d.includes("−100.0%"), d);
    assert.ok(!d.includes("0.0% of your revenue"), d);
    const c = text(renderCash(ctxOf(months)));
    assert.ok(!c.includes("−100.0%") && !c.includes("0.0%low"), c);
  });
});

describe("a quarter with 0 revenue is reported, not 'healthy'", () => {
  const zeroQ = () => [
    ...sampleMonths().filter((m) => m.id <= "2026-09"),
    month("2026-10", { revenue: 0, productCost: 0, ads: 15000, expenses: 6000, cashOut: 21000 }),
    month("2026-11", { revenue: 0, ads: 12000, cashOut: 12000 }),
    month("2026-12", { revenue: 0, tools: 2000, cashOut: 2000 }),
  ];
  test("compare adds a noRevenue warning with the costs", () => {
    const qs = groupByQuarter(zeroQ());
    const f = compare(qs[2].totals, qs[3].totals);
    const nr = f.find((x) => x.type === "noRevenue");
    assert.ok(nr);
    assert.equal(nr.level, "warning");
    assert.equal(nr.costs, 35000);
  });
  test("not raised for an empty totals object", () => {
    assert.equal(compare(sumMonths([]), sumMonths([])).length, 0);
  });
  test("diagnosis shows it with a link to the revenue row", () => {
    for (const lang of ["en", "ar"]) {
      const d = renderDiagnosis(ctxOf(zeroQ(), lang));
      assert.ok(!d.html.includes("is-healthy"), lang);
      assert.ok(d.html.includes('data-goto="grid:revenue"'), lang);
      assert.ok(d.html.includes("35,000"), lang);
    }
    assert.match(text(renderDiagnosis(ctxOf(zeroQ(), "en")).html), /Revenue this quarter is 0, so margins can't be computed\. Costs this quarter: 35,000 DH\./);
  });
});

describe("strings", () => {
  test("every new key exists in both languages", () => {
    for (const k of ["toast.importedOne", "err.cellJson", "diag.noRevenue", "hint.noRevenue"]) {
      assert.ok(STRINGS.ar[k] && STRINGS.en[k], k);
    }
    assert.equal(STRINGS.en["toast.importedOne"], "1 month imported (replaced your previous numbers).");
  });
});

describe("a quarter with costs but no revenue entered stays visible", () => {
  // Example data where the owner typed Q2's costs and cash but not its revenue.
  const noRevQ2 = () => sampleMonths().map((m) => (m.id >= "2026-04" && m.id <= "2026-06" ? { ...m, revenue: null } : m));
  const ctx = (months, lang = "en") => {
    setLang(lang);
    return { lang, currency: "MAD", months, quarters: reportQuarters(months) };
  };

  test("reportQuarters keeps it and still drops completely empty quarters", () => {
    assert.deepEqual(reportQuarters(noRevQ2()).map((q) => q.id), ["2026-Q1", "2026-Q2", "2026-Q3", "2026-Q4"]);
    assert.deepEqual(reportQuarters([...sampleMonths(), emptyMonth("2027-01")]).length, 4);
    assert.deepEqual(reportQuarters([]), []);
  });
  test("tables show it with a tag, its costs and cash, and no made-up growth", () => {
    const q = text(renderQuarters(ctx(noRevQ2())));
    assert.match(q, /Q2 2026revenue not entered/);
    assert.ok(!q.includes("−100.0%"), q);
    const c = text(renderCash(ctx(noRevQ2())));
    assert.match(c, /Q2 2026revenue not entered−179,750 DH\+27,700 DH———/);
    assert.ok(text(renderQuarters(ctx(noRevQ2(), "ar"))).includes(STRINGS.ar["q.noRevenueTag"]));
  });
  test("the diagnosis never compares it", () => {
    const pair = diagnosisPair(reportQuarters(noRevQ2()));
    assert.deepEqual([pair.prev.id, pair.curr.id], ["2026-Q3", "2026-Q4"]);
    // Costs typed for a new quarter, revenue not yet: same diagnosis as before, not "healthy".
    const started = [...sampleMonths(), month("2027-01", { ads: 9000 })];
    const p2 = diagnosisPair(reportQuarters(started));
    assert.deepEqual([p2.prev.id, p2.curr.id], ["2026-Q3", "2026-Q4"]);
    assert.ok(!renderDiagnosis(ctx(started)).html.includes("is-healthy"));
  });
});

describe("printed waterfall names its quarter", () => {
  test("the label is in the markup, in both languages", () => {
    for (const lang of ["en", "ar"]) {
      setLang(lang);
      const quarters = reportQuarters(sampleMonths());
      const html = renderWaterfall({ lang, currency: "MAD", months: sampleMonths(), quarters }, quarters[3], false);
      assert.ok(html.startsWith(`<p class="wf-print-period">${quarterOptionLabel(quarters[3])}</p>`), lang);
    }
    setLang("ar");
  });
});
