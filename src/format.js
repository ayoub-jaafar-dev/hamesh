// Hamesh — display formatting. The only place where rounding happens.
// Digits are always Western (0-9), in every language. null/undefined/NaN → "—".

export const DASH = "—";

/** Display minus sign (U+2212), per DESIGN.md. */
export const MINUS = "\u2212";

/**
 * The currencies, in the order of the menu. Everything reads this list: the menu, the saved data,
 * the imports, and what may be written next to a number (storage.js).
 *   symbol   shown with amounts (DESIGN.md §2): "12,500 DH", "$12,500", "12,500 €", "12,500 SAR".
 *            French puts every symbol after the amount: "12 500 $". The Gulf currencies show their
 *            code: many phones have no glyph for the riyal sign.
 *   word     its name in Arabic sentences ("100 ريال"). With sign: true they keep the symbol.
 *   decimals the most an amount can have: fils and baisa are thousandths.
 *   also     other ways it is written next to a number. Display never uses them.
 */
export const CURRENCIES = Object.freeze({
  MAD: { symbol: "DH", prefix: false, word: "درهم", decimals: 2, also: ["DHS"] },
  USD: { symbol: "$", prefix: true, sign: true, word: "دولار", decimals: 2 },
  EUR: { symbol: "€", prefix: false, sign: true, word: "أورو", decimals: 2 },
  SAR: { symbol: "SAR", prefix: false, word: "ريال", decimals: 2, also: ["ر.س"] },
  AED: { symbol: "AED", prefix: false, word: "درهم", decimals: 2, also: ["د.إ"] },
  QAR: { symbol: "QAR", prefix: false, word: "ريال", decimals: 2, also: ["ر.ق"] },
  KWD: { symbol: "KWD", prefix: false, word: "دينار", decimals: 3, also: ["د.ك"] },
  BHD: { symbol: "BHD", prefix: false, word: "دينار", decimals: 3, also: ["د.ب"] },
  OMR: { symbol: "OMR", prefix: false, word: "ريال", decimals: 3, also: ["ر.ع"] },
});

/** The word Arabic sentences use instead of the symbol, or null when they keep it ($ and €). */
export const arabicWord = (currency) => (CURRENCIES[currency].sign ? null : CURRENCIES[currency].word);

/**
 * How numbers are written. French reads "12,500" as twelve and a half, so it gets "12 500" and
 * "21,9 %"; every other language of the app uses "12,500" and "21.9%".
 */
const NBSP = "\u00a0";
const COMMON = { thousands: ",", decimal: ".", percent: "%", symbolAfter: false };
const FRENCH = { thousands: NBSP, decimal: ",", percent: `${NBSP}%`, symbolAfter: true };
const styleOf = (lang) => (lang === "fr" ? FRENCH : COMMON);

let style = COMMON;
/** Follow the active language (called by setLang in i18n.js). */
export function setNumberStyle(lang) {
  style = styleOf(lang);
}

const isNum = (v) => typeof v === "number" && Number.isFinite(v);

/**
 * Group an absolute value by thousands, in the given style.
 * @param {number} abs  value >= 0
 * @param {number} decimals
 */
function group(abs, decimals, st) {
  const rounded = roundHalfUp(abs, decimals);
  // toFixed switches to exponent notation at 1e21 ("1e+21"); spell huge values out in digits.
  const fixed = rounded >= 1e21 ? `${BigInt(rounded)}${decimals > 0 ? "." + "0".repeat(decimals) : ""}` : rounded.toFixed(decimals);
  const [int, frac] = fixed.split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, st.thousands);
  return frac ? `${grouped}${st.decimal}${frac}` : grouped;
}

/** Decimal half-up rounding of a value >= 0 (12.35 → 12.4, unlike toFixed's binary 12.3). */
function roundHalfUp(abs, decimals) {
  if (String(abs).includes("e")) return Number(abs.toFixed(decimals)); // tiny or huge values
  return Number(`${Math.round(Number(`${abs}e${decimals}`))}e-${decimals}`);
}

