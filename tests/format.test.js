import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { formatMoney, formatPct, formatDelta, formatPts, formatGrowth, formatNumber, direction, DASH, MINUS } from "../src/format.js";

const M = "\u2212";

describe("formatMoney", () => {
  test("MAD → DH suffix, thousands separators, rounding to whole units", () => {
    assert.equal(formatMoney(1234567.4, "MAD", "en"), "1,234,567 DH");
    assert.equal(formatMoney(1234567.6, "MAD", "ar"), "1,234,568 DH");
    assert.equal(formatMoney(999, "MAD", "en"), "999 DH");
    assert.equal(formatMoney(0, "MAD", "en"), "0 DH");
    assert.equal(formatMoney(2.5, "MAD", "en"), "3 DH");
    assert.equal(formatMoney(1e15, "MAD", "en"), "1,000,000,000,000,000 DH");
  });
  test("USD prefix, EUR suffix, same in both languages", () => {
    assert.equal(formatMoney(12000, "USD", "en"), "$12,000");
    assert.equal(formatMoney(12000, "EUR", "en"), "12,000 €");
    assert.equal(formatMoney(12000, "USD", "ar"), "$12,000");
    assert.equal(formatMoney(12000, "EUR", "ar"), "12,000 €");
    assert.equal(formatMoney(12500, "MAD", "en"), "12,500 DH");
    assert.equal(formatMoney(12500, "MAD", "ar"), "12,500 DH");
  });
  test("negatives with a leading U+2212 minus", () => {
    assert.equal(MINUS, M);
    assert.equal(formatMoney(-54100, "MAD", "ar"), `${M}54,100 DH`);
    assert.equal(formatMoney(-50, "USD", "en"), `${M}$50`);
    assert.equal(formatMoney(-50, "EUR", "ar"), `${M}50 €`);
    assert.equal(formatMoney(-0.4, "MAD", "en"), "0 DH"); // no "-0"
  });
  test("Western digits always (no Arabic-Indic digits)", () => {
    const s = formatMoney(1234567, "MAD", "ar");
    assert.match(s, /^[0-9,]+ DH$/);
    assert.doesNotMatch(s, /[\u0660-\u0669\u06f0-\u06f9]/);
  });
  test("decimals option, defaults, unknown currency", () => {
    assert.equal(formatMoney(1234.5, "MAD", "en", { decimals: 2 }), "1,234.50 DH");
    assert.equal(formatMoney(10), "10 DH");
    assert.equal(formatMoney(10, "XYZ", "en"), "10 DH");
  });
  test("null / NaN / undefined → dash", () => {
    assert.equal(formatMoney(null, "MAD", "en"), DASH);
    assert.equal(formatMoney(undefined), DASH);
    assert.equal(formatMoney(NaN), DASH);
    assert.equal(DASH, "—");
  });
});

test("regression: values >= 1e21 are spelled out in digits, never \"1e+21\"", () => {
  assert.equal(formatMoney(1e21, "MAD"), "1,000,000,000,000,000,000,000 DH");
  assert.equal(formatMoney(-1e21, "USD"), `${M}$1,000,000,000,000,000,000,000`);
  assert.equal(formatPct(1e21), "1,000,000,000,000,000,000,000.0%");
  assert.equal(formatNumber(2.5e21), "2,500,000,000,000,000,000,000");
});

describe("formatPct", () => {
  test("1 decimal + %", () => {
    assert.equal(formatPct(12.345), "12.3%");
    assert.equal(formatPct(12.35), "12.4%");
    assert.equal(formatPct(0), "0.0%");
    assert.equal(formatPct(-3.21), `${M}3.2%`);
    assert.equal(formatPct(-0.01), "0.0%");
    assert.equal(formatPct(1234.5), "1,234.5%");
    assert.equal(formatPct(1e-7), "0.0%");
    assert.equal(formatPct(-1e-7), "0.0%");
    assert.equal(formatPct(1.005), "1.0%");
    assert.equal(formatPct(0.05), "0.1%");
  });
  test("null → dash", () => assert.equal(formatPct(null), DASH));
});

describe("formatDelta / formatPts / formatGrowth", () => {
  test("explicit sign", () => {
    assert.equal(formatDelta(2.34), "+2.3");
    assert.equal(formatDelta(-2.34), `${M}2.3`);
    assert.equal(formatDelta(2), "+2.0");
    assert.equal(formatDelta(0), "0.0");
    assert.equal(formatDelta(0.04), "0.0");
    assert.equal(formatDelta(-0.04), "0.0");
    assert.equal(formatDelta(1500), "+1,500.0");
  });
  test("pts unit is pluggable", () => {
    assert.equal(formatPts(2.34), "+2.3 pts");
    assert.equal(formatPts(-4.19, "نقطة"), `${M}4.2 نقطة`);
    assert.equal(formatPts(null), DASH);
  });
  test("growth", () => {
    assert.equal(formatGrowth(17.73), "+17.7%");
    assert.equal(formatGrowth(-274.5), `${M}274.5%`);
    assert.equal(formatGrowth(null), DASH);
  });
  test("null → dash", () => assert.equal(formatDelta(null), DASH));
});

test("formatNumber", () => {
  assert.equal(formatNumber(12345.6), "12,346");
  assert.equal(formatNumber(-1000), `${M}1,000`);
  assert.equal(formatNumber(3.14159, 2), "3.14");
  assert.equal(formatNumber(null), DASH);
});

test("direction", () => {
  assert.equal(direction(0.3), "up");
  assert.equal(direction(-0.3), "down");
  assert.equal(direction(0.04), "flat");
  assert.equal(direction(null), null);
});
