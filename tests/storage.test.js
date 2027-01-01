import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  STORAGE_KEY, defaultState, load, save, clear, exportJSON, importJSON, importCSV,
  parseNumber, coerceNumber, normalizeState, readText, parseState, mergeStates, ImportError,
} from "../src/storage.js";
import { FIELD_KEYS, emptyMonth } from "../src/calc.js";
import { sampleMonths } from "../src/sample.js";

class MemoryStorage {
  constructor() { this.map = new Map(); }
  getItem(k) { return this.map.has(k) ? this.map.get(k) : null; }
  setItem(k, v) { this.map.set(k, String(v)); }
  removeItem(k) { this.map.delete(k); }
}
class BrokenStorage {
  getItem() { throw new Error("denied"); }
  setItem() { throw new Error("quota"); }
  removeItem() { throw new Error("denied"); }
}

const rejects = (fn, code) => assert.throws(fn, (e) => e instanceof ImportError && e.code === code);

describe("localStorage", () => {
  test("key is hamesh:v1", () => assert.equal(STORAGE_KEY, "hamesh:v1"));
  test("works without localStorage (Node): defaults, no crash", () => {
    assert.equal(typeof globalThis.localStorage === "undefined" || true, true);
    assert.deepEqual(load(null), defaultState());
    assert.equal(save(defaultState(), null), false);
    assert.equal(clear(null), false);
    // default-argument path (no injected storage) must not throw in Node either
    assert.doesNotThrow(() => { load(); save(defaultState()); clear(); });
  });
  test("save → load round trip", () => {
    const s = new MemoryStorage();
    const state = { version: 1, lang: "en", currency: "EUR", months: sampleMonths() };
    assert.equal(save(state, s), true);
    assert.ok(s.getItem(STORAGE_KEY));
    assert.deepEqual(load(s), state);
    assert.equal(clear(s), true);
    assert.deepEqual(load(s), defaultState());
  });
  test("corrupt data → default state", () => {
    const s = new MemoryStorage();
    for (const bad of ["{not json", "null", "42", '"str"', '{"months": "x"}', "[]x"]) {
      s.setItem(STORAGE_KEY, bad);
      assert.deepEqual(load(s), defaultState(), bad);
    }
  });
  test("partially corrupt: bad months dropped, bad values nulled, bad lang/currency defaulted", () => {
    const s = new MemoryStorage();
    s.setItem(STORAGE_KEY, JSON.stringify({ version: 1, lang: "xx", currency: "GBP", months: [{ id: "2026-01", revenue: "abc", ads: -5, tools: 10 }, { id: "bad" }, 7] }));
    const st = load(s);
    assert.equal(st.lang, "ar");
    assert.equal(st.currency, "MAD");
    assert.equal(st.months.length, 1);
    assert.equal(st.months[0].revenue, null);
    assert.equal(st.months[0].ads, null);
    assert.equal(st.months[0].tools, 10);
  });
  test("throwing storage never crashes", () => {
    const b = new BrokenStorage();
    assert.deepEqual(load(b), defaultState());
    assert.equal(save(defaultState(), b), false);
    assert.equal(clear(b), false);
  });
});

