// Hamesh — persistence (localStorage), JSON export, and import of JSON, CSV and Excel rows (xlsx.js).
// Safe to import in Node: localStorage is only touched behind typeof guards.
//
// Errors thrown by importJSON / importCSV are `ImportError`s with a machine-readable `code`
// (the UI localizes the message) and optional `details` ({ line, column, value, ... }):
//   "badJson"   – text is not valid JSON
//   "badShape"  – JSON is not a state object / months array, or a month is not an object
//   "badMonth"  – a month id is not "YYYY-MM"
//   "badHeader" – CSV header has no "month" column, or the file is empty
//   "tooLarge"  – more than MAX_MONTHS months, or a file over MAX_IMPORT_BYTES (checked in app.js)
//   "badCell"   – a number cannot be parsed, or is negative: CSV { line, column, value },
//                 JSON { month, column, value }
//
// ---- CSV number rule (importCSV) -------------------------------------------------------
// Separator: ";" if the header line contains ";" , otherwise ",". Cells may be "quoted"
// (RFC 4180 style, "" = literal quote). An empty cell (after trimming) → null.
// A number cell may contain spaces (incl. no-break spaces) as thousands separators, and an
// optional currency before or after it (any way of writing one in CURRENCIES, format.js: "MAD",
// "DH", "$", "SAR", "ريال", "ر.س"…) which is stripped. Then:
//   - both "." and "," present → the LAST of them is the decimal mark, the other is grouping
//        "12,000.50" → 12000.5     "12.000,50" → 12000.5     "1,23.5" → rejected
//   - only ","  → grouping if every "," is followed by exactly 3 digits ("12,000", "1,234,567")
//                 and the number does not start with 0 ("0,125" → 0.125),
//                 otherwise a single "," is the decimal mark ("12,5" → 12.5)
//   - only "."  → a single "." is the decimal mark ("12.5", "12.000" → 12);
//                 several dots are grouping ("1.234.567" → 1234567)
// Arabic digits and marks (٠-٩ ۰-۹ ٫ ٬ ،) are read as their Western equivalents.
// Negative numbers are rejected (all fields are >= 0). Unknown columns are ignored.
// ----------------------------------------------------------------------------------------

import { FIELD_KEYS, isMonthId, emptyMonth, sortMonths } from "./calc.js";
import { CURRENCIES } from "./format.js";

export const STORAGE_KEY = "hamesh:v1";
/** "ar" is Darija (the first language of the app, kept as is in saved data), "arb" Standard Arabic. */
export const LANGS = Object.freeze(["ar", "arb", "fr", "en"]);
export const CURRENCY_CODES = Object.freeze(Object.keys(CURRENCIES));

export class ImportError extends Error {
  /** @param {string} code @param {object} [details] */
  constructor(code, details = {}) {
    super(`${code}${details && Object.keys(details).length ? " " + JSON.stringify(details) : ""}`);
    this.name = "ImportError";
    this.code = code;
    this.details = details;
  }
}

/** Import limits. A crafted file with thousands of months would freeze the page on every load. */
export const MAX_MONTHS = 600; // 50 years
export const MAX_IMPORT_BYTES = 1024 * 1024;
function checkMonthCount(months) {
  if (months.length > MAX_MONTHS) throw new ImportError("tooLarge", { months: months.length, max: MAX_MONTHS });
  return months;
}

/** Max length of a raw value echoed back in an import error (it is shown to the user). */
export const PREVIEW_MAX = 40;

/**
 * A short, always-string preview of an untrusted raw value, for ImportError details.
 * Never throws (objects such as {"toString":1} cannot be converted by String()).
 */
export function preview(v) {
  let s;
  try {
    s = typeof v === "string" ? v : JSON.stringify(v) ?? String(v);
  } catch {
    s = "?";
  }
  return s.length > PREVIEW_MAX ? `${s.slice(0, PREVIEW_MAX)}…` : s;
}

/** @returns {{ version: 1, lang: "ar"|"arb"|"fr"|"en", currency: string, months: import("./calc.js").Month[] }} */
export function defaultState() {
  return { version: 1, lang: "ar", currency: "MAD", months: [] };
}

