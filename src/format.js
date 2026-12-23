// Hamesh — display formatting. The only place where rounding happens.
// Digits are always Western (0-9), in every language. null/undefined/NaN → "—".

export const DASH = "—";

/** Display minus sign (U+2212), per DESIGN.md. */
export const MINUS = "\u2212";

/**
 * Currency display symbols, same placement in every language (DESIGN.md §2):
 * MAD → "12,500 DH", USD → "$12,500", EUR → "12,500 €".
 */
export const CURRENCIES = Object.freeze({
  MAD: { symbol: "DH", prefix: false },
  USD: { symbol: "$", prefix: true },
  EUR: { symbol: "€", prefix: false },
});

const isNum = (v) => typeof v === "number" && Number.isFinite(v);

/**
 * Group an absolute value with "," thousands separators and a "." decimal point.
 * @param {number} abs  value >= 0
 * @param {number} decimals
 */
function group(abs, decimals) {
  const rounded = roundHalfUp(abs, decimals);
  // toFixed switches to exponent notation at 1e21 ("1e+21"); spell huge values out in digits.
  const fixed = rounded >= 1e21 ? `${BigInt(rounded)}${decimals > 0 ? "." + "0".repeat(decimals) : ""}` : rounded.toFixed(decimals);
  const [int, frac] = fixed.split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return frac ? `${grouped}.${frac}` : grouped;
}

/** Decimal half-up rounding of a value >= 0 (12.35 → 12.4, unlike toFixed's binary 12.3). */
function roundHalfUp(abs, decimals) {
  if (String(abs).includes("e")) return Number(abs.toFixed(decimals)); // tiny or huge values
  return Number(`${Math.round(Number(`${abs}e${decimals}`))}e-${decimals}`);
}

/** Signed rounding that never yields "-0". Returns { negative, body }. */
function signed(v, decimals) {
  const body = group(Math.abs(v), decimals);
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
 * Placement is the same in both languages.
 *   formatMoney(-12345, "MAD", "ar") → "−12,345 DH"
 *   formatMoney(1234.5, "USD", "en") → "$1,235"     formatMoney(1234, "USD", "ar") → "$1,234"
 *   formatMoney(-50, "EUR", "en")    → "−50 €"
 * In RTL text, wrap the result in an element with dir="ltr" (or <bdi>) so the minus stays left.
 * `lang` is accepted for API stability but does not change the output.
 * @param {number|null} value
 * @param {"MAD"|"USD"|"EUR"} [currency="MAD"]
 * @param {"ar"|"en"} [lang="ar"]
 * @param {{ decimals?: number }} [opts]  decimals defaults to 0 (whole units)
 */
export function formatMoney(value, currency = "MAD", lang = "ar", opts = {}) {
  if (!isNum(value)) return DASH;
  const decimals = opts.decimals ?? 0;
  const cur = CURRENCIES[currency] || CURRENCIES.MAD;
  const { negative, body } = signed(value, decimals);
  const minus = negative ? MINUS : "";
  if (cur.prefix) return `${minus}${cur.symbol}${body}`;
  return `${minus}${body} ${cur.symbol}`;
}

/** Percentage with 1 decimal: formatPct(12.345) → "12.3%". */
export function formatPct(value) {
  if (!isNum(value)) return DASH;
  const { negative, body } = signed(value, 1);
  return `${negative ? MINUS : ""}${body}%`;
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
  return d === DASH ? DASH : `${d}%`;
}

/** Direction of a value for coloring: "up" | "down" | "flat" | null (rounded to 1 decimal). */
export function direction(value) {
  if (!isNum(value)) return null;
  const r = Number(value.toFixed(1));
  return r > 0 ? "up" : r < 0 ? "down" : "flat";
}
