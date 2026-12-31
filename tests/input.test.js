// Typing numbers: what a box accepts, what it refuses and why; long figures shrink to fit.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readCell, parseCell, cleanTyped, cleanPasted, MAX_VALUE } from "../src/ui/grid.js";
import { renderCut, renderVerdictLine } from "../src/ui/report.js";
import { buildQuickForm, buildMonthForm } from "../src/ui/month.js";
import { importCSV } from "../src/storage.js";
import { emptyMonth, sumMonths } from "../src/calc.js";
import { STRINGS, setLang } from "../src/i18n.js";

describe("readCell", () => {
  const ok = [["", null], ["  ", null], ["0", 0], ["1200", 1200], ["12,000", 12000], ["12 000", 12000], ["12,5", 12.5],
    ["12.5", 12.5], ["1,234,567.89", 1234567.89], ["1.234.567,50", 1234567.5], ["٥٠٠", 500], ["١٢٫٥", 12.5], ["۱۲", 12], ["1.23456789", 1.23], ["0,125", 0.13], ["0,5", 0.5]];
  for (const [text, value] of ok) test(`"${text}" → ${value}`, () => assert.deepEqual(readCell(text, "ads"), { value }));

  test("text that is not a number 0 or more is refused, never guessed", () => {
    for (const s of ["/", ".", ",", "0/", "12/5", "-5", "abc", "1e5", "12..5", "1,2,3", "1,23.5", "1,2345.6"]) {
      assert.deepEqual(readCell(s, "ads"), { error: "invalid" }, s);
      assert.equal(parseCell(s, "ads"), undefined, s);
    }
  });
  test("the largest amount", () => {
    assert.equal(parseCell(String(MAX_VALUE), "revenue"), MAX_VALUE);
    assert.deepEqual(readCell(String(MAX_VALUE + 1), "revenue"), { error: "tooBig" });
  });
  test("order counts are whole numbers", () => {
    for (const f of ["orders", "confirmed", "delivered"]) assert.deepEqual(readCell("2.5", f), { error: "whole" }, f);
    assert.equal(parseCell("1,200", "orders"), 1200);
    assert.equal(parseCell("2.5", "ads"), 2.5);
  });
  test("every error has a message in both languages", () => {
    for (const lang of ["ar", "en"]) for (const k of ["invalid", "tooBig", "whole", "digits"]) assert.ok(STRINGS[lang][`input.${k}`], `${lang} ${k}`);
  });
});

describe("cleanTyped: what typing can leave in a box", () => {
  const cases = [["/", "", true], ["0/", "0", true], ["12a", "12", true], ["-5", "5", true], ["12..", "12.", true], ["12.,", "12.", true],
    [".", "0.", false], [",5", "0,5", false], ["12.5", "12.5", false], ["12 000", "12 000", false], ["1,234,", "1,234,", false], ["٥", "5", false]];
  for (const [from, text, dropped] of cases) test(`"${from}" → "${text}"`, () => assert.deepEqual(cleanTyped(from), { text, dropped }));
});

test("pasted text loses its currency only, so a wrong number is flagged, not changed", () => {
  assert.equal(cleanPasted("1,200 DH"), "1,200");
  assert.equal(cleanPasted("1200 درهم"), "1200");
  assert.equal(parseCell(cleanPasted("-5"), "ads"), undefined);
  assert.equal(parseCell(cleanPasted("12/5"), "ads"), undefined);
});

test("CSV import: Arabic digits are read, a badly grouped number is refused", () => {
  assert.equal(importCSV("month,ads\n2026-01,٣٠٠٠\n")[0].ads, 3000);
  assert.throws(() => importCSV('month,ads\n2026-01,"1,23.5"\n'), { code: "badCell" });
});

test("each box has its own message slot, named in its description", () => {
  setLang("ar");
  const quick = buildQuickForm({ currency: "MAD", monthId: "2026-01", monthIds: ["2026-01"], values: { ads: "12/5", revenue: "12000" }, example: {} });
  const form = buildMonthForm({ month: emptyMonth("2026-01"), currency: "MAD", invalid: new Map(), codOpen: true, prevId: "2025-12" });
  for (const html of [quick, form]) {
    const slots = [...html.matchAll(/class="field-err" id="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(slots.length >= 5);
    for (const id of slots) assert.match(html, new RegExp(`aria-describedby="[^"]*${id}"`));
  }
  assert.ok(quick.includes('value="12/5"') && quick.includes('value="12,000"'));
});

describe("long figures", () => {
  const ctx = { lang: "ar", currency: "MAD" };
  const em = (html) => Number(/--em:([\d.]+)/.exec(html)[1]);
  test("the figure tells the CSS its width, so it can shrink to fit", () => {
    assert.ok(em(renderVerdictLine(ctx, 21.9)) < 4);
    assert.ok(em(renderVerdictLine(ctx, -1999999980)) > 7);
  });
  test("no decimals from 1,000 up; one below", () => {
    assert.ok(renderVerdictLine(ctx, -1999999980).includes(">1,999,999,980<"));
    assert.ok(renderVerdictLine(ctx, 21.94).includes(">21.9<"));
  });
  test("a long value in the strip is marked, so it never shows cut", () => {
    const cut = renderCut(ctx, sumMonths([{ ...emptyMonth("2026-01"), revenue: 5, ads: 99999999, tax: 1 }]));
    assert.match(cut.strip, /is-long" data-line="ads"/);
    assert.doesNotMatch(cut.strip, /is-long" data-line="tax"/);
  });
});