function getStorage() {
  try {
    if (typeof localStorage !== "undefined" && localStorage) return localStorage;
  } catch {
    // Accessing localStorage can throw (privacy mode, sandboxed iframe).
  }
  return null;
}

/**
 * Coerce a raw value to a field value: number >= 0, or null.
 * Accepts numbers and numeric strings (parsed with the CSV number rule).
 * @returns {number|null|undefined} undefined when the value is invalid (negative, NaN, garbage)
 */
export function coerceNumber(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === "number") return Number.isFinite(v) && v >= 0 ? v : undefined;
  if (typeof v === "string") {
    if (v.trim() === "") return null;
    const n = parseNumber(v);
    return n === undefined || n < 0 ? undefined : n;
  }
  return undefined;
}

/** Arabic-Indic and Persian digits and separators → "0-9", "." and ",". */
export function westernDigits(text) {
  return text
    .replace(/[\u0660-\u0669]/g, (d) => d.charCodeAt(0) - 0x660)
    .replace(/[\u06f0-\u06f9]/g, (d) => d.charCodeAt(0) - 0x6f0)
    .replace(/\u066b/g, ".")
    .replace(/[\u066c\u060c]/g, ",");
}

/** Every way a currency may be written next to a number, in lower case. */
export const UNITS = Object.freeze([...new Set(Object.entries(CURRENCIES)
  .flatMap(([code, c]) => [code, c.symbol, c.word, ...(c.also ?? [])]).map((u) => u.toLowerCase()))]);
// "ر.س" is also written "ر.س.": that last dot belongs to it, not to the number.
const ANY_UNIT = UNITS.map((u) => u.replace(/[.$]/g, "\\$&") + (u.includes(".") ? "\\.?" : "")).join("|");
const UNIT_BEFORE = new RegExp(`^(?:${ANY_UNIT})`, "i");
const UNIT_AFTER = new RegExp(`(?:${ANY_UNIT})$`, "i");
/** "12 DH 50": a currency inside a number, which is an error. */
export const UNIT_INSIDE = new RegExp(`\\d\\s?(?:${ANY_UNIT})\\s?\\d`, "i");

/** Remove the currency before and after a number, and the invisible direction marks Excel adds in Arabic. */
export function stripUnit(text) {
  return text.replace(/[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g, "").trim().replace(UNIT_BEFORE, "").replace(UNIT_AFTER, "").trim();
}

/**
 * Parse a localized number string per the CSV number rule above.
 * @returns {number|null|undefined} null for empty, undefined for unparseable. May be negative.
 */
export function parseNumber(text) {
  if (typeof text === "number") return Number.isFinite(text) ? text : undefined;
  if (typeof text !== "string") return undefined;
  let s = stripUnit(westernDigits(text).replace(/[\s\u00a0\u202f\u2009]/g, ""));
  if (s === "") return null;
  let negative = false;
  if (/^[-\u2212]/.test(s)) {
    negative = true;
    s = s.slice(1);
  }
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return undefined;
  const lastDot = s.lastIndexOf(".");
  const lastComma = s.lastIndexOf(",");
  let normalized;
  if (lastDot >= 0 && lastComma >= 0) {
    const dec = lastDot > lastComma ? "." : ",";
    const grp = dec === "." ? "," : ".";
    const [int, frac, more] = s.split(dec);
    // The part before the decimal mark must be grouped by thousands: "1,23.5" is a typo, not 123.5.
    if (more !== undefined || !/^\d{1,3}([.,]\d{3})+$/.test(int)) return undefined;
    normalized = `${int.split(grp).join("")}.${frac}`;
  } else if (lastComma >= 0) {
    if (/^[1-9]\d{0,2}(,\d{3})+$/.test(s)) normalized = s.replace(/,/g, "");
    else if (s.split(",").length === 2) normalized = s.replace(",", ".");
    else return undefined;
  } else if (lastDot >= 0) {
    const parts = s.split(".");
    if (parts.length === 2) normalized = s;
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) normalized = s.replace(/\./g, "");
    else return undefined;
  } else {
    normalized = s;
  }
  if (!/^(\d+\.?\d*|\.\d+)$/.test(normalized)) return undefined;
  const n = Number(normalized);
  if (!Number.isFinite(n)) return undefined;
  return negative ? -n : n;
}

