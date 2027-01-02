// Every currency in every language: amounts, sentences, typing, pasting, and the three file formats.
import { test, describe, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CURRENCIES, arabicWord, formatMoney } from "../src/format.js";
import { STRINGS, LANGUAGES, setLang, isArabic, t, columnTitles, columnLabels } from "../src/i18n.js";
import { CURRENCY_CODES, UNITS, parseNumber, normalizeState, mergeStates, defaultState, exportJSON, importJSON, importCSV, importRows, save, load } from "../src/storage.js";
import { readCell, parseCell, cleanTyped, cleanPasted, typedUnit, rawValue, displayValue, buildGrid } from "../src/ui/grid.js";
import { buildQuickForm, buildMonthForm } from "../src/ui/month.js";
import { hundredText, hundredPlain, renderResult, renderVerdictLine, renderWaterfall } from "../src/ui/report.js";
import { writeXlsx, readXlsx } from "../src/xlsx.js";
import { FIELD_KEYS, emptyMonth, reportQuarters } from "../src/calc.js";
import { sampleMonths } from "../src/sample.js";

const NB = "\u00a0";
const GULF = ["SAR", "AED", "QAR", "KWD", "BHD", "OMR"];
const THREE = ["KWD", "BHD", "OMR"];
const WORDS = { MAD: "درهم", AED: "درهم", SAR: "ريال", QAR: "ريال", OMR: "ريال", KWD: "دينار", BHD: "دينار" };
const SHORT = { SAR: "ر.س", AED: "د.إ", QAR: "ر.ق", KWD: "د.ك", BHD: "د.ب", OMR: "ر.ع" };
const LANGS = Object.keys(LANGUAGES);
const text = (html) => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");
const memory = () => {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
};
afterEach(() => setLang("ar"));

describe("one list", () => {
  test("nine currencies, the dirham first and by default", () => {
    assert.deepEqual([...CURRENCY_CODES], ["MAD", "USD", "EUR", ...GULF]);
    assert.equal(defaultState().currency, "MAD");
    for (const c of CURRENCY_CODES) assert.equal(CURRENCIES[c].decimals, THREE.includes(c) ? 3 : 2, c);
  });
  test("the page holds no list of its own", () => {
    const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
    assert.doesNotMatch(html, /<option value="[A-Z]{3}"/);
    assert.match(html, /<select id="currency-select"/);
  });
  test("a name for the menu and one for sentences, in every language, all different", () => {
    for (const lang of LANGS) for (const kind of ["menu", "cur"]) {
      const names = CURRENCY_CODES.map((c) => STRINGS[lang][`${kind}.${c}`]);
      assert.ok(names.every(Boolean), `${lang} ${kind}`);
      assert.equal(new Set(names).size, 9, `${lang} ${kind}`);
    }
  });
  test("the new riyal sign is used nowhere", () => {
    for (const c of CURRENCY_CODES) assert.doesNotMatch(JSON.stringify(CURRENCIES[c]), /[\u20c0-\u20cf\ufdfc]/, c);
  });
});

test("MAD, USD and EUR are written as before", () => {
  for (const lang of ["ar", "arb", "en"]) {
    assert.equal(formatMoney(12500, "MAD", lang), "12,500 DH");
    assert.equal(formatMoney(12500, "USD", lang), "$12,500");
    assert.equal(formatMoney(12500, "EUR", lang), "12,500 €");
  }
  for (const [c, hundred, kept] of [["MAD", "100 درهم", "21.9 درهم"], ["USD", "100 $", "$21.9"], ["EUR", "100 €", "21.9 €"]]) {
    assert.equal(text(hundredText({ lang: "ar", currency: c })), hundred);
    assert.ok(text(renderVerdictLine({ lang: "ar", currency: c }, 21.9)).trim().endsWith(kept), c);
  }
});

for (const lang of LANGS) {
  describe(`amounts and sentences: ${lang}`, () => {
    for (const currency of CURRENCY_CODES) {
      test(currency, () => {
        setLang(lang);
        const months = sampleMonths();
        const ctx = { lang, currency, months, quarters: reportQuarters(months) };
        const sign = CURRENCIES[currency].symbol;
        if (GULF.includes(currency)) {
          assert.equal(sign, currency);
          assert.equal(formatMoney(12500, currency, lang), lang === "fr" ? `12${NB}500${NB}${currency}` : `12,500 ${currency}`);
          assert.equal(formatMoney(-50, currency, lang), `\u221250${lang === "fr" ? NB : " "}${currency}`);
        }
        const result = text(renderResult(ctx, 3));
        const wf = text(renderWaterfall(ctx, ctx.quarters[3], false));
        const unit = (isArabic(lang) && arabicWord(currency)) || sign;
        if (isArabic(lang) && WORDS[currency]) {
          assert.equal(unit, WORDS[currency]);
          for (const s of [result, wf]) assert.ok(s.includes(`100 ${unit}`) && s.includes(`21.9 ${unit}`), s.slice(0, 200));
        } else {
          for (const s of [result, wf, text(hundredText(ctx)), hundredPlain(ctx)]) assert.ok(/\$100|100[ \u00a0]\S/.test(s) && s.includes(unit));
        }
        // Each screen names this currency and no other.
        const html = result + wf + hundredPlain(ctx) + t("app.promise", { hundred: hundredPlain(ctx) }) + t("wf.subtitle", { unit: CURRENCIES[currency].word });
        for (const c of CURRENCY_CODES) {
          const other = CURRENCIES[c];
          if (other.symbol !== sign) assert.ok(!html.includes(other.symbol), `${currency} shows ${other.symbol}`);
          if (other.word !== CURRENCIES[currency].word) assert.ok(!html.includes(other.word), `${currency} says ${other.word}`);
        }
        assert.doesNotMatch(html, /undefined|NaN|\{\w+\}/);
      });
    }
  });
}

