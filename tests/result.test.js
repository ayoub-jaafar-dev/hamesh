// The result view: the "out of 100" strip, the periods offered, the month form, string parity.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderDiagnosis, renderCut, renderResult, renderVerdictLine, periodOptions } from "../src/ui/report.js";
import { buildQuickForm, buildMonthForm, buildMonthPicker, QUICK_FIELDS } from "../src/ui/month.js";
import { emptyMonth, reportQuarters, sumMonths } from "../src/calc.js";
import { sampleMonths } from "../src/sample.js";
import { STRINGS, setLang } from "../src/i18n.js";

const month = (id, o) => ({ ...emptyMonth(id), ...o });
const ctx = (months, lang = "en", currency = "MAD") => {
  setLang(lang);
  return { lang, currency, months, quarters: reportQuarters(months) };
};
const text = (html) => html.replace(/<[^>]*>/g, "").replace(/\u00a0/g, " ").replace(/\s+/g, " ");

describe("the 100 strip", () => {
  test("profit: green piece first, biggest cost marked once, zero costs left out", () => {
    const m = [month("2026-01", { revenue: 1000, productCost: 400, ads: 300 })];
    const c = renderCut(ctx(m), sumMonths(m));
    assert.equal(c.net, 30);
    assert.match(c.strip, /^<div class="cut" aria-hidden="true"><div class="seg-cut is-yours"/);
    assert.equal((c.strip.match(/is-biggest/g) || []).length, 1);
    assert.ok(!c.strip.includes('data-line="tax"') && !c.strip.includes("cut-over"));
  });
  test("loss: no green piece, the part past 100 is marked, the verdict says lose", () => {
    const m = [month("2026-01", { revenue: 1000, productCost: 800, ads: 450 })];
    const c = renderCut(ctx(m), sumMonths(m));
    assert.ok(!c.strip.includes("is-yours"));
    assert.match(c.strip, /cut-over" style="inline-size:20\.00%"/);
    assert.match(text(renderVerdictLine(ctx(m), c.net)), /you lose 25\.0 DH/);
  });
  test("break-even and no revenue", () => {
    const even = [month("2026-01", { revenue: 100, productCost: 100 })];
    assert.ok(!renderCut(ctx(even), sumMonths(even)).strip.includes("cut-over"));
    const none = [month("2026-01", { revenue: 0, ads: 50 })];
    assert.equal(renderCut(ctx(none), sumMonths(none)), null);
    assert.match(text(renderResult(ctx(none), 3)), /Revenue for these months is 0/);
  });
  test("example shop, both languages and currencies", () => {
    assert.match(text(renderResult(ctx(sampleMonths()), 3)), /you keep 21\.9 DH/);
    assert.match(text(renderResult(ctx(sampleMonths(), "en", "USD"), 3)), /Out of every \$100 you sell, you keep \$21\.9/);
    assert.match(text(renderResult(ctx(sampleMonths(), "ar"), 3)), /من كل 100 درهم كتبيع، كيبقى ليك 21\.9 درهم/);
    setLang("ar");
  });
});

describe("periods", () => {
  test("a longer period is offered only when it adds months with data", () => {
    assert.deepEqual(periodOptions(sampleMonths()), [3, 6, 12]);
    assert.deepEqual(periodOptions(sampleMonths().slice(0, 5)), [3, 6]);
    assert.deepEqual(periodOptions(sampleMonths().slice(0, 1)), [3]);
    assert.deepEqual(periodOptions([]), []);
  });
});

describe("forms", () => {
  test("typed values are escaped", () => {
    const evil = '"><img src=x>';
    const q = buildQuickForm({ currency: "MAD", monthId: "2026-01", monthIds: ["2026-01"], values: { revenue: evil }, example: emptyMonth("2026-01") });
    const f = buildMonthForm({ month: emptyMonth("2026-01"), currency: "MAD", invalid: new Map([["cell-2026-01-ads", evil]]), codOpen: false });
    assert.ok(!q.includes("<img") && !f.includes("<img"));
  });
  test("5 questions; the picker offers the month after and the month before", () => {
    assert.equal(QUICK_FIELDS.length, 5);
    setLang("en");
    const p = text(buildMonthPicker(sampleMonths(), "2026-12"));
    assert.ok(p.includes("Add January 2027") && p.includes("Add December 2025"));
    setLang("ar");
  });
});

test("the light page colour app.js checks for is the one in styles.css", () => {
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const hex = css.match(/--bg: #([0-9A-F]{6})/i)[1];
  const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ");
  assert.ok(app.includes(`const LIGHT_BG = "rgb(${rgb})"`));
});

test("the headline written in index.html is the Darija string", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.ok(html.includes(`data-i18n="empty.title">${STRINGS.ar["empty.title"]}<`));
  assert.ok(html.includes(`data-i18n="empty.intro">${STRINGS.ar["empty.intro"].replace("{hundred}", STRINGS.ar["wf.hundredMAD"])}<`));
});

test("with too few months: progress, and a tip about the biggest cost", () => {
  const one = [month("2026-01", { revenue: 1000, productCost: 200, ads: 400 })];
  const d = text(renderDiagnosis(ctx(one)).html);
  assert.match(d, /You have 1 of 6 months/);
  assert.match(d, /your biggest cost, Ad spend: Check CPA/);
  setLang("ar");
});

test("every English string exists in Darija, and no key is empty", () => {
  for (const k of Object.keys(STRINGS.en)) assert.ok(STRINGS.ar[k]?.length, k);
});
