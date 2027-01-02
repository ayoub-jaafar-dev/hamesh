// A currency in the middle of a number is an error, and a number with two meanings gets a question.
import { test, describe, afterEach } from "node:test";
import assert from "node:assert/strict";
import * as grid from "../src/ui/grid.js";
import { buildQuickForm, buildMonthForm } from "../src/ui/month.js";
import { STRINGS, LANGUAGES, setLang, t } from "../src/i18n.js";
import { CURRENCY_CODES, UNITS, importCSV, importJSON, parseNumber } from "../src/storage.js";
import { emptyMonth } from "../src/calc.js";

const { parseCell, readCell, cleanTyped, cleanPasted, rawValue, displayValue, buildGrid } = grid;
const NB = "\u00a0";
const LANGS = Object.keys(LANGUAGES);
const THREE = ["KWD", "BHD", "OMR"];
const paste = (s, currency) => parseCell(cleanPasted(s), "ads", currency);
const text = (html) => html.replace(/<[^>]+>/g, "");
afterEach(() => setLang("ar"));

describe("a currency in the middle", () => {
  test("pasted: flagged for every currency, never joined to the number", () => {
    for (const s of ["12 DH 50", "12DH50", "12$50", "12€50", "12 MAD 50", "12 درهم 50", "12 dhs 50", "1,200 DH 50", "12 USD 50", "DH 12 DH 50"]) {
      for (const c of CURRENCY_CODES) assert.equal(paste(s, c), undefined, `${s} (${c})`);
    }
    for (const u of UNITS) assert.equal(paste(`12 ${u} 50`, "MAD"), undefined, u);
  });
  test("before or after the number it still works", () => {
    for (const [s, n] of [["1 200 DH", 1200], ["DH 300", 300], ["12.50 DH", 12.5], ["$12.5", 12.5], ["12 €", 12], ["1200 درهم", 1200], ["MAD 1,200", 1200], ["12 DHS", 12]]) assert.equal(paste(s, "MAD"), n, s);
  });

  /** Type key by key, with the same functions as filterInput in app.js. */
  const type = (string) => {
    let box = { text: "" };
    let unit = { keys: "", text: "", caret: 0, whole: false };
    for (const key of string) {
      const clean = cleanTyped(box.text + key).text;
      unit = grid.typeUnit(unit, key, clean, clean.length);
      box = { text: unit.box?.text ?? clean };
    }
    return box.text;
  };
  test("typed by hand: the same", () => {
    for (const s of ["12 DH 50", "12DH50", "12$50", "12€50", "12 SAR 50", "12.5 ر.س 50", "12 درهم 50"]) assert.equal(parseCell(type(s), "ads"), undefined, `${s} → ${type(s)}`);
    for (const [s, n] of [["12 DH", 12], ["DH 12", 12], ["$1250", 1250], ["12.5 ر.س.", 12.5], ["SAR 1,250", 1250], ["12 000 DH", 12000]]) assert.equal(parseCell(type(s), "ads"), n, s);
  });
});