describe("two tabs on the same saved state", () => {
  const month = (id, values = {}) => ({ ...emptyMonth(id), ...values });
  const state = (months, more = {}) => ({ version: 1, lang: "ar", currency: "MAD", months, ...more });
  const ids = (s) => s.months.map((m) => m.id);

  test("readText / parseState: null, never an error, when there is nothing usable", () => {
    const s = new MemoryStorage();
    assert.equal(readText(s), null);
    assert.equal(readText(null), null);
    assert.equal(readText(new BrokenStorage()), null);
    for (const bad of [null, "", "{oops", "42", "null", "{}", '{"months":"x"}']) assert.equal(parseState(bad), null, String(bad));
    const st = state([month("2026-01", { revenue: 5 })]);
    save(st, s);
    assert.deepEqual(parseState(readText(s)), st);
  });
  test("nothing changed here: the other tab's state is taken as it is", () => {
    const base = state([month("2026-01", { revenue: 1 }), month("2026-02", { revenue: 2 })]);
    const theirs = state([month("2025-12", { ads: 4 }), month("2026-02", { revenue: null, tax: 3 })], { lang: "fr", currency: "EUR" });
    assert.deepEqual(mergeStates(base, normalizeState(base), theirs), theirs);
  });
  test("both changed: each keeps its own fields, and the same field is this tab's", () => {
    const base = state([month("2026-01", { revenue: 1, ads: 1, tax: 1 })]);
    const mine = state([month("2026-01", { revenue: 10, ads: 1, tax: null })], { lang: "en" });
    const theirs = state([month("2026-01", { revenue: 99, ads: 20, tax: 1 }), month("2026-02", { ads: 7 })], { currency: "USD" });
    assert.deepEqual(mergeStates(base, mine, theirs), state([month("2026-01", { revenue: 10, ads: 20 }), month("2026-02", { ads: 7 })], { lang: "en", currency: "USD" }));
  });
  test("deleted in one tab: gone, unless the other tab changed it meanwhile", () => {
    const base = state([month("2026-01", { revenue: 1 }), month("2026-02", { revenue: 2 })]);
    const without = state([month("2026-02", { revenue: 2 })]);
    const typed = state([month("2026-01", { revenue: 1, ads: 5 }), month("2026-02", { revenue: 2 })]);
    assert.deepEqual(ids(mergeStates(base, without, base)), ["2026-02"]);
    assert.deepEqual(ids(mergeStates(base, base, without)), ["2026-02"]);
    assert.deepEqual(mergeStates(base, without, typed), typed);
    assert.deepEqual(mergeStates(base, typed, without), typed);
  });
  test("the same month added in both tabs", () => {
    const merged = mergeStates(state([]), state([month("2026-01", { revenue: 1 })]), state([month("2026-01", { ads: 2 })]));
    assert.deepEqual(merged.months, [month("2026-01", { revenue: 1, ads: 2 })]);
  });
  test("the result shares no month with its sources, so typing later cannot change them", () => {
    const base = state([]);
    const mine = state([month("2026-01", { revenue: 1 })]);
    const theirs = state([month("2026-02", { revenue: 2 })]);
    for (const m of mergeStates(base, mine, theirs).months) m.revenue = 0;
    assert.equal(mine.months[0].revenue + theirs.months[0].revenue, 3);
  });
});

describe("JSON import/export", () => {
  test("round trip", () => {
    const state = { version: 1, lang: "ar", currency: "MAD", months: sampleMonths() };
    assert.deepEqual(importJSON(exportJSON(state)), state);
  });
  test("bare months array accepted", () => {
    const st = importJSON(JSON.stringify([{ id: "2026-02", revenue: 5 }]));
    assert.equal(st.months[0].revenue, 5);
    assert.equal(st.lang, "ar");
  });
  test("coerces numeric strings, ignores unknown fields, sorts and dedupes", () => {
    const st = importJSON(JSON.stringify({
      version: 1, lang: "en", currency: "USD", extra: true,
      months: [
        { id: "2026-03", revenue: "12 000", ads: "1,500.5", hacker: "<script>", productCost: "" },
        { id: "2026-01", revenue: 1 },
        { id: "2026-03", revenue: 99 },
      ],
    }));
    assert.deepEqual(st.months.map((m) => m.id), ["2026-01", "2026-03"]);
    assert.equal(st.months[1].revenue, 99); // last wins
    assert.equal("extra" in st, false);
    const st2 = importJSON(JSON.stringify({ months: [{ id: "2026-03", revenue: "12 000", ads: "1,500.5", hacker: "x", productCost: "" }] }));
    assert.equal(st2.months[0].revenue, 12000);
    assert.equal(st2.months[0].ads, 1500.5);
    assert.equal(st2.months[0].productCost, null);
    assert.equal("hacker" in st2.months[0], false);
    assert.deepEqual(Object.keys(st2.months[0]), ["id", ...FIELD_KEYS]);
  });
  test("rejects bad input", () => {
    rejects(() => importJSON("{oops"), "badJson");
    rejects(() => importJSON(""), "badJson");
    rejects(() => importJSON("42"), "badShape");
    rejects(() => importJSON("null"), "badShape");
    rejects(() => importJSON('{"lang":"en"}'), "badShape");
    rejects(() => importJSON('{"months":{}}'), "badShape");
    rejects(() => importJSON('{"months":[1]}'), "badShape");
    rejects(() => importJSON('{"version":2,"months":[]}'), "badShape");
    rejects(() => importJSON('{"months":[{"id":"2026-13"}]}'), "badMonth");
    rejects(() => importJSON('{"months":[{"revenue":1}]}'), "badMonth");
  });
  test("BOM tolerated", () => {
    assert.equal(importJSON("\uFEFF" + JSON.stringify({ months: [] })).months.length, 0);
  });
  test("normalizeState lenient vs strict", () => {
    assert.deepEqual(normalizeState("x"), defaultState());
    assert.throws(() => normalizeState("x", true), ImportError);
  });
});