/** Normalize one month object: valid id, every field number >= 0 or null, unknown keys dropped. */
function normalizeMonth(raw, strict) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    if (strict) throw new ImportError("badShape", { reason: "month" });
    return null;
  }
  const id = typeof raw.id === "string" ? raw.id.trim() : raw.id;
  if (!isMonthId(id)) {
    if (strict) throw new ImportError("badMonth", { value: preview(raw.id) });
    return null;
  }
  const m = emptyMonth(id);
  for (const k of FIELD_KEYS) {
    const v = coerceNumber(raw[k]);
    // Import (strict): a negative or non-numeric value is an error, as in CSV, so a bad file
    // never silently replaces the user's numbers with empty cells. Load (lenient): → null.
    if (v === undefined && strict) throw new ImportError("badCell", { month: id, column: k, value: preview(raw[k]) });
    m[k] = v === undefined ? null : v;
  }
  return m;
}

/** Dedupe by id (last wins) and sort ascending. */
function finalizeMonths(list) {
  const map = new Map();
  for (const m of list) if (m) map.set(m.id, m);
  return sortMonths([...map.values()]);
}

/**
 * Normalize an untrusted state-like value into a valid state.
 * Accepts a full state object or a bare months array.
 * strict=true throws ImportError on bad shape; strict=false falls back silently.
 */
export function normalizeState(raw, strict = false) {
  const base = defaultState();
  let obj = raw;
  if (Array.isArray(raw)) obj = { months: raw };
  if (!obj || typeof obj !== "object" || !Array.isArray(obj.months)) {
    if (strict) throw new ImportError("badShape", { reason: "months" });
    return base;
  }
  if (obj.version !== undefined && obj.version !== 1 && strict) {
    throw new ImportError("badShape", { reason: "version", value: obj.version });
  }
  return {
    version: 1,
    lang: LANGS.includes(obj.lang) ? obj.lang : base.lang,
    currency: CURRENCY_CODES.includes(obj.currency) ? obj.currency : base.currency,
    months: finalizeMonths(obj.months.map((m) => normalizeMonth(m, strict))),
  };
}

/** The saved text as it is, or null when there is none or it cannot be read. Never throws. */
export function readText(storage = getStorage()) {
  try {
    return storage?.getItem(STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
}

/** Saved text → state, or null when it does not hold one. Never throws. */
export function parseState(text) {
  try {
    const raw = JSON.parse(text);
    return Array.isArray(raw?.months ?? raw) ? normalizeState(raw, false) : null;
  } catch {
    return null;
  }
}

/**
 * Load state from localStorage. Never throws: missing, corrupt or unavailable → default state.
 * Corrupt individual months are dropped, bad values become null.
 * @param {Storage|null} [storage]  injectable for tests
 */
export function load(storage = getStorage()) {
  return parseState(readText(storage)) ?? defaultState();
}

/**
 * Two tabs changed the same saved state: keep both changes. What this tab changed since "base"
 * (the copy both started from) wins; everything else is the other tab's. A month deleted in one
 * tab stays when the other one changed it meanwhile: a month too many can be seen and deleted
 * again, lost numbers cannot.
 * @returns a new state that shares no month object with the three given
 */
export function mergeStates(base, mine, theirs) {
  const pick = (b, m, t) => (m === b ? t : m);
  const [inBase, inMine, inTheirs] = [base, mine, theirs].map((s) => new Map(s.months.map((m) => [m.id, m])));
  const months = [];
  for (const id of new Set([...inMine.keys(), ...inTheirs.keys()])) {
    const b = inBase.get(id);
    const m = inMine.get(id);
    const t = inTheirs.get(id);
    const only = m && t ? null : m ?? t;
    if (only && b && FIELD_KEYS.every((k) => only[k] === b[k])) continue; // deleted in the other copy
    const out = emptyMonth(id);
    for (const k of FIELD_KEYS) out[k] = only ? only[k] : pick(b ? b[k] : null, m[k], t[k]);
    months.push(out);
  }
  return {
    version: 1,
    lang: pick(base.lang, mine.lang, theirs.lang),
    currency: pick(base.currency, mine.currency, theirs.currency),
    months: sortMonths(months),
  };
}

/** Save state. Returns true on success, false if storage is unavailable or full. Never throws. */
export function save(state, storage = getStorage()) {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(normalizeState(state, false)));
    return true;
  } catch {
    return false;
  }
}