/** Signed rounding that never yields "-0". Returns { negative, body }. */
function signed(v, decimals, st = style) {
  const body = group(Math.abs(v), decimals, st);
  const isZero = roundHalfUp(Math.abs(v), decimals) === 0;
  return { negative: v < 0 && !isZero, body, isZero };
}

/**
 * Plain number with thousands separators: formatNumber(12345.6) → "12,346".
 * @param {number|null} value
 * @param {number} [decimals=0]
 */
export function formatNumber(value, decimals = 0) {
  if (!isNum(value)) return DASH;
  const { negative, body } = signed(value, decimals);
  return (negative ? MINUS : "") + body;
}

/**
 * Money: thousands separators, Western digits, currency symbol, leading "−" (U+2212) for negatives.
 *   formatMoney(-12345, "MAD", "ar") → "−12,345 DH"
 *   formatMoney(1234.5, "USD", "en") → "$1,235"     formatMoney(1234, "USD", "ar") → "$1,234"
 *   formatMoney(-50, "EUR", "en")    → "−50 €"      formatMoney(1234, "USD", "fr") → "1 234 $"
 * In RTL text, wrap the result in an element with dir="ltr" (or <bdi>) so the minus stays left.
 * @param {number|null} value
 * @param {string} [currency="MAD"]  a key of CURRENCIES
 * @param {"ar"|"arb"|"fr"|"en"} [lang]  default: the active language
 * @param {{ decimals?: number }} [opts]  decimals defaults to 0 (whole units)
 */
export function formatMoney(value, currency = "MAD", lang = undefined, opts = {}) {
  const st = lang ? styleOf(lang) : style;
  if (!isNum(value)) return DASH;
  const decimals = opts.decimals ?? 0;
  const cur = CURRENCIES[currency] || CURRENCIES.MAD;
  const { negative, body } = signed(value, decimals, st);
  const minus = negative ? MINUS : "";
  if (cur.prefix && !st.symbolAfter) return `${minus}${cur.symbol}${body}`;
  return `${minus}${body}${st.symbolAfter ? NBSP : " "}${cur.symbol}`;
}

/** The decimal mark of the active language. */
export const decimalMark = () => style.decimal;

/** True when the currency symbol goes before the amount in the active language. */
export function symbolFirst(currency) {
  return CURRENCIES[currency].prefix && !style.symbolAfter;
}

/** Percentage with 1 decimal: formatPct(12.345) → "12.3%". */
export function formatPct(value, decimals = 1) {
  if (!isNum(value)) return DASH;
  const { negative, body } = signed(value, decimals);
  return `${negative ? MINUS : ""}${body}${style.percent}`;
}

/**
 * Signed delta with 1 decimal and an explicit sign: 2.34 → "+2.3", -2.34 → "−2.3", 0.01 → "0.0".
 * The UI appends its localized unit ("pts" / "نقطة").
 * @param {number|null} value
 */
export function formatDelta(value) {
  if (!isNum(value)) return DASH;
  const { negative, body, isZero } = signed(value, 1);
  if (isZero) return body;
  return `${negative ? MINUS : "+"}${body}`;
}

/** formatDelta + unit: formatPts(2.34) → "+2.3 pts". null → "—" (no unit). */
export function formatPts(value, unit = "pts") {
  const d = formatDelta(value);
  return d === DASH ? DASH : `${d} ${unit}`;
}

/** Signed percentage, for growth: formatGrowth(12.34) → "+12.3%". */
export function formatGrowth(value) {
  const d = formatDelta(value);
  return d === DASH ? DASH : `${d}${style.percent}`;
}

/** Direction of a value for coloring: "up" | "down" | "flat" | null (rounded to 1 decimal). */
export function direction(value) {
  if (!isNum(value)) return null;
  const r = Number(value.toFixed(1));
  return r > 0 ? "up" : r < 0 ? "down" : "flat";
}