describe("typing", () => {
  /** Type key by key, as filterInput in app.js does. */
  const type = (string) => {
    let box = "";
    let unit = { keys: "", text: "" };
    let refused = false;
    for (const key of string) {
      const clean = cleanTyped(box + key);
      box = clean.text;
      const { keys, whole } = typedUnit(unit.keys, key);
      unit = unit.keys && keys.length > key.trim().length ? { ...unit, keys } : { keys, text: box };
      if (whole) box = unit.text;
      refused = whole ? false : refused || clean.dropped;
    }
    return { box: box.trim(), refused };
  };
  test("a number followed or preceded by any way of writing a currency", () => {
    for (const unit of UNITS) for (const [n, value] of [["12,000", 12000], ["12.5", 12.5], ["1.234", 1.23], ["7", 7]]) {
      for (const s of [`${n} ${unit}`, `${n}${unit}`, `${unit} ${n}`, `${n} ${unit.toUpperCase()}`]) {
        const { box, refused } = type(s);
        assert.equal(parseCell(box, "ads"), value, `"${s}" → "${box}"`);
        assert.equal(refused, false, s);
      }
    }
    assert.equal(parseCell(type("12.5 ر.س.").box, "ads"), 12.5);
  });
  test("a letter that is no currency is still refused, and a stray one never moves the decimal mark", () => {
    assert.deepEqual(type("12k"), { box: "12", refused: true });
    assert.deepEqual(type("12x"), { box: "12", refused: true });
    assert.equal(type("12ر.5").box, "12.5");
    assert.equal(type("12د.5").box, "12.5");
  });
});

describe("pasting and importing", () => {
  const units = CURRENCY_CODES.flatMap((c) => [[c, c], [c, CURRENCIES[c].symbol], [c, CURRENCIES[c].word], ...(SHORT[c] ? [[c, SHORT[c]], [c, `${SHORT[c]}.`]] : [])]);
  for (const [code, unit] of units) {
    test(`${code}: "${unit}"`, () => {
      for (const s of [`12,000 ${unit}`, `12,000${NB}${unit}`, `${unit} 12,000`, `12 000${unit.toLowerCase()}`, `١٢٬٠٠٠ ${unit}`, `\u200f12,000.00 ${unit}\u200f`]) {
        assert.equal(parseNumber(s), 12000, s);
        assert.equal(parseCell(cleanPasted(s), "ads", code), 12000, s);
      }
      assert.equal(parseNumber(`12.000 ${unit}`), 12);
      assert.equal(parseNumber(`12,5 ${unit}`), 12.5);
      assert.equal(parseNumber(unit), null);
      assert.equal(importCSV(`month;ads\n2026-01;12,000 ${unit}\n`)[0].ads, 12000);
      assert.equal(importJSON(JSON.stringify([{ id: "2026-01", ads: `${unit} 12.5` }])).months[0].ads, 12.5);
      assert.equal(importRows([{ cells: ["month", "ads"], line: 1 }, { cells: ["2026-01", `12.5 ${unit}`], line: 2 }])[0].ads, 12.5);
    });
  }
  test("what is not a currency is still flagged, and never joined to the number", () => {
    for (const s of ["12 SAX", "12 ر", "12 SAR 50", "12.5 KWD 500", "12 ر.س 50", "-5 SAR", "12/5 KWD", "SAR SAR 5"]) assert.equal(parseCell(cleanPasted(s), "ads"), undefined, s);
    assert.throws(() => importCSV("month;ads\n2026-01;12 SAR 50\n"), { code: "badCell" });
    assert.equal(parseNumber("-12 SAR"), -12);
  });
  test("numbers alone are read as before", () => {
    for (const [s, n] of [["12,000", 12000], ["12.000", 12], ["12,5", 12.5], ["0,125", 0.125], ["12,345", 12345], ["1.234.567", 1234567], ["1,23.5", undefined], ["", null]]) assert.equal(parseNumber(s), n, s);
  });
  test("a very long cell is read or refused at once", () => {
    const start = Date.now();
    for (const s of ["DH", "ر.س", "د.", " ", "SA"]) for (const end of ["", "x"]) parseNumber(s.repeat(300000) + end);
    assert.ok(Date.now() - start < 2000);
  });
});