/** Remove saved state. Returns true on success. Never throws. */
export function clear(storage = getStorage()) {
  if (!storage) return false;
  try {
    storage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

/** Pretty JSON of the (normalized) state. */
export function exportJSON(state) {
  return JSON.stringify(normalizeState(state, false), null, 2);
}

/**
 * Parse and validate a JSON export (full state, or a bare months array).
 * Numbers given as strings are coerced; a negative or non-numeric value throws badCell
 * (same rule as CSV); unknown fields are ignored; months are deduped (last wins) and sorted.
 * @throws {ImportError} badJson | badShape | badMonth | badCell | tooLarge
 */
export function importJSON(text) {
  let raw;
  try {
    raw = JSON.parse(String(text).replace(/^\uFEFF/, ""));
  } catch {
    throw new ImportError("badJson");
  }
  const state = normalizeState(raw, true);
  checkMonthCount(state.months);
  return state;
}

/** Split CSV text into rows of cells (supports quotes, CRLF). Returns [{ cells, line }]. */
function parseCSVRows(text, sep) {
  const rows = [];
  let cells = [];
  let cell = "";
  let inQuotes = false;
  let line = 1;
  let rowLine = 1;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else inQuotes = false;
      } else {
        if (ch === "\n") line++;
        cell += ch;
      }
    } else if (ch === '"') inQuotes = true;
    else if (ch === sep) {
      cells.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      cells.push(cell);
      rows.push({ cells, line: rowLine });
      cells = [];
      cell = "";
      line++;
      rowLine = line;
    } else cell += ch;
  }
  if (cell !== "" || cells.length) {
    cells.push(cell);
    rows.push({ cells, line: rowLine });
  }
  return rows.filter((r) => r.cells.some((c) => c.trim() !== ""));
}

/**
 * Rows of cells (CSV or Excel) → months. The first row is the header: a "month" column (required)
 * and field columns, in any order and any subset; missing columns → null; unknown ones ignored.
 * @param {{ cells: (string|number)[], line: number }[]} rows
 * @param {Map<string, string>} [labels]  column titles in lower case → field key or "month"
 * @returns {import("./calc.js").Month[]} deduped (last wins), sorted ascending
 * @throws {ImportError} badHeader | badMonth | badCell | tooLarge
 */
export function importRows(rows, labels = new Map()) {
  if (rows.length === 0) throw new ImportError("badHeader", { reason: "empty" });
  const header = Array.from(rows[0].cells, (h) => {
    const name = String(h ?? "").trim().toLowerCase();
    return labels.get(name) ?? name;
  });
  // Titles saved in another encoding are unreadable: refuse the file instead of losing a column.
  if (header.some((h) => h.includes("\ufffd"))) throw new ImportError("badHeader", { reason: "encoding" });
  const monthCol = header.indexOf("month");
  if (monthCol < 0) throw new ImportError("badHeader", { reason: "noMonth" });
  const colOf = {};
  for (const k of FIELD_KEYS) {
    const idx = header.findIndex((h) => h.toLowerCase() === k.toLowerCase());
    if (idx >= 0) colOf[k] = idx;
  }
  const months = [];
  for (const { cells, line } of rows.slice(1)) {
    const id = String(cells[monthCol] ?? "").trim();
    if (!isMonthId(id)) throw new ImportError("badMonth", { line, value: preview(id) });
    const m = emptyMonth(id);
    for (const k of FIELD_KEYS) {
      if (colOf[k] === undefined) continue;
      const raw = cells[colOf[k]] ?? "";
      const v = coerceNumber(raw);
      if (v === undefined) throw new ImportError("badCell", { line, column: k, value: preview(raw) });
      m[k] = v;
    }
    months.push(m);
  }
  return checkMonthCount(finalizeMonths(months));
}

/** Parse a CSV of months (see the CSV number rule at the top of this file, and importRows). */
export function importCSV(text, labels) {
  const src = String(text ?? "").replace(/^\uFEFF/, "");
  const firstLine = src.split(/\r?\n/).find((l) => l.trim() !== "") ?? "";
  const sep = firstLine.includes(";") ? ";" : ",";
  return importRows(parseCSVRows(src, sep), labels);
}
