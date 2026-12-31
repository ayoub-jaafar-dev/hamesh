// Hamesh — persistence (localStorage) and import/export (JSON, CSV).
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
// optional currency word/symbol (MAD, DH, $, €) which are stripped. Then:
//   - both "." and "," present → the LAST of them is the decimal mark, the other is grouping
//        "12,000.50" → 12000.5     "12.000,50" → 12000.5     "1,23.5" → rejected
//   - only ","  → grouping if every "," is followed by exactly 3 digits ("12,000", "1,234,567")
//                 and the number does not start with 0 ("0,125" → 0.125),
//                 otherwise a single "," is the decimal mark ("12,5" → 12.5)
//   - only "."  → a single "." is the decimal mark ("12.5", "12.000" → 12);
//                 several dots are grouping ("1.234.567" → 1234567)
// Arabic digits and marks (٠-٩ ۰-۹ ٫ ٬ ،) are read as their Western equivalents.
// Negative numbers are rejected (all fields are >= 0). Unknown columns are ignored.
// exportCSV always writes plain numbers with "." decimals and no grouping, so it round-trips.
// ----------------------------------------------------------------------------------------

import { FIELD_KEYS, isMonthId, emptyMonth, sortMonths } from "./calc.js";

export const STORAGE_KEY = "hamesh:v1";
/** "ar" is Darija (the first language of the app, kept as is in saved data), "arb" Standard Arabic. */
export const LANGS = Object.freeze(["ar", "arb", "fr", "en"]);
export const CURRENCY_CODES = Object.freeze(["MAD", "USD", "EUR"]);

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

/** @returns {{ version: 1, lang: "ar"|"arb"|"fr"|"en", currency: "MAD"|"USD"|"EUR", months: import("./calc.js").Month[] }} */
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

/**
 * Parse a localized number string per the CSV number rule above.
 * @returns {number|null|undefined} null for empty, undefined for unparseable. May be negative.
 */
export function parseNumber(text) {
  if (typeof text === "number") return Number.isFinite(text) ? text : undefined;
  if (typeof text !== "string") return undefined;
  let s = westernDigits(text).replace(/[\s\u00a0\u202f\u2009]/g, "").replace(/^(MAD|DH|\$|€)|(MAD|DH|\$|€)$/gi, "");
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

/**
 * Load state from localStorage. Never throws: missing, corrupt or unavailable → default state.
 * Corrupt individual months are dropped, bad values become null.
 * @param {Storage|null} [storage]  injectable for tests
 */
export function load(storage = getStorage()) {
  if (!storage) return defaultState();
  try {
    const text = storage.getItem(STORAGE_KEY);
    if (!text) return defaultState();
    return normalizeState(JSON.parse(text), false);
  } catch {
    return defaultState();
  }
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

/**
 * A finite number as a plain decimal string, never in exponent notation
 * (String(1e21) is "1e+21" and String(1e-7) is "1e-7", which importCSV would reject).
 * Keeps every significant digit of String(n), so Number(plainNumber(n)) === n.
 */
export function plainNumber(n) {
  const s = String(n);
  if (!/e/i.test(s)) return s;
  const [mant, expText] = s.toLowerCase().split("e");
  const negative = mant.startsWith("-");
  const [int, frac = ""] = mant.replace(/^[-+]/, "").split(".");
  const digits = int + frac;
  const point = int.length + Number(expText);
  let body;
  if (point <= 0) body = `0.${"0".repeat(-point)}${digits}`;
  else if (point >= digits.length) body = digits + "0".repeat(point - digits.length);
  else body = `${digits.slice(0, point)}.${digits.slice(point)}`;
  return (negative ? "-" : "") + body;
}

function csvCell(v) {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * CSV with header `month,<FIELD_KEYS>`; null → empty cell; plain numbers with "." decimals.
 * Input is normalized first (like exportJSON), so every cell is a YYYY-MM id, a plain
 * non-negative number or empty: no cell can start with = + - @ (spreadsheet formula injection).
 */
export function exportCSV(months) {
  const lines = [["month", ...FIELD_KEYS].join(",")];
  for (const m of normalizeState({ months: Array.isArray(months) ? months : [] }, false).months) {
    lines.push([m.id, ...FIELD_KEYS.map((k) => (typeof m[k] === "number" && Number.isFinite(m[k]) ? plainNumber(m[k]) : null))].map(csvCell).join(","));
  }
  return lines.join("\n") + "\n";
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
 * Parse a CSV of months (see the CSV number rule at the top of this file).
 * Header must contain a "month" column (case-insensitive); field columns may be in any order
 * and any subset; missing columns → null; unknown columns ignored.
 * @returns {import("./calc.js").Month[]} deduped (last wins), sorted ascending
 * @throws {ImportError} badHeader | badMonth | badCell | tooLarge
 */
export function importCSV(text) {
  const src = String(text ?? "").replace(/^\uFEFF/, "");
  const firstLine = src.split(/\r?\n/).find((l) => l.trim() !== "") ?? "";
  const sep = firstLine.includes(";") ? ";" : ",";
  const rows = parseCSVRows(src, sep);
  if (rows.length === 0) throw new ImportError("badHeader", { reason: "empty" });
  const header = rows[0].cells.map((h) => h.trim().toLowerCase());
  const monthCol = header.indexOf("month");
  if (monthCol < 0) throw new ImportError("badHeader", { reason: "noMonth" });
  const colOf = {};
  for (const k of FIELD_KEYS) {
    const idx = header.indexOf(k.toLowerCase());
    if (idx >= 0) colOf[k] = idx;
  }
  const months = [];
  for (const { cells, line } of rows.slice(1)) {
    const id = (cells[monthCol] ?? "").trim();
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