describe("three decimals", () => {
  test("kept for KWD, BHD and OMR only", () => {
    for (const c of CURRENCY_CODES) {
      const n = THREE.includes(c) ? 12.345 : 12.35;
      assert.deepEqual(readCell("12.345", "ads", c), { value: n }, c);
      assert.equal(parseCell("12.3456", "ads", c), THREE.includes(c) ? 12.346 : 12.35, c);
      assert.equal(parseCell("1.0005", "ads", c), THREE.includes(c) ? 1.001 : 1, c);
      assert.equal(displayValue(12.345, c), String(n), c);
      assert.equal(displayValue(1234.5, c), "1,234.5", c);
      assert.deepEqual(readCell("2.5", "orders", c), { error: "whole" }, c);
    }
  });
  test("the box keeps the whole number, whatever the currency: looking at it changes nothing", () => {
    for (const lang of LANGS) {
      setLang(lang);
      assert.equal(rawValue(12.345), "12.345", lang);
      for (const c of THREE) assert.equal(parseCell(rawValue(12.345), "ads", c), 12.345, lang);
    }
    setLang("fr");
    assert.equal(displayValue(1234.567, "KWD"), `1${NB}234,567`);
  });
  test("the three forms show them", () => {
    const month = { ...emptyMonth("2026-01"), ads: 12.345 };
    for (const c of CURRENCY_CODES) {
      const shown = `value="${THREE.includes(c) ? "12.345" : "12.35"}"`;
      assert.ok(buildGrid({ months: [month], currency: c, groups: { pnl: true }, invalid: new Map() }).includes(shown), c);
      const form = buildMonthForm({ month, currency: c, invalid: new Map(), codOpen: false, prevId: "2025-12" });
      assert.ok(form.includes(shown) && form.includes(`>${CURRENCIES[c].symbol}</span>`), c);
      assert.ok(buildQuickForm({ currency: c, monthId: "2026-01", monthIds: ["2026-01"], values: { ads: "12.345" }, example: month }).includes(shown), c);
    }
  });
});

describe("saved data and files", () => {
  const months = [{ ...emptyMonth("2026-01"), revenue: 1234.567, ads: 12.345, orders: 7 }];
  test("changing the currency never changes a saved number", () => {
    const storage = memory();
    save({ version: 1, lang: "ar", currency: "KWD", months }, storage);
    for (const currency of [...CURRENCY_CODES, ...CURRENCY_CODES].reverse()) {
      const state = load(storage);
      assert.deepEqual(state.months, months, currency);
      save({ ...state, currency }, storage);
      assert.equal(load(storage).currency, currency);
    }
    assert.deepEqual(load(storage).months, months);
  });
  for (const lang of LANGS) {
    test(`JSON, Excel and CSV, every currency: ${lang}`, async () => {
      setLang(lang);
      for (const currency of CURRENCY_CODES) {
        const state = { version: 1, lang, currency, months };
        assert.deepEqual(importJSON(exportJSON(state)), state, currency);
        const { decimals } = CURRENCIES[currency];
        const file = writeXlsx({ sheet: "x", rtl: isArabic(), header: columnTitles(FIELD_KEYS), decimals, rows: months.map((m) => ({ month: m.id, values: FIELD_KEYS.map((k) => m[k]) })) });
        const rows = await readXlsx(file);
        assert.deepEqual(importRows(rows, columnLabels(FIELD_KEYS)), months, currency);
        // Excel shows, and saves as CSV, as many decimals as the currency has.
        assert.match(new TextDecoder().decode(file), decimals === 3 ? /<c r="D2" s="5"><v>12\.345</ : /<c r="D2" s="4"><v>12\.345</, currency);
        const csv = rows.map((r) => r.cells.map((c) => (c === "" ? "" : `"${c}${typeof c === "number" && c !== 7 ? ` ${currency}` : ""}"`)).join(";")).join("\n");
        assert.deepEqual(importCSV(csv, columnLabels(FIELD_KEYS)), months, currency);
      }
    });
  }
  test("old data and old files still open", () => {
    for (const currency of ["MAD", "USD", "EUR"]) assert.equal(normalizeState({ version: 1, lang: "en", currency, months }, true).currency, currency);
    assert.equal(normalizeState({ months }, true).currency, "MAD");
    for (const currency of ["XYZ", "toString", "sar", 5, null]) assert.equal(normalizeState({ currency, months }, true).currency, "MAD");
  });
  test("two tabs: the currency of one and the numbers of the other are both kept", () => {
    const base = { version: 1, lang: "ar", currency: "MAD", months };
    const mine = { ...base, months: [{ ...months[0], ads: 99.125 }] };
    for (const currency of GULF) {
      const both = mergeStates(base, mine, { ...base, currency });
      assert.equal(both.currency, currency);
      assert.equal(both.months[0].ads, 99.125);
      assert.equal(both.months[0].revenue, 1234.567);
    }
  });
});
