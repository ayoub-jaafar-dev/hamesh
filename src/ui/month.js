// Hamesh — entering numbers one month at a time: the first-visit quick form, the month picker
// and the month form. HTML builders only; events live in app.js (delegated).
// The inputs share ids and the .cell class with the full table (grid.js), so both views use the
// same typing, validation and saving code. Only one of the two is in the page at a time.

import { FIELDS, sumMonths, netMargin, hasData, hasCashData, cashFlow, nextMonthId, shiftMonth, isMonthId } from "../calc.js";
import { CURRENCIES, symbolFirst, formatPct } from "../format.js";
import { t, tHtml, esc, monthLabel } from "../i18n.js";
import { GROUPS, cellId, displayValue, parseCell, askHtml, askRef } from "./grid.js";
import { bdi, renderCut, renderVerdictLine, signedMoneyText } from "./report.js";

/** The 5 questions of the first visit. "expenses" stands for everything else (tools, tax…). */
export const QUICK_FIELDS = Object.freeze(["revenue", "productCost", "ads", "shipping", "expenses"]);

/** Input with its currency next to it. Always LTR so "12,000 DH" reads the same in every language. */
function moneyInput(currency, attrs) {
  const c = CURRENCIES[currency];
  const unit = `<span class="unit-tag" aria-hidden="true">${esc(c.symbol)}</span>`;
  const input = `<input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" ${attrs}>`;
  return `<span class="money-in${c.symbol.length > 2 ? " is-code" : ""}">${symbolFirst(currency) ? unit + input : input + unit}</span>`;
}

/** Where the message about one input shows: right under it, not at the end of the page. */
const errorSlot = (inputId) => `<p class="field-err" id="err-${inputId}" aria-live="polite"></p>`;

// ---------- First visit ----------
export function buildQuickForm({ currency, monthId, monthIds, values, example, asks }) {
  const shown = (text) => {
    const v = parseCell(text, undefined, currency);
    return v === undefined ? text : displayValue(v, currency);
  };
  const rows = QUICK_FIELDS.map((k) => `<div class="q-row">
      <label for="quick-${k}">${esc(t(`quick.${k}`))}</label>
      <p class="q-help" id="quick-${k}-h">${esc(t(`quick.${k}.h`))}</p>
      ${moneyInput(currency, `id="quick-${k}" class="quick-in" data-field="${k}" placeholder="${esc(displayValue(example[k], currency))}" value="${esc(shown(values[k]))}" aria-describedby="${askRef(`quick-${k}`, asks?.get(`quick-${k}`))}quick-${k}-h err-quick-${k}"`)}
      ${errorSlot(`quick-${k}`)}${askHtml(`quick-${k}`, asks?.get(`quick-${k}`), currency)}
    </div>`).join("");
  return `<div class="q-row q-month"><label for="quick-month">${esc(t("quick.month"))}</label>
      <select id="quick-month" class="select">${monthIds
        .map((id) => `<option value="${id}"${id === monthId ? " selected" : ""}>${esc(monthLabel(id))}</option>`).join("")}</select></div>
    ${rows}
    <button type="submit" class="btn btn-primary btn-big">${esc(t("quick.submit"))}</button>`;
}

/** Live result next to the quick form: the example until sales are typed, then the user's own. */
export function renderQuickResult(ctx, month, isExample) {
  const cut = renderCut(ctx, sumMonths([month]));
  if (!cut) return "";
  const costs = QUICK_FIELDS.slice(1).some((k) => month[k] > 0);
  return `<div class="sheet-head"><p class="range"><span class="tag${isExample ? "" : " is-yours"}">${esc(t(isExample ? "quick.example" : "quick.yours"))}</span></p></div>
    ${renderVerdictLine(ctx, cut.net, "p")}${cut.strip}${costs ? cut.list : `<p class="muted-line">${esc(t("quick.addCosts"))}</p>`}`;
}

