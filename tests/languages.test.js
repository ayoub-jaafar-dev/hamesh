// The four languages: same keys and placeholders, clean text, and numbers written the local way.
import { test, describe, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STRINGS, LANGUAGES, setLang, getLang, isArabic, t, tHtml, monthLabel, quarterLabel } from "../src/i18n.js";
import { LANGS, CURRENCY_CODES, normalizeState } from "../src/storage.js";
import { formatMoney, formatNumber, formatPct, formatDelta, formatGrowth, formatPts } from "../src/format.js";
import { bdi, renderResult, renderDiagnosis, renderWaterfall, renderQuarters, renderCash } from "../src/ui/report.js";
import { buildGrid, parseCell, displayValue, rawValue } from "../src/ui/grid.js";
import { buildQuickForm, buildMonthForm, buildMonthPicker, renderMonthLive } from "../src/ui/month.js";
import { reportQuarters, emptyMonth } from "../src/calc.js";
import { sampleMonths } from "../src/sample.js";

/** Arabic sentences that name an amount ("100 درهم") where the other languages name none. */
const ARABIC_AMOUNT = ["app.promise", "wf.subtitle"];
const marks = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
const NB = "\u00a0";
afterEach(() => setLang("ar"));

test("the menu, the saved state and the strings know the same languages", () => {
  assert.deepEqual([...LANGS], Object.keys(LANGUAGES));
  assert.deepEqual(Object.keys(STRINGS).sort(), Object.keys(LANGUAGES).sort());
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  for (const [k, l] of Object.entries(LANGUAGES)) assert.ok(html.includes(`<option value="${k}" lang="${l.tag}">${l.name}</option>`), k);
  for (const lang of LANGS) assert.equal(normalizeState({ lang, months: [] }).lang, lang);
  assert.equal(normalizeState({ lang: "toString", months: [] }).lang, "ar");
  setLang("constructor");
  assert.equal(getLang(), "ar");
});

for (const lang of Object.keys(LANGUAGES)) {
  describe(lang, () => {
    const S = STRINGS[lang];
    const keys = Object.keys(STRINGS.en).sort();
    test("same keys, nothing empty, 12 different months", () => {
      assert.deepEqual(Object.keys(S).sort(), keys);
      for (const k of keys) assert.ok(S[k].length > 0, k);
      assert.equal(new Set(S.months).size, 12);
    });
    test("same placeholders as Darija", () => {
      for (const k of Object.keys(STRINGS.en)) if (k !== "months" && !ARABIC_AMOUNT.includes(k)) assert.equal(marks(S[k]), marks(STRINGS.ar[k]), k);
    });
    test("no stray spaces, no HTML, no Arabic-Indic digits", () => {
      for (const k of keys) {
        const s = [S[k]].flat().join("|");
        assert.doesNotMatch(s, /[ \u00a0]{2}|<\w|[\u0660-\u0669]/, k);
        if (k !== "unit.perMonth") assert.equal(s, s.trim(), k);
      }
    });
    test("every screen renders without a hole", () => {
      setLang(lang);
      for (const currency of CURRENCY_CODES) {
        for (const months of [sampleMonths(), sampleMonths().slice(0, 1), sampleMonths().slice(0, 7), [{ ...emptyMonth("2026-01"), revenue: 100, ads: 900 }]]) {
          const ctx = { lang, currency, months, quarters: reportQuarters(months) };
          const form = { month: months[0], currency, invalid: new Map(), codOpen: true, prevId: "2025-12" };
          const html = [renderResult(ctx, 3), renderDiagnosis(ctx).title, renderDiagnosis(ctx).html, renderWaterfall(ctx, ctx.quarters[0], false),
            renderQuarters(ctx), renderCash(ctx), renderMonthLive(ctx, months[0]), buildMonthForm(form), buildMonthPicker(months, months[0].id),
            buildGrid({ months, currency, groups: { pnl: true, cash: true, funnel: true }, invalid: new Map() }),
            buildQuickForm({ currency, monthId: "2026-01", monthIds: ["2026-01"], values: {}, example: months[0] })].join("");
          assert.doesNotMatch(html, /undefined|NaN|\[object|\{\w+\}|>(?:[a-z]+\.)+[a-zA-Z]+</);
        }
      }
    });
  });
}

describe("numbers in French", () => {
  test("12 500 DH, 21,9 %, symbol after the amount", () => {
    setLang("fr");
    assert.equal(formatNumber(1234567.89, 2), `1${NB}234${NB}567,89`);
    assert.equal(formatMoney(12500, "MAD", "fr"), `12${NB}500${NB}DH`);
    assert.equal(formatMoney(-12500, "USD", "fr"), `\u221212${NB}500${NB}$`);
    assert.equal(formatPct(21.94), `21,9${NB}%`);
    assert.equal(formatGrowth(17.7), `+17,7${NB}%`);
    assert.equal(formatDelta(-2.34), "\u22122,3");
    assert.equal(formatPts(2.34), "+2,3 pts");
  });
  test("other languages keep 12,500 and 21.9%", () => {
    for (const lang of ["ar", "arb", "en"]) {
      setLang(lang);
      assert.equal(formatNumber(12500.5, 1), "12,500.5", lang);
      assert.equal(formatPct(21.94), "21.9%", lang);
      assert.equal(formatMoney(12500, "USD", lang), "$12,500", lang);
    }
  });
  test("the currency stands on the right side of the box", () => {
    const box = (lang) => {
      setLang(lang);
      return buildQuickForm({ currency: "USD", monthId: "2026-01", monthIds: ["2026-01"], values: {}, example: {} });
    };
    assert.match(box("fr"), /<input[^>]*><span class="unit-tag"/);
    assert.match(box("en"), /<span class="unit-tag"[^>]*>\$<\/span><input/);
  });
  test("a number shown in French is read back as the same number", () => {
    setLang("fr");
    for (const n of [0, 5, 0.12, 12.5, 12500, 1234567.89, 999999999]) {
      for (const shown of [displayValue(n), rawValue(n)]) assert.equal(parseCell(shown, "ads"), n, shown);
    }
    assert.equal(rawValue(12500.5), "12500,5");
    assert.equal(rawValue(3.125), "3.125"); // imported: never "3,125", which reads 3125
  });
});

test("labels", () => {
  assert.equal(monthLabel("2026-08", "fr"), "août 2026");
  assert.equal(monthLabel("2026-08", "arb"), "غشت 2026");
  for (const lang of LANGS) assert.match(quarterLabel("2026-Q2", lang), /2.*2026/, lang);
  assert.match(tHtml("hint.ads", {}, "arb"), /<bdi lang="en">CPA<\/bdi>/);
  assert.match(t("quarter.label", { q: 2, year: 2026 }, "fr"), /T2/);
});

test("only a very long figure may wrap: a normal amount stays on one line", () => {
  assert.doesNotMatch(bdi("\u2212999,999,999 DH"), /is-long/);
  assert.match(bdi("\u22129,999,999,999,900 DH"), /is-long/);
});
