// Hamesh — "My numbers" data grid: HTML builder + cell parsing/formatting helpers.
// Event handling lives in app.js (delegated on the grid host), so the grid is only rebuilt on
// structural changes (months added/removed/renamed, language, import). Typing never rebuilds it.

import { FIELDS } from "../calc.js";
import { CURRENCIES, formatNumber, decimalMark } from "../format.js";
import { coerceNumber, westernDigits, stripUnit, UNITS, UNIT_INSIDE } from "../storage.js";
import { t, tHtml, esc, monthLabel } from "../i18n.js";
import { bdi } from "./report.js";

export const GROUPS = Object.freeze([
  { id: "pnl", label: "group.pl" },
  { id: "cash", label: "group.cash" },
  { id: "funnel", label: "group.cod" },
]);

const TRASH = `<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M6 2h4M2.5 4h11M4 4l.7 9.2a1 1 0 0 0 1 .8h4.6a1 1 0 0 0 1-.8L12 4M6.6 6.5v5M9.4 6.5v5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** Largest amount or count that can be typed: longer than any real month, short enough to read. */
export const MAX_VALUE = 999_999_999;
/** Fields that count orders: no decimals. */
const COUNT_FIELDS = new Set(FIELDS.filter((f) => f.group === "funnel").map((f) => f.key));

/** As many decimals as the currency has: cents or fils. */
function toUnit(n, currency) {
  const unit = 10 ** CURRENCIES[currency].decimals;
  return Math.round(n * unit) / unit;
}

/**
 * Read a typed number. Same rules as CSV import: "12,5" → 12.5, "12,000" / "12 000" → 12000.
 * @param {string} text
 * @param {string} [field] field key; order counts must be whole numbers
 * @param {string} [currency] how many decimals are kept: 3 for KWD, BHD and OMR, else 2
 * @returns {{ value: number|null } | { error: "invalid"|"tooBig"|"whole" }} value null = empty.
 *   The error is the end of an "input.*" message key.
 */
export function readCell(text, field, currency = "MAD") {
  const s = stripUnit(westernDigits(String(text ?? "")));
  if (s === "") return { value: null };
  const n = /^[\d\s.,]+$/.test(s) ? coerceNumber(s) : undefined;
  if (typeof n !== "number") return { error: "invalid" };
  if (n > MAX_VALUE) return { error: "tooBig" };
  if (COUNT_FIELDS.has(field) && !Number.isInteger(n)) return { error: "whole" };
  return { value: toUnit(n, currency) }; // as displayed
}

/** @returns {number|null|undefined} null = empty, undefined = invalid */
export function parseCell(text, field, currency) {
  return readCell(text, field, currency).value;
}

/**
 * A number with two meanings: "12.000" is read as 12, but many people write twelve thousand that way.
 * With thousandths (KWD, BHD, OMR) "12.345" is normal, and the doubt is "12,345" in French, read as
 * 12345. Order counts have no decimals, so for them it is always the dot. Only for what is typed or
 * pasted in a box: files are not asked about.
 * @returns {{ read: number, other: number } | null} null: only one meaning
 */
export function otherReading(text, field, currency = "MAD") {
  const s = stripUnit(westernDigits(String(text ?? "")));
  const thousandths = CURRENCIES[currency].decimals > 2 && !COUNT_FIELDS.has(field);
  if (thousandths && decimalMark() !== ",") return null;
  if (!(thousandths ? /^[1-9]\d{0,2},\d{3}$/ : /^[1-9]\d{0,2}\.\d{3}$/).test(s)) return null;
  return { read: toUnit(coerceNumber(s), currency), other: Number(thousandths ? s.replace(",", ".") : s.replace(".", "")) };
}

/** The question about such a number, as plain text. */
export const askText = (ask, currency) => t("ask.question", { read: displayValue(ask.read, currency), other: displayValue(ask.other, currency) });

/** The same under its box, with its one button, or "" when there is nothing to ask. */
export function askHtml(inputId, ask, currency = "MAD") {
  if (!ask) return "";
  const [read, other] = [ask.read, ask.other].map((v) => bdi(displayValue(v, currency)));
  return `<div class="ask" id="ask-${inputId}"><p id="ask-${inputId}-q">${tHtml("ask.question", { read, other })}</p><button type="button" class="ask-yes" data-action="use-other" data-for="${inputId}" aria-describedby="ask-${inputId}-q">${tHtml("ask.yes", { other })}</button></div>`;
}
/** What the box's aria-describedby starts with when there is a question. */
export const askRef = (inputId, ask) => (ask ? `ask-${inputId}-q ` : "");

/**
 * What typing leaves in a number box: digits, spaces and one "." or "," at a time. Anything else
 * ("/", "-", letters, a second dot) never gets in, and a leading "." reads "0.".
 * A currency inside the number stays (see typeUnit): without it "12 DH 50" would read 1250.
 * @returns {{ text: string, dropped: boolean }} dropped: a character was refused
 */
export function cleanTyped(text) {
  const marks = (s) => s.replace(/[^.,]/g, "").length;
  const western = westernDigits(text);
  if (UNIT_INSIDE.test(western)) return { text: western, dropped: false };
  const kept = western.replace(/[^\d.,\s]/g, "");
  const clean = kept
    .replace(/^\s+/, "")
    .replace(/[.,\s]{2,}/g, (run) => /[.,]/.exec(run)?.[0] ?? " ")
    .replace(/^[.,]/, "0$&");
  return { text: clean, dropped: kept !== western || marks(clean) < marks(kept) };
}

/**
 * A currency typed letter by letter: its letters never get in the box, but the dot of "ر.س" does,
 * and "12.5" becomes "12.5.". This tells when the currency is complete, so that dot can go.
 * Given the keys so far and the new one:
 * @returns {{ keys: string, whole: boolean }} keys: still the start of a currency, or "";
 *   whole: a currency is complete, so nothing was refused after all
 */
function typedUnit(keys, key) {
  const all = (keys + key).trim().toLowerCase();
  for (const k of [all, key.toLowerCase()]) {
    if (!/^[^\d.,\s]/.test(k)) continue;
    const whole = UNITS.some((u) => k === u || (u.includes(".") && k === `${u}.`));
    if (whole || UNITS.some((u) => u.startsWith(k))) return { keys: k, whole };
  }
  return { keys: "", whole: false };
}

/**
 * Follow a currency typed in a box, key by key.
 * @param {object} was   what the last call returned (any object with keys: "" to start)
 * @param {string} key   what was just typed
 * @param {string} text  the box after cleanTyped, and its caret
 * @returns {{ keys: string, whole: boolean, text: string, caret: number, box?: { text: string, caret: number } }}
 *   keys, whole: see typedUnit; text, caret: the box before the currency; box: what the box must become
 */
export function typeUnit(was, key, text, caret) {
  const digits = westernDigits(key).replace(/[^\d.,]/g, "");
  const before = was.whole ? was.text.slice(0, was.caret).trimEnd() : "";
  // A digit right after "12 DH": the currency is inside the number, so its letters come back.
  if (/\d$/.test(before) && /^\d/.test(digits) && caret === was.caret + digits.length && text.startsWith(before)) {
    const start = `${before} ${was.keys.toUpperCase()} ${digits}`;
    const box = { text: start + was.text.slice(was.caret), caret: start.length };
    return { keys: "", whole: false, ...box, box };
  }
  const { keys, whole } = typedUnit(was.keys, key);
  const goesOn = was.keys && keys.length > key.trim().length;
  const from = goesOn ? { text: was.text, caret: was.caret } : { text, caret };
  // "12.5 ر.س" is complete: its dot goes too.
  return { keys, whole, ...from, ...(whole && text !== from.text ? { box: from } : {}) };
}

/** Pasted text: only the currency around a number is removed; the rest is kept so it can be flagged. */
export function cleanPasted(text) {
  return stripUnit(westernDigits(text));
}

const decimalsOf = (v) => (String(v).split(".")[1] || "").length;

/**
 * Value shown while the cell is focused: no thousands separators. More than 2 decimals (from an
 * imported file) keep the ".", because "3,125" would be read back as 3125.
 */
export function rawValue(v) {
  if (typeof v !== "number" || !Number.isFinite(v)) return "";
  return decimalsOf(v) <= 2 ? String(v).replace(".", decimalMark()) : String(v);
}

/** Value shown when the cell is not focused (grouped, no currency sign; the currency sets the decimals). */
export function displayValue(v, currency = "MAD") {
  if (typeof v !== "number" || !Number.isFinite(v)) return "";
  return formatNumber(v, Math.min(decimalsOf(v), CURRENCIES[currency].decimals));
}

export const cellId = (monthId, field) => `cell-${monthId}-${field}`;

/**
 * @param {{ months: object[], currency?: string, groups: Record<string, boolean>, invalid: Map<string,string>, asks?: Map<string,object> }} model
 */
export function buildGrid(model) {
  const { months, currency, groups, invalid, asks } = model;
  const span = months.length + 2;

  const cols = `<colgroup><col class="c-label">${months.map(() => '<col class="c-month">').join("")}<col class="c-add"></colgroup>`;

  const head = `<thead><tr>
    <th scope="col"><span class="visually-hidden">${esc(t("numbers.field"))}</span></th>
    ${months
      .map((m) => {
        const label = monthLabel(m.id);
        return `<th scope="col" class="month-th" data-month="${m.id}">
          <div class="month-label-slot"><button type="button" class="month-btn" data-action="rename" data-month="${m.id}">${esc(label)}<span class="visually-hidden">, ${esc(t("numbers.renameMonth"))}</span></button></div>
          <div class="month-tools"><button type="button" class="icon-btn" data-action="delete-month" data-month="${m.id}">${TRASH}<span class="visually-hidden">${esc(t("numbers.deleteMonth", { month: label }))}</span></button></div>
        </th>`;
      })
      .join("")}
    <th scope="col" class="add-th"><button type="button" class="add-btn" data-action="add-month">${esc(t("numbers.addMonth"))}</button></th>
  </tr></thead>`;

  const bodies = GROUPS.map((g) => {
    const fields = FIELDS.filter((f) => f.group === g.id);
    const open = !!groups[g.id];
    const headRow = `<tbody class="group-head"><tr><th colspan="${span}" class="group-cell">
      <button type="button" class="group-btn" data-action="toggle-group" data-group="${g.id}" aria-expanded="${open}" aria-controls="grp-${g.id}">
        <span class="chev" aria-hidden="true">›</span><span>${esc(t(g.label))}</span>
        <span class="group-count">${esc(t("group.count", { n: fields.length }))}</span>
      </button></th></tr></tbody>`;
    const rows = fields
      .map((f) => {
        const name = t(`field.${f.key}`);
        const cells = months
          .map((m) => {
            const id = cellId(m.id, f.key);
            const bad = invalid.get(id);
            const value = bad !== undefined ? bad : displayValue(m[f.key], currency);
            const ask = asks?.get(id);
            const label = t("numbers.cellLabel", { field: name, month: monthLabel(m.id) });
            return `<td><input class="cell" id="${id}" type="text" inputmode="${g.id === "funnel" ? "numeric" : "decimal"}" autocomplete="off" spellcheck="false"
              placeholder="—" value="${esc(value)}" data-month="${m.id}" data-field="${f.key}"
              aria-label="${esc(label)}" aria-describedby="${askRef(id, ask)}help-${f.key}${bad !== undefined ? " grid-error" : ""}"${bad !== undefined ? ' aria-invalid="true"' : ""}>${askHtml(id, ask, currency)}</td>`;
          })
          .join("");
        return `<tr data-field="${f.key}">
          <th scope="row" class="field-th"><div class="field-wrap">
            <span class="field-name">${esc(name)}</span>
            <button type="button" class="help-btn" data-help="${f.key}" aria-expanded="false" aria-controls="help-pop" aria-label="${esc(t("help.button", { field: name }))}">?</button>
          </div><span class="visually-hidden" id="help-${f.key}">${esc(t(`help.${f.key}`))}</span></th>
          ${cells}<td class="add-td"></td></tr>`;
      })
      .join("");
    return `${headRow}<tbody id="grp-${g.id}"${open ? "" : " hidden"}>${rows}</tbody>`;
  }).join("");

  return `<div class="grid-scroll${CURRENCIES[currency ?? "MAD"].decimals > 2 ? " has-fils" : ""}" id="grid-scroll" tabindex="0" role="region" aria-labelledby="numbers-title">
    <table class="grid" style="inline-size:calc(var(--label-col) + ${months.length} * var(--month-col) + var(--add-col, 120px))"><caption class="visually-hidden">${esc(t("numbers.title"))}</caption>${cols}${head}${bodies}</table>
  </div>`;
}