describe("parseNumber / coerceNumber (CSV number rule)", () => {
  const cases = [
    ["12000", 12000], ["12 000", 12000], ["12\u00a0000", 12000], [" 12,000 ", 12000], ["1,234,567", 1234567],
    ["12,000.50", 12000.5], ["12.000,50", 12000.5], ["1.234.567", 1234567], ["12,5", 12.5], ["12,50", 12.5],
    ["12.5", 12.5], ["12.000", 12], [".5", 0.5], ["0", 0], ["1 500 MAD", 1500], ["DH 300", 300], ["$12.5", 12.5], ["-5", -5],
  ];
  for (const [input, expected] of cases) test(`"${input}" → ${expected}`, () => assert.equal(parseNumber(input), expected));
  test("empty → null; garbage → undefined", () => {
    assert.equal(parseNumber(""), null);
    assert.equal(parseNumber("   "), null);
    for (const bad of ["abc", "12a", "1,2,3", "1.2.3,4.5", "--5", ".", ",", "1e5"]) assert.equal(parseNumber(bad), undefined, bad);
  });
  test("coerceNumber rejects negatives and non-numbers", () => {
    assert.equal(coerceNumber(-1), undefined);
    assert.equal(coerceNumber("-1"), undefined);
    assert.equal(coerceNumber(Infinity), undefined);
    assert.equal(coerceNumber({}), undefined);
    assert.equal(coerceNumber(true), undefined);
    assert.equal(coerceNumber(null), null);
    assert.equal(coerceNumber(undefined), null);
    assert.equal(coerceNumber(""), null);
    assert.equal(coerceNumber(5), 5);
    assert.equal(coerceNumber("5"), 5);
  });
});

describe("CSV import", () => {
  test("semicolon separator, CRLF, spaces, thousands separators, BOM, header case", () => {
    const csv = "\uFEFFMonth ; Revenue ; ads\r\n 2026-02 ; 12 000 ; 1.500,50 \r\n2026-01;12,5;\r\n\r\n";
    const ms = importCSV(csv);
    assert.deepEqual(ms.map((m) => m.id), ["2026-01", "2026-02"]);
    assert.equal(ms[1].revenue, 12000);
    assert.equal(ms[1].ads, 1500.5);
    assert.equal(ms[0].revenue, 12.5);
    assert.equal(ms[0].ads, null);
    assert.equal(ms[0].productCost, null); // missing column
  });
  test("comma separator with quoted grouped numbers; unknown columns ignored; column order free", () => {
    const csv = 'notes,ads,month,revenue\n"hello, world","1,500",2026-05,"12,000.50"\n';
    const [m] = importCSV(csv);
    assert.equal(m.id, "2026-05");
    assert.equal(m.revenue, 12000.5);
    assert.equal(m.ads, 1500);
    assert.equal("notes" in m, false);
  });
  test("duplicate months: last wins", () => {
    const ms = importCSV("month,revenue\n2026-01,1\n2026-01,2\n");
    assert.equal(ms.length, 1);
    assert.equal(ms[0].revenue, 2);
  });
  test("bad input", () => {
    rejects(() => importCSV(""), "badHeader");
    rejects(() => importCSV("   \n  \n"), "badHeader");
    rejects(() => importCSV("revenue,ads\n1,2\n"), "badHeader");
    rejects(() => importCSV("month,revenue\n2026-13,1\n"), "badMonth");
    rejects(() => importCSV("month,revenue\n,1\n"), "badMonth");
    rejects(() => importCSV("month,revenue\n2026-01,abc\n"), "badCell");
    rejects(() => importCSV("month,revenue\n2026-01,-5\n"), "badCell");
    try {
      importCSV("month,revenue\n2026-01,1\n2026-02,x\n");
      assert.fail("should throw");
    } catch (e) {
      assert.equal(e.code, "badCell");
      assert.equal(e.details.line, 3);
      assert.equal(e.details.column, "revenue");
      assert.equal(e.details.value, "x");
    }
  });
  test("non-string input does not crash", () => {
    rejects(() => importCSV(null), "badHeader");
    rejects(() => importCSV(undefined), "badHeader");
  });
});
