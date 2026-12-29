// Hamesh — "My numbers" data grid: HTML builder + cell parsing/formatting helpers.
// Event handling lives in app.js (delegated on the grid host), so the grid is only rebuilt on
// structural changes (months added/removed/renamed, language, import). Typing never rebuilds it.

import { FIELDS } from "../calc.js";
import { formatNumber } from "../format.js";
import { coerceNumber } from "../storage.js";
import { t, esc, monthLabel } from "../i18n.js";

export const GROUPS = Object.freeze([
  { id: "pnl", label: "group.pl" },
  { id: "cash", label: "group.cash" },
  { id: "funnel", label: "group.cod" },
]);

const TRASH = `<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M6 2h4M2.5 4h11M4 4l.7 9.2a1 1 0 0 0 1 .8h4.6a1 1 0 0 0 1-.8L12 4M6.6 6.5v5M9.4 6.5v5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/**
 * Parse a grid cell. Accepts digits, spaces and commas as thousands separators, one "." decimal.
 * @returns {number|null|undefined} null = empty, undefined = invalid
 */
export function parseCell(text) {
  // Same rules as CSV import: "12,5" → 12.5, "12,000" / "12 000" → 12000, rejects "-5", "abc", "1,2,3".
  const s = String(text ?? "").trim();
  if (s === "") return null;
  if (!/^[\d\s.,\u00a0\u202f]+$/.test(s)) return undefined;
  const n = coerceNumber(s);
  return typeof n === "number" ? n : undefined;
}

/** Value shown while the cell is focused (raw). */
export function rawValue(v) {
  return typeof v === "number" && Number.isFinite(v) ? String(v) : "";
}

/** Value shown when the cell is not focused (grouped, no currency). */
export function displayValue(v) {
  if (typeof v !== "number" || !Number.isFinite(v)) return "";
  const frac = (String(v).split(".")[1] || "").length;
  return formatNumber(v, Math.min(frac, 4));
}

export const cellId = (monthId, field) => `cell-${monthId}-${field}`;

/**
 * @param {{ months: object[], groups: Record<string, boolean>, invalid: Map<string,string> }} model
 */
export function buildGrid(model) {
  const { months, groups, invalid } = model;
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
            const value = bad !== undefined ? bad : displayValue(m[f.key]);
            const label = t("numbers.cellLabel", { field: name, month: monthLabel(m.id) });
            return `<td><input class="cell" id="${id}" type="text" inputmode="decimal" autocomplete="off" spellcheck="false"
              placeholder="—" value="${esc(value)}" data-month="${m.id}" data-field="${f.key}"
              aria-label="${esc(label)}" aria-describedby="help-${f.key}${bad !== undefined ? " grid-error" : ""}"${bad !== undefined ? ' aria-invalid="true"' : ""}></td>`;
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

  return `<div class="grid-scroll" id="grid-scroll" tabindex="0" role="region" aria-labelledby="numbers-title">
    <table class="grid" style="inline-size:calc(var(--label-col) + ${months.length} * var(--month-col) + var(--add-col, 120px))"><caption class="visually-hidden">${esc(t("numbers.title"))}</caption>${cols}${head}${bodies}</table>
  </div>`;
}