// ---------- Month picker + form ----------
export function buildMonthPicker(months, selected) {
  const desc = [...months].reverse();
  const next = nextMonthId(months[months.length - 1].id);
  const prev = shiftMonth(months[0].id, -1);
  const add = (id, action) => (isMonthId(id)
    ? `<li><button type="button" class="month-pill is-add" data-action="${action}"><span>${esc(t("numbers.addNext", { month: monthLabel(id) }))}</span></button></li>` : "");
  return `<ul class="month-pills" aria-label="${esc(t("numbers.pick"))}">${add(next, "add-month")}${desc
    .map((m) => `<li><button type="button" class="month-pill" data-action="pick-month" data-month="${m.id}" aria-pressed="${m.id === selected}">
      <span>${esc(monthLabel(m.id))}</span><span class="pill-net" data-net="${m.id}">${pillNet(m)}</span></button></li>`)
    .join("")}${add(prev, "add-prev")}</ul>`;
}

/** Net margin under a month's name, or "empty". */
export function pillNet(m) {
  if (!hasData(m)) return esc(t("numbers.empty"));
  const v = netMargin(sumMonths([m]));
  return `<span class="${typeof v === "number" ? (v < 0 ? "is-neg" : "is-pos") : ""}">${bdi(formatPct(v))}</span>`;
}

export function buildMonthForm({ month, currency, invalid, codOpen, prevId, asks }) {
  const field = (f) => {
    const id = cellId(month.id, f.key);
    const bad = invalid.get(id);
    const ask = asks?.get(id);
    const attrs = `class="cell fin" id="${id}" placeholder="0" value="${esc(bad !== undefined ? bad : displayValue(month[f.key], currency))}" data-month="${month.id}" data-field="${f.key}" aria-describedby="${askRef(id, ask)}help-${f.key} err-${id}"${bad !== undefined ? ' aria-invalid="true"' : ""}`;
    const input = f.group === "funnel"
      ? `<span class="money-in"><input type="text" inputmode="numeric" autocomplete="off" spellcheck="false" ${attrs}></span>`
      : moneyInput(currency, attrs);
    return `<div class="field" data-field="${f.key}"><div><label for="${id}">${esc(t(`field.${f.key}`))}</label>
      <p class="q-help" id="help-${f.key}">${tHtml(`help.${f.key}`)}</p></div>${input}${errorSlot(id)}${askHtml(id, ask, currency)}</div>`;
  };
  const groups = GROUPS.map((g) => {
    const fields = FIELDS.filter((f) => f.group === g.id).map(field).join("");
    return g.id === "funnel"
      ? `<details class="fgroup" id="cod-group"${codOpen ? " open" : ""}><summary>${tHtml(g.label)}</summary>${fields}</details>`
      : `<section class="fgroup"><h4>${esc(t(g.label))}</h4>${fields}</section>`;
  }).join("");
  return `<div class="month-layout"><div class="month-form">
      <div class="month-head month-th" data-month="${month.id}"><div class="month-label-slot"><h3>${esc(monthLabel(month.id))}</h3></div>
        <button type="button" class="link-btn" data-action="rename" data-month="${month.id}">${esc(t("numbers.renameMonth"))}</button>
        <button type="button" class="link-btn is-neg" data-action="delete-month" data-month="${month.id}">${esc(t("numbers.deleteThis"))}</button></div>
      ${groups}
      <div class="month-next"><button type="button" class="btn btn-primary" data-action="show-result">${esc(t("month.result"))}</button>
        ${prevId && isMonthId(prevId) ? `<button type="button" class="btn btn-secondary" data-action="add-prev">${esc(t("month.addPrev", { month: monthLabel(prevId) }))}</button>` : ""}</div></div>
    <aside class="month-live"><div class="sheet" id="month-live"></div></aside></div>`;
}

/** The selected month's own result, refreshed while typing. */
export function renderMonthLive(ctx, month) {
  const totals = sumMonths([month]);
  const cut = renderCut(ctx, totals);
  if (!cut) return `<p class="muted-line">${esc(t("numbers.liveEmpty"))}</p>`;
  const cash = cashFlow(totals).net;
  return `${renderVerdictLine(ctx, cut.net, "p")}${cut.strip}${cut.list}${hasCashData(totals)
    ? `<dl class="facts"><div><dt>${esc(t("fact.cash"))}</dt><dd class="${cash < 0 ? "is-neg" : "is-pos"}">${bdi(signedMoneyText(ctx, cash))}</dd></div></dl>` : ""}`;
}