describe("numbers with two meanings", () => {
  const ask = (s, field, currency) => grid.otherReading(s, field, currency);
  test("two decimals: a dot and three digits", () => {
    for (const lang of LANGS) {
      setLang(lang);
      for (const c of CURRENCY_CODES.filter((x) => !THREE.includes(x))) {
        assert.deepEqual(ask("12.000", "ads", c), { read: 12, other: 12000 }, `${lang} ${c}`);
        assert.deepEqual(ask("12.500", "ads", c), { read: 12.5, other: 12500 });
        assert.deepEqual(ask("1.234", "ads", c), { read: 1.23, other: 1234 });
        assert.deepEqual(ask("999.999", "ads", c), { read: 1000, other: 999999 });
        assert.deepEqual(ask(" 12.000 DH", "ads", c), { read: 12, other: 12000 });
        assert.deepEqual(ask("١٢.٠٠٠", "ads", c), { read: 12, other: 12000 });
      }
    }
  });
  test("order counts ask in every currency", () => {
    for (const c of CURRENCY_CODES) for (const f of ["orders", "confirmed", "delivered"]) {
      assert.deepEqual(ask("12.000", f, c), { read: 12, other: 12000 }, `${c} ${f}`);
      assert.deepEqual(ask("1.250", f, c), { read: 1.25, other: 1250 }, `${c} ${f}`);
      setLang("fr");
      assert.equal(ask("12,345", f, c), null);
      setLang("ar");
    }
  });
  test("three decimals: only a comma in French", () => {
    for (const lang of LANGS) {
      setLang(lang);
      for (const c of THREE) {
        assert.equal(ask("12.345", "ads", c), null, `${lang} ${c}`);
        assert.equal(ask("12.000", "ads", c), null);
        assert.deepEqual(ask("12,345", "ads", c), lang === "fr" ? { read: 12345, other: 12.345 } : null, `${lang} ${c}`);
        assert.equal(ask("1,234,567", "ads", c), null);
        assert.equal(ask("0,125", "ads", c), null);
      }
    }
  });
  test("nothing else", () => {
    for (const lang of LANGS) {
      setLang(lang);
      for (const c of ["MAD", "USD", "EUR", "SAR"]) for (const s of ["", "0.125", "0.000", "012.000", "12,5", "12.5", "12.50", "12.5000", "12,000", "12,345", "12 000", "12000", "1.234.567", "1234.567", "12.", "abc", "-12.000", "12.000 SAR 5", "12..000", undefined, null]) {
        assert.equal(ask(s, "ads", c), null, `${lang} ${c} ${s}`);
      }
    }
  });
  test("the other number, put in the box, is read as itself and asks nothing", () => {
    for (const lang of LANGS) {
      setLang(lang);
      for (const c of CURRENCY_CODES) for (const s of ["12.000", "1.234", "12,345", "7,500"]) for (const f of ["ads", "orders"]) {
        const a = ask(s, f, c);
        if (!a) continue;
        assert.equal(parseCell(rawValue(a.other), f, c), a.other, `${lang} ${c} ${s}`);
        assert.equal(ask(rawValue(a.other), f, c), null, `${lang} ${c} ${s}`);
      }
    }
  });
  test("today's reading does not change, in the boxes or in files", () => {
    assert.deepEqual(readCell("12.000", "ads"), { value: 12 });
    assert.deepEqual(readCell("12.500", "orders"), { error: "whole" });
    assert.equal(parseNumber("12.000"), 12);
    assert.equal(importCSV("month;ads\n2026-01;12.000\n")[0].ads, 12);
    assert.equal(importJSON('[{"id":"2026-01","ads":"12.500"}]').months[0].ads, 12.5);
  });
});

describe("the question under the box", () => {
  const WORDS = {
    ar: ["فهمناها 12. واش قصدتي 12,000؟", "إيه، 12,000"],
    arb: ["قرأناها 12. هل تقصد 12,000؟", "نعم، 12,000"],
    fr: [`Lu comme 12. Vouliez-vous dire 12${NB}000${NB}?`, `Oui, 12${NB}000`],
    en: ["Read as 12. Did you mean 12,000?", "Yes, 12,000"],
  };
  const two = { read: 12, other: 12000, text: "12.000" };
  for (const lang of LANGS) {
    test(`its words: ${lang}`, () => {
      setLang(lang);
      const html = grid.askHtml("cell-2026-01-ads", two, "MAD");
      const [q, yes] = [/<p[^>]*>(.*?)<\/p>/, /<button[^>]*>(.*?)<\/button>/].map((re) => text(re.exec(html)[1]));
      assert.deepEqual([q, yes], WORDS[lang]);
      assert.equal((html.match(/<button/g) ?? []).length, 1);
      assert.match(html, /<button type="button"/); // never submits the first-visit form
      assert.equal(grid.askHtml("x", undefined, "MAD"), "");
    });
  }
  test("French, three decimals", () => {
    setLang("fr");
    const html = text(grid.askHtml("x", { read: 12345, other: 12.345 }, "KWD"));
    assert.ok(html.includes(`Lu comme 12${NB}345. Vouliez-vous dire 12,345${NB}?`), html);
  });
  test("all three forms show it, tied to its box; without one they are as before", () => {
    setLang("en");
    const month = { ...emptyMonth("2026-01"), ads: 12 };
    const cell = new Map([["cell-2026-01-ads", two]]);
    const forms = (asks) => [
      ["cell-2026-01-ads", buildGrid({ months: [month], currency: "MAD", groups: { pnl: true }, invalid: new Map(), asks })],
      ["cell-2026-01-ads", buildMonthForm({ month, currency: "MAD", invalid: new Map(), codOpen: false, prevId: "2025-12", asks })],
      ["quick-ads", buildQuickForm({ currency: "MAD", monthId: "2026-01", monthIds: ["2026-01"], values: { ads: "12.000" }, example: month, asks: asks && new Map([["quick-ads", two]]) })],
    ];
    for (const [id, html] of forms(cell)) {
      assert.equal(html.split("Did you mean").length, 2, id);
      assert.match(html, new RegExp(`id="${id}"[^>]*aria-describedby="[^"]*ask-${id}-q`), id);
      assert.match(html, new RegExp(`<p[^>]*id="ask-${id}-q"`), id);
    }
    for (const [id, html] of forms(undefined)) assert.ok(!html.includes("ask-"), id);
  });
});

test("Darija: where each dirham goes", () => {
  setLang("ar");
  assert.equal(t("wf.subtitle", { unit: "درهم" }), "فين كيمشي كل درهم من الشيفر دافير.");
});
