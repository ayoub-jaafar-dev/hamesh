// Hamesh — app entry: state, rendering, events.
// Three views (result, details, numbers), one visible at a time; before any numbers exist the
// result view shows the 5-question quick form instead.
// Rendering strategy: the report is rebuilt from state on every change; the forms and the table
// are rebuilt only on structural changes, so typing never loses focus.

import { FIELDS, FIELD_KEYS, emptyMonth, hasData, sortMonths, reportQuarters, nextMonthId, shiftMonth, monthIdOf, isMonthId } from "./calc.js";
import { load, save, readText, parseState, normalizeState, mergeStates, exportJSON, importJSON, importCSV, importRows, ImportError, MAX_MONTHS, MAX_IMPORT_BYTES, CURRENCY_CODES } from "./storage.js";
import { writeXlsx, readXlsx, isXlsx } from "./xlsx.js";
import { sampleMonths } from "./sample.js";
import { t, tHtml, setLang, getLang, isArabic, LANGUAGES, columnTitles, columnLabels, monthLabel, esc } from "./i18n.js";
import { CURRENCIES, formatNumber } from "./format.js";
import { renderResult, periodOptions, hundredText, hundredPlain, renderDiagnosis, renderWaterfall, renderQuarters, renderCash, quarterOptionLabel } from "./ui/report.js";
import { buildGrid, parseCell, readCell, cleanTyped, cleanPasted, typeUnit, otherReading, askText, askHtml, MAX_VALUE, rawValue, displayValue, cellId, GROUPS } from "./ui/grid.js";
import { QUICK_FIELDS, buildQuickForm, renderQuickResult, buildMonthPicker, buildMonthForm, renderMonthLive, pillNet } from "./ui/month.js";
import { showToast, hideToast, confirmDialog } from "./ui/feedback.js";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ---------- State ----------
const state = load();
if (state.months.length === 0) state.months = [emptyMonth(monthIdOf())];
// What this tab last read or wrote: the saved text, and a copy of the state at that moment.
let stored = readText();
let base = normalizeState(state);

const ui = {
  groups: { pnl: true, cash: true, funnel: hasFunnelData() },
  wfQuarter: null,
  wfAnimate: true,
  invalid: new Map(), // cellId → raw text the user typed
  lastError: null, // cellId whose message is shown
  asks: new Map(), // input id → { text, read, other }: a number with two meanings, until it is settled
  demoAsks: new Map(), // the same for the user's own months, while the example shop is shown
  refused: null, // id of the input that just refused a character
  swipeSeen: false,
  hadData: null,
  view: "result", // "result" | "details" | "numbers"
  period: 3, // months in the result
  fresh: true, // play the strip's one-time "cut" animation
  mode: "form", // numbers view: "form" (month by month) | "table"
  month: null, // month open in the form
  stale: { result: true, details: true }, // views to redraw when next shown
  demo: null, // the user's own months, kept aside while the example shop is shown
  quick: { month: defaultQuickMonth(), values: {} },
  holdQuick: false, // another tab saved numbers while the quick form was being filled: keep the form
};
const VIEWS = ["result", "details", "numbers"];

/** The last finished month, except near the end of a month, when it is that month. */
function defaultQuickMonth() {
  const now = monthIdOf();
  return new Date().getDate() >= 25 ? now : shiftMonth(now, -1);
}

function hasFunnelData() {
  return state.months.some((m) => ["orders", "confirmed", "delivered"].some((k) => typeof m[k] === "number"));
}
const anyData = () => !ui.holdQuick && state.months.some(hasData);
const hasValue = (m) => FIELD_KEYS.some((k) => typeof m[k] === "number");
const anyValue = (months = state.months) => months.some(hasValue);
const findMonth = (id) => state.months.find((m) => m.id === id);

// ---------- Persistence ----------
let saveTimer = null;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 300);
}
/** The example shop is never written: only the language and currency are kept. */
const ownState = () => (ui.demo ? { ...state, months: ui.demo } : state);
function saveNow() {
  clearTimeout(saveTimer);
  saveTimer = null;
  sync();
  const ok = save(ownState());
  if (ok) {
    stored = readText();
    base = normalizeState(ownState());
  }
  const el = $("#save-status");
  if (ok && (ui.demo || !anyValue())) {
    el.textContent = ""; // nothing entered yet: only the language or currency was stored
  } else if (ok) {
    const d = new Date();
    const time = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    el.innerHTML = esc(t("numbers.saved", { time: "\u0000" })).replace("\u0000", `<bdi class="num">${time}</bdi>`);
  } else {
    el.textContent = t("numbers.saveFailed");
  }
}

/**
 * Take over what another tab saved. Each tab writes the whole state, so without this the tab that
 * saves last would silently undo the other one. It never saves: two tabs cannot answer each other.
 */
function sync() {
  const text = readText();
  if (text === stored) return;
  const theirs = parseState(text);
  // Removed, blocked or unreadable: what is on screen may be the only copy left, so it stays.
  if (!theirs) return;
  const mine = normalizeState(ownState());
  const next = mergeStates(base, mine, theirs);
  if (!next.months.length) next.months = [emptyMonth(monthIdOf())];
  stored = text;
  base = theirs;
  const differs = (key) => JSON.stringify(next[key]) !== JSON.stringify(mine[key]);
  const newMonths = differs("months");
  const newLabels = differs("lang") || differs("currency");
  if (!newMonths && !newLabels) return;

  // Numbers half typed in the quick form would vanish with it: the form stays until it is sent or left.
  ui.holdQuick = ui.view === "result" && !anyData() && Object.values(ui.quick.values).some((v) => v.trim());
  if (ui.demo) ui.demo = next.months;
  else state.months = next.months;
  state.currency = next.currency;
  state.lang = next.lang;
  setLang(next.lang);
  if (differs("lang")) $("#save-status").textContent = ""; // it was in the old language
  for (const k of [...ui.invalid.keys()]) if (!findMonth(k.slice(5, 12))) ui.invalid.delete(k);
  if (differs("currency")) forgetAsks();
  // An "undo" would put old numbers back among the other tab's.
  if (newMonths && !ui.demo && anyValue() && $(".toast-action")) hideToast();
  closeHelp();
  keepPlace(() => {
    applyStaticText();
    // A month being renamed is redrawn when that ends.
    if (!document.activeElement?.matches(".rename-input")) renderNumbers();
    renderReport();
    if (newLabels && !anyData()) renderQuick();
  });
}

/** Redraw without moving the reader: same scroll, same focus, same text and caret in the box. */
function keepPlace(redraw) {
  const view = ui.view;
  const y = window.scrollY;
  const rows = ["#grid-scroll", ".month-pills", "#quarters-body .table-scroll"].map((sel) => [sel, $(sel)?.scrollLeft]);
  const old = document.activeElement;
  const isBox = old?.matches(".cell, .quick-in");
  const typed = isBox && { text: old.value, caret: [old.selectionStart, old.selectionEnd, old.selectionDirection] };
  redraw();
  if (old && !old.isConnected) {
    // Buttons have no id, but their data attributes say which one it is.
    const data = [...old.attributes].filter((a) => a.name.startsWith("data-")).map((a) => `[${a.name}="${CSS.escape(a.value)}"]`);
    const el = old.id ? document.getElementById(old.id) : data.length ? $(old.localName + data.join("")) : null;
    el?.focus({ preventScroll: true });
    // Entering a box selects it all, and the next digit would replace what is half typed. Only a
    // number the other tab changed is shown anew.
    const { month, field } = old.dataset;
    if (el && isBox && (!month || ui.invalid.has(el.id) || parseCell(typed.text, field, state.currency) === findMonth(month)[field])) {
      el.value = typed.text;
      el.setSelectionRange(...typed.caret);
    }
  }
  if (ui.view !== view) return;
  for (const [sel, x] of rows) {
    const el = $(sel);
    if (!el || !x) continue;
    if (el.scrollLeft !== x) el.dataset.programmatic = "1"; // not a swipe of the user's
    el.scrollLeft = x;
  }
  window.scrollTo(0, y);
}

// ---------- Typing numbers ----------
const NO_UNIT = Object.freeze({ keys: "", whole: false, text: "", caret: 0 });
let unitTyped = NO_UNIT; // a currency being typed (see typeUnit)
/**
 * Keep what cannot be part of a number out of the box while typing. Pasted text is not cut:
 * "-5" or "12/5" must be flagged, not turned into another number.
 */
function filterInput(input, e) {
  if (e.isComposing) return; // cleaned on compositionend: rewriting now would confuse the keyboard
  const type = e.inputType ?? "";
  const typed = e.type === "compositionend" || type === "insertText" || type === "insertCompositionText";
  if (!typed && !type.startsWith("insertFrom")) return; // deleting, undo…
  const clean = typed ? cleanTyped : (text) => ({ text: cleanPasted(text), dropped: false });
  const { text, dropped } = clean(input.value);
  if (text !== input.value) {
    const caret = clean(input.value.slice(0, input.selectionStart ?? input.value.length)).text.length;
    input.value = text;
    input.setSelectionRange(caret, caret);
  }
  unitTyped = typed ? typeUnit(unitTyped, e.data ?? "", input.value, input.selectionStart) : NO_UNIT;
  const { box, whole } = unitTyped;
  if (box) {
    input.value = box.text;
    input.setSelectionRange(box.caret, box.caret);
  }
  if (whole) noteRefused(null); // its letters are not in the box, but nothing was refused
  else if (dropped) noteRefused(input.id);
}

/**
 * Entering a box shows the plain number, all of it selected, so typing replaces it. Without the
 * selection, changing the value here makes "55" typed over "29,200" read 2,920,055.
 */
function enterBox(input, value) {
  unitTyped = NO_UNIT;
  if (value !== undefined) input.value = rawValue(value);
  input.select();
}
/** A mouse click ends by placing the caret: select again when it is the click that entered the box. */
function keepSelectionOnClick(root, selector) {
  let entered = null;
  root.addEventListener("pointerdown", (e) => (entered = e.target.matches(selector) && e.target !== document.activeElement ? e.target : null));
  root.addEventListener("click", (e) => {
    if (e.target === entered && entered.selectionStart === entered.selectionEnd) entered.select();
    entered = null;
  });
}

let refusedTimer = null;
/** Say for a few seconds why a character did not appear. */
function noteRefused(id) {
  const show = (v) => {
    ui.refused = v;
    showQuickErrors();
    setGridError();
  };
  clearTimeout(refusedTimer);
  refusedTimer = setTimeout(show, 4000, null);
  show(id);
}

// ---------- A number with two meanings ----------
/** After every change of a number: ask about it, or drop the question about the one before. */
function noteAsk(input) {
  const found = otherReading(input.value, input.dataset.field, state.currency);
  if (found) ui.asks.set(input.id, { ...found, text: input.value });
  else if (!ui.asks.delete(input.id)) return;
  const ask = ui.asks.get(input.id);
  const holder = document.createElement("template");
  holder.innerHTML = askHtml(input.id, ask, state.currency);
  document.getElementById(`ask-${input.id}`)?.remove();
  (document.getElementById(`err-${input.id}`) ?? input).after(holder.content);
  describe(input, `ask-${input.id}-q`, !!ask);
  announce(ask ? askText(ask, state.currency) : "");
}

/** The button: the other number goes in the box, as if it had been typed. */
function useOther(id) {
  const ask = ui.asks.get(id);
  const input = document.getElementById(id);
  if (!ask || !input) return;
  const top = input.getBoundingClientRect().top;
  // The button is about to go: whoever pressed it from the keyboard continues from its box.
  if (document.activeElement?.dataset.for === id) input.focus({ preventScroll: true });
  input.value = rawValue(ask.other);
  if (input.matches(".cell")) onCellInput(input);
  else onQuickInput(input);
  if (input === document.activeElement) input.select();
  else input.value = displayValue(ask.other, state.currency);
  // The result above the form may have grown by a line: the box stays where it was on the screen.
  window.scrollBy({ top: input.getBoundingClientRect().top - top, behavior: "instant" });
  announce(displayValue(ask.other, state.currency));
}

/** Questions stay while their number does: another tab, an import or a deleted month may change it. */
function dropOldAsks() {
  for (const [id, ask] of ui.asks) {
    const now = id.startsWith("quick-") ? ui.quick.values[id.slice(6)] === ask.text
      : ui.invalid.has(id) ? ui.invalid.get(id) === ask.text
      : findMonth(id.slice(5, 12))?.[id.slice(13)] === ask.read;
    if (!now) ui.asks.delete(id);
  }
}
/** Another currency, another meaning. */
function forgetAsks() {
  ui.asks = new Map();
  ui.demoAsks = new Map();
}

let announceTimer = null;
/** For screen readers only. The text goes after a while, so it is not found again at the end of the page. */
function announce(text) {
  clearTimeout(announceTimer);
  setText($("#ask-status"), text);
  announceTimer = setTimeout(() => setText($("#ask-status"), ""), 8000);
}
/** Add or remove one id in an input's description. */
function describe(input, id, on) {
  const ids = (input.getAttribute("aria-describedby") ?? "").split(" ").filter((x) => x && x !== id);
  input.setAttribute("aria-describedby", (on ? (id.startsWith("ask-") ? [id, ...ids] : [...ids, id]) : ids).join(" "));
}

const inputError = (code) => t(`input.${code}`, { max: formatNumber(MAX_VALUE) });
/** Set only when different, so screen readers do not repeat a message on every key. */
const setText = (el, text) => el.textContent !== text && (el.textContent = text);

// ---------- Static text ----------
function applyStaticText() {
  const lang = getLang();
  const amount = { hundred: hundredPlain(context()), unit: CURRENCIES[state.currency].word };
  document.documentElement.lang = LANGUAGES[lang].tag;
  document.documentElement.dir = LANGUAGES[lang].dir;
  document.title = `${t("app.name")} · ${t("app.promise", amount)}`;
  $$("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n, amount)));
  $$("[data-i18n-aria]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.i18nAria)));
  $("#empty .start-copy p").innerHTML = tHtml("empty.intro", { hundred: hundredText(context()) });
  applyCurrencyMenu(lang);
  $("#lang-select").value = lang;
  $("#numbers-subtitle").textContent = t("numbers.subtitle", { currency: t(`cur.${state.currency}`) });
  const date = lang === "fr" ? today().split("-").reverse().join("/") : today();
  $("#print-meta").textContent = `${t("print.generated", { date })} · ${t("print.currency", { currency: t(`cur.${state.currency}`) })}`;
}

/** "SAR · Saudi riyal" in the list, and only the short form when it is closed: a phone has no room for more. */
function applyCurrencyMenu(lang) {
  const short = (code) => (CURRENCIES[code].sign ? code : CURRENCIES[code].symbol);
  const select = $("#currency-select");
  if (select.dataset.lang !== lang) { // not on every change: another tab's must not close an open list
    select.innerHTML = CURRENCY_CODES.map((c) => `<option value="${c}">${esc(`${short(c)} · ${t(`menu.${c}`)}`)}</option>`).join("");
    select.dataset.lang = lang;
  }
  select.value = state.currency;
  $("#currency-short").textContent = short(state.currency);
}

// ---------- Report ----------
function context() {
  return {
    lang: getLang(),
    currency: state.currency,
    months: state.months,
    quarters: reportQuarters(state.months),
  };
}

function renderReport() {
  const ctx = context();
  const has = anyData();
  const values = anyValue();

  $("#empty").hidden = has;
  $$(".result").forEach((s) => (s.hidden = !has));
  $("#demo-bar").hidden = !ui.demo;
  $("#files").hidden = !!ui.demo;
  // Nothing to browse before the first numbers: the quick form is the whole page.
  showTabs(values || ui.view === "numbers");
  $('.tab[data-view="details"]').hidden = !has;
  $$('[data-action="export-json"], [data-action="export-excel"]').forEach((b) => (b.closest("li").hidden = !values));
  $("#numbers-actions").hidden = !!ui.demo;
  $('[data-action="clear"]').hidden = !values;
  $("#leave-demo").textContent = t(ui.demo && anyValue(ui.demo) ? "demo.back" : "demo.leave");
  if (!has && ui.view === "details") setView("result");

  if (ui.hadData === false && has) ui.wfAnimate = true;
  if (!has && ui.hadData !== false) renderQuick();
  ui.hadData = has;
  if (!has) return;
  ui.stale = { result: true, details: true };
  renderView();
}

/** Redraw the view on screen if its numbers changed. The other one waits until it is opened. */
function renderView(view = ui.view) {
  if (!ui.stale[view] || !anyData()) return;
  ui.stale[view] = false;
  const ctx = context();
  if (view === "result") renderResultView(ctx);
  else renderDetailsView(ctx);
}

function renderResultView(ctx) {
  const opts = periodOptions(ctx.months);
  const period = opts.includes(ui.period) ? ui.period : opts[opts.length - 1];
  $("#overview-body").innerHTML = renderResult(ctx, period);
  $("#overview-body").classList.toggle("is-fresh", ui.fresh);
  ui.fresh = false;

  const diag = renderDiagnosis(ctx);
  $("#diagnosis-title").textContent = diag.title;
  $("#diagnosis-body").innerHTML = diag.html;
}

function renderDetailsView(ctx) {
  renderWaterfallSection(ctx);
  $("#quarters-body").innerHTML = renderQuarters(ctx);
  $("#cash-body").innerHTML = renderCash(ctx);
  bindScrollShadows();
  alignColumns();
  // The latest quarter is the one to check: on narrow screens show it, not the oldest.
  scrollToLatest($("#quarters-body .table-scroll"));
}

// ---------- Views ----------
function showTabs(on) {
  $("#tabs").hidden = !on;
  document.body.classList.toggle("has-tabs", on);
}

function setView(view, { push = false, top = true } = {}) {
  if (!VIEWS.includes(view)) return;
  if (view === "details" && !anyData()) view = "result";
  const changed = ui.view !== view;
  ui.view = view;
  document.body.dataset.view = view;
  $$(".tab").forEach((a) => (a.dataset.view === view ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  if (push && location.hash !== `#${view}`) history.pushState(null, "", `#${view}`);
  if (!changed) return;
  closeHelp();
  showTabs(anyValue() || view === "numbers");
  if (ui.holdQuick) {
    ui.holdQuick = false;
    renderReport();
  }
  renderView();
  // Widths can only be measured while visible.
  alignColumns();
  if (view === "details") scrollToLatest($("#quarters-body .table-scroll"));
  if (view === "numbers") {
    updateSwipeHint();
    if (ui.mode === "table") scrollToLatest($("#grid-scroll"), $$("#grid-scroll .month-th").pop());
  }
  if (top) window.scrollTo(0, 0);
}

// ---------- First visit: 5 questions, live answer ----------
/** The example month in quick-form shape: tools, expenses and tax asked as one figure. */
const quickExample = (() => {
  const m = sampleMonths().pop();
  return { ...emptyMonth(m.id), revenue: m.revenue, productCost: m.productCost, ads: m.ads, shipping: m.shipping, expenses: m.tools + m.expenses + m.tax };
})();

function renderQuick() {
  dropOldAsks();
  const now = monthIdOf();
  $("#quick-form").innerHTML = buildQuickForm({
    currency: state.currency,
    monthId: ui.quick.month,
    monthIds: Array.from({ length: 13 }, (_, i) => shiftMonth(now, -i)),
    values: ui.quick.values,
    example: quickExample,
    asks: ui.asks,
  });
  showQuickErrors();
  renderQuickSide();
}

function quickMonth() {
  const m = emptyMonth(ui.quick.month);
  let invalid = null;
  for (const k of QUICK_FIELDS) {
    const v = parseCell(ui.quick.values[k], k, state.currency);
    if (v === undefined) invalid ??= k;
    else m[k] = v;
  }
  return { month: m, invalid };
}

function renderQuickSide() {
  const { month } = quickMonth();
  const own = month.revenue > 0;
  $("#quick-result").innerHTML = renderQuickResult(context(), own ? month : quickExample, !own);
}

function onQuickInput(input) {
  ui.quick.values[input.dataset.field] = input.value;
  noteAsk(input);
  showQuickErrors();
  renderQuickSide();
}

/** Message under each question that needs one. */
function showQuickErrors({ needRevenue = false } = {}) {
  for (const k of QUICK_FIELDS) {
    const input = $(`#quick-${k}`);
    if (!input) return;
    const { error } = readCell(ui.quick.values[k], k, state.currency);
    const missing = needRevenue && k === "revenue";
    if (error || missing) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
    setText($(`#err-quick-${k}`), error ? inputError(error) : missing ? t("quick.needRevenue") : ui.refused === input.id ? inputError("digits") : "");
  }
}

function submitQuick() {
  const { month, invalid } = quickMonth();
  const wrong = invalid ?? (month.revenue > 0 ? null : "revenue");
  if (wrong) {
    showQuickErrors({ needRevenue: !invalid });
    $(`#quick-${wrong}`).focus();
    return;
  }
  const entered = Object.fromEntries(QUICK_FIELDS.filter((k) => month[k] !== null).map((k) => [k, month[k]]));
  const merged = { ...(findMonth(month.id) ?? month), ...entered };
  state.months = sortMonths([...state.months.filter((m) => m.id !== month.id && hasValue(m)), merged]);
  for (const k of QUICK_FIELDS) { // a question still open moves to the month form
    const ask = ui.asks.get(`quick-${k}`);
    if (ask) ui.asks.set(cellId(month.id, k), ask);
  }
  ui.quick.values = {};
  ui.holdQuick = false;
  ui.month = month.id;
  ui.fresh = true;
  renderNumbers();
  renderReport();
  saveNow();
  window.scrollTo(0, 0);
  $("#main").focus({ preventScroll: true });
}

/**
 * Size columns so that, scrolled to the end, a whole number of them fits next to the sticky
 * label column: no half-hidden month or quarter whose digits could be misread.
 */
function alignColumns() {
  const grid = $("#grid-scroll");
  const month = grid && $(".month-th", grid);
  if (month && grid.clientWidth) {
    // Measured without resetting the width first: narrowing it would clamp the scroll position.
    const m = month.offsetWidth;
    const free = grid.clientWidth - $("thead th:first-child", grid).offsetWidth;
    const months = m * $$(".month-th", grid).length;
    const add = 120 + (((free - 120) % m) + m) % m;
    // Only when it scrolls, and not on a narrow screen, where it would push the latest month out.
    const align = months + 120 > free + 1 && free - add >= m;
    grid.style.setProperty("--add-col", `${align ? add : 120}px`);
  }
  const quarters = $("#quarters-body .table-scroll");
  if (quarters && quarters.clientWidth) {
    const at = quarters.scrollLeft;
    quarters.style.setProperty("--q-col", "112px");
    if (quarters.scrollWidth > quarters.clientWidth + 1) {
      const free = quarters.clientWidth - $("thead th:first-child", quarters).offsetWidth;
      const widest = Math.max(...$$("thead th.num-cell", quarters).map((th) => th.offsetWidth));
      const fit = Math.floor(free / widest);
      if (fit >= 1) quarters.style.setProperty("--q-col", `${free / fit}px`);
    }
    quarters.scrollLeft = at;
    $("#q-swipe-hint").hidden = quarters.scrollWidth <= quarters.clientWidth + 1;
  }
}

/**
 * Scroll a horizontal region so its latest column sits right after the sticky label column
 * (or to the inline-end when no target column is given), in both directions.
 */
function scrollToLatest(sc, target) {
  if (!sc || sc.scrollWidth <= sc.clientWidth + 1) return;
  const before = sc.scrollLeft;
  const rtl = document.documentElement.dir === "rtl";
  sc.dataset.programmatic = "1";
  const label = sc.querySelector("thead th:first-child");
  if (target && label) {
    const l = label.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    sc.scrollLeft += rtl ? r.right - l.left : r.left - l.right;
  } else {
    sc.scrollLeft = rtl ? -sc.scrollWidth : sc.scrollWidth;
  }
  if (sc.scrollLeft === before) delete sc.dataset.programmatic; // no scroll event will come
  sc.classList.toggle("is-scrolled", Math.abs(sc.scrollLeft) > 1);
}

function renderWaterfallSection(ctx = context()) {
  const sel = $("#wf-quarter");
  const ids = ctx.quarters.map((q) => q.id);
  // Default: the latest quarter with revenue (a waterfall needs it).
  if (!ids.includes(ui.wfQuarter)) {
    ui.wfQuarter = ctx.quarters.filter((q) => q.totals.revenue > 0).pop()?.id ?? ids[ids.length - 1] ?? null;
  }
  sel.innerHTML = ctx.quarters
    .map((q) => `<option value="${q.id}"${q.id === ui.wfQuarter ? " selected" : ""}>${esc(quarterOptionLabel(q))}</option>`)
    .join("");
  const q = ctx.quarters.find((x) => x.id === ui.wfQuarter);
  $("#waterfall-body").innerHTML = renderWaterfall(ctx, q, ui.wfAnimate);
  if (ui.wfAnimate) {
    // Drop the class once the one-time growth (400ms + 40ms × 6 stagger) is over, so a later
    // style change (print, colour scheme) never replays it.
    const list = $(".wf-animate");
    setTimeout(() => list?.classList.remove("wf-animate"), 1000);
  }
  ui.wfAnimate = false;
}

// ---------- Grid ----------
function renderNumbers({ toLatest = false } = {}) {
  dropOldAsks();
  const host = $("#grid-host");
  $$("#mode-seg button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === ui.mode)));
  if (ui.mode === "table") {
    host.innerHTML = buildGrid({ months: state.months, currency: state.currency, groups: ui.groups, invalid: ui.invalid, asks: ui.asks });
    bindScrollShadows();
    alignColumns();
    if (toLatest) scrollToLatest($("#grid-scroll"), $$("#grid-scroll .month-th").pop());
  } else {
    const month = findMonth(ui.month) ?? state.months[state.months.length - 1];
    ui.month = month.id;
    host.innerHTML = buildMonthPicker(state.months, month.id) +
      buildMonthForm({ month, currency: state.currency, invalid: ui.invalid, codOpen: ui.groups.funnel, prevId: shiftMonth(state.months[0].id, -1), asks: ui.asks });
    renderLive();
    // Bring the open month into the picker's visible part (only the row scrolls, never the page).
    const row = $(".month-pills");
    const r = row.getBoundingClientRect();
    const p = $('.month-pill[aria-pressed="true"]').getBoundingClientRect();
    if (p.left < r.left || p.right > r.right) row.scrollLeft += (p.left + p.right - r.left - r.right) / 2;
  }
  setGridError();
  updateSwipeHint();
}

/** Month form: this month's own result and its figure in the picker. */
function renderLive() {
  const box = $("#month-live");
  const m = findMonth(ui.month);
  if (!box || !m) return;
  box.innerHTML = renderMonthLive(context(), m);
  $(`[data-net="${m.id}"]`).innerHTML = pillNet(m);
}

function pickMonth(id) {
  const x = $(".month-pills").scrollLeft;
  ui.month = id;
  renderNumbers();
  $(".month-pills").scrollLeft = x;
  $(`.month-pill[data-month="${id}"]`)?.focus({ preventScroll: true });
}

function updateSwipeHint() {
  const sc = $("#grid-scroll");
  $("#swipe-hint").hidden = ui.swipeSeen || !sc || sc.scrollWidth <= sc.clientWidth + 1;
}

function bindScrollShadows() {
  $$(".grid-scroll, .table-scroll").forEach((sc) => {
    if (sc.dataset.bound) return;
    sc.dataset.bound = "1";
    sc.addEventListener(
      "scroll",
      () => {
        sc.classList.toggle("is-scrolled", Math.abs(sc.scrollLeft) > 1);
        if (sc.dataset.programmatic) {
          delete sc.dataset.programmatic;
          return;
        }
        if (sc.id === "grid-scroll" && !ui.swipeSeen) {
          ui.swipeSeen = true;
          $("#swipe-hint").hidden = true;
        }
        if (sc.id === "grid-scroll") closeHelp();
      },
      { passive: true },
    );
  });
}

/** Messages for the wrong cells: under each one in the form, else in one line that stays in view. */
function setGridError() {
  // id = cell-YYYY-MM-field
  const messages = new Map([...ui.invalid].map(([id, raw]) => [id, inputError(readCell(raw, id.slice(13)).error)]));
  if (ui.refused?.startsWith("cell-") && !messages.has(ui.refused)) messages.set(ui.refused, inputError("digits"));
  $$("#grid-host .field-err").forEach((el) => setText(el, messages.get(el.id.slice(4)) ?? ""));
  const rest = [...messages.keys()].filter((id) => !document.getElementById(`err-${id}`));
  const id = rest.includes(ui.lastError) ? ui.lastError : rest.pop();
  setText($("#grid-error"), id ? t("numbers.invalid", { field: t(`field.${id.slice(13)}`), month: monthLabel(id.slice(5, 12)), problem: messages.get(id) }) : "");
}

function onCellInput(input) {
  const id = input.id;
  const v = parseCell(input.value, input.dataset.field, state.currency);
  const inline = document.getElementById(`err-${id}`); // the form describes its inputs once and for all
  noteAsk(input);
  if (v === undefined) {
    ui.invalid.set(id, input.value);
    ui.lastError = id;
    input.setAttribute("aria-invalid", "true");
    if (!inline) describe(input, "grid-error", true);
    setGridError();
    return;
  }
  if (ui.invalid.delete(id)) {
    input.removeAttribute("aria-invalid");
    if (!inline) describe(input, "grid-error", false);
    if (ui.lastError === id) ui.lastError = null;
    setGridError();
  }
  const m = findMonth(input.dataset.month);
  if (!m) return;
  m[input.dataset.field] = v;
  scheduleSave();
  renderReport();
  renderLive();
}

function moveVertical(input, dir) {
  const col = $$(`.cell[data-month="${input.dataset.month}"]`).filter((el) => el.offsetParent !== null);
  const i = col.indexOf(input);
  const next = col[i + dir];
  if (next) {
    next.focus();
    next.select();
  }
}

function focusCell(monthId, field = "revenue") {
  if (ui.mode === "table" && !ui.groups.pnl && field === "revenue") toggleGroup("pnl", true);
  const el = document.getElementById(cellId(monthId, field));
  if (el) {
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "center", inline: "nearest" });
  }
}

function toggleGroup(g, force) {
  ui.groups[g] = force ?? !ui.groups[g];
  const btn = $(`.group-btn[data-group="${g}"]`);
  btn?.setAttribute("aria-expanded", String(ui.groups[g]));
  const body = document.getElementById(`grp-${g}`);
  if (body) body.hidden = !ui.groups[g];
  updateSwipeHint();
}

/** Add the month after the latest one, or (dir −1) the one before the first. */
function addMonth(dir = 1) {
  const id = dir < 0 ? shiftMonth(state.months[0].id, -1) : nextMonthId(state.months[state.months.length - 1].id);
  if (!isMonthId(id)) return; // past 9999-12 there is no valid next month
  state.months = sortMonths([...state.months, emptyMonth(id)]);
  ui.month = id;
  renderNumbers();
  renderReport();
  saveNow();
  setView("numbers", { push: true, top: false });
  focusCell(id);
}

function startRename(monthId) {
  const th = $(`.month-th[data-month="${monthId}"]`);
  if (!th) return;
  const slot = $(".month-label-slot", th);
  slot.innerHTML = `<input type="month" class="rename-input" value="${monthId}" aria-label="${esc(t("numbers.renameMonth"))}" aria-describedby="rename-err-${monthId}">
    <p class="rename-error" id="rename-err-${monthId}" aria-live="polite"></p>`;
  const input = $("input", slot);
  const err = $(".rename-error", slot);
  let done = false;
  const finish = (focusId) => {
    done = true;
    renderNumbers();
    $(`[data-action="rename"][data-month="${focusId}"]`)?.focus();
  };
  const commit = () => {
    if (done) return;
    const v = input.value;
    if (!isMonthId(v) || v === monthId) return finish(monthId);
    if (findMonth(v)) {
      err.textContent = t("numbers.duplicate");
      input.setAttribute("aria-invalid", "true");
      return;
    }
    const m = findMonth(monthId);
    if (!m) return finish(monthId); // deleted in another tab
    m.id = v;
    ui.month = v;
    state.months = sortMonths(state.months);
    for (const k of [...ui.invalid.keys()]) if (k.startsWith(`cell-${monthId}-`)) ui.invalid.delete(k);
    for (const { key } of FIELDS) { // its open questions follow it
      const ask = ui.asks.get(cellId(monthId, key));
      if (ask) ui.asks.set(cellId(v, key), ask);
    }
    setGridError();
    saveNow();
    renderReport();
    finish(v);
  };
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commit();
    } else if (e.key === "Escape") {
      e.preventDefault();
      finish(monthId);
    }
  });
  input.addEventListener("input", () => {
    err.textContent = "";
    input.removeAttribute("aria-invalid");
  });
  input.addEventListener("blur", () => setTimeout(commit, 0));
  input.focus();
}

async function deleteMonth(monthId) {
  const label = monthLabel(monthId);
  const ok = await confirmDialog({
    title: t("confirm.delete.t", { month: label }),
    body: t("confirm.delete.b"),
    ok: t("btn.delete"),
  });
  const removed = findMonth(monthId);
  if (!ok || !removed) return; // it may be deleted in another tab while the question is open
  state.months = state.months.filter((m) => m.id !== monthId);
  if (!state.months.length) state.months = [emptyMonth(monthIdOf())];
  for (const k of [...ui.invalid.keys()]) if (k.startsWith(`cell-${monthId}-`)) ui.invalid.delete(k);
  setGridError();
  renderNumbers();
  renderReport();
  saveNow();
  $('[data-action="add-month"]')?.focus();
  showToast(t("toast.deleted", { month: label }), {
    action: t("btn.undo"),
    onAction: () => {
      const now = findMonth(removed.id);
      if (now && hasValue(now)) return;
      state.months = sortMonths([...state.months.filter((m) => m !== now), removed]);
      ui.month = removed.id;
      renderNumbers();
      renderReport();
      saveNow();
      $(`[data-action="rename"][data-month="${removed.id}"]`)?.focus();
    },
  });
}

// ---------- Help toggletip ----------
let helpOpenFor = null;
let helpHoverTimer = null;
let helpByHover = false;

function openHelp(btn, byHover = false) {
  const pop = $("#help-pop");
  closeHelp();
  helpOpenFor = btn;
  helpByHover = byHover;
  pop.textContent = t(`help.${btn.dataset.help}`);
  pop.hidden = false;
  btn.setAttribute("aria-expanded", "true");
  positionHelp();
}
function positionHelp() {
  if (!helpOpenFor) return;
  const pop = $("#help-pop");
  const r = helpOpenFor.getBoundingClientRect();
  const vw = document.documentElement.clientWidth;
  const w = pop.offsetWidth;
  const rtl = document.documentElement.dir === "rtl";
  let x = rtl ? r.right - w : r.left;
  x = Math.max(16, Math.min(x, vw - 16 - w));
  pop.style.left = `${Math.round(x)}px`;
  pop.style.top = `${Math.round(r.bottom + 6)}px`;
}
function closeHelp(returnFocus = false) {
  clearTimeout(helpHoverTimer);
  if (!helpOpenFor) return;
  const btn = helpOpenFor;
  helpOpenFor = null;
  $("#help-pop").hidden = true;
  btn.setAttribute("aria-expanded", "false");
  if (returnFocus && btn.isConnected) btn.focus();
}

// ---------- Export / import ----------
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function download(content, ext, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `hamesh-${today()}.${ext}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(t("toast.exported"));
}
const exportJson = () => download(exportJSON(state), "json", "application/json");
const exportExcel = () => download(writeXlsx({
  sheet: t("app.name"),
  rtl: isArabic(),
  header: columnTitles(FIELD_KEYS),
  decimals: CURRENCIES[state.currency].decimals,
  rows: state.months.map((m) => ({ month: m.id, values: FIELD_KEYS.map((k) => m[k]) })),
}), "xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

function importErrorText(err) {
  if (!(err instanceof ImportError)) return t("err.format");
  const d = err.details || {};
  switch (err.code) {
    case "badShape":
      return d.reason === "version" ? t("err.version") : t("err.format");
    case "badMonth":
      return t("err.month", { value: d.value ?? "" });
    case "badCell":
      if (d.month) {
        return t("err.cellJson", { month: monthLabel(d.month), column: FIELD_KEYS.includes(d.column) ? t(`field.${d.column}`) : d.column ?? "?", value: d.value ?? "" });
      }
      return t("err.cell", { line: d.line ?? "?", column: FIELD_KEYS.includes(d.column) ? t(`field.${d.column}`) : d.column ?? "?", value: d.value ?? "" });
    case "tooLarge":
      return t("err.tooLarge", { max: MAX_MONTHS });
    case "noMonths":
      return t("err.noMonths");
    default:
      return t("err.format");
  }
}

async function importFile(file) {
  if (file.size > MAX_IMPORT_BYTES) {
    showToast(t("toast.importError", { reason: t("err.tooLarge", { max: MAX_MONTHS }) }), { sticky: true });
    return;
  }
  let bytes;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    showToast(t("toast.importError", { reason: t("err.format") }), { sticky: true });
    return;
  }
  let months;
  let currency = null;
  try {
    const labels = columnLabels(FIELD_KEYS);
    const text = isXlsx(bytes) ? null : new TextDecoder().decode(bytes);
    if (text === null) {
      months = importRows(await readXlsx(bytes), labels);
    } else if (/\.json$/i.test(file.name) || /^\s*[{[]/.test(text)) {
      const st = importJSON(text);
      months = st.months;
      if (/"currency"\s*:/.test(text)) currency = st.currency;
    } else {
      months = importCSV(text, labels);
    }
    if (!months.length) throw new ImportError("noMonths");
  } catch (err) {
    let reason;
    try {
      reason = importErrorText(err);
    } catch {
      reason = t("err.format");
    }
    showToast(t("toast.importError", { reason }), { sticky: true });
    return;
  }
  if (anyValue(ui.demo ?? state.months)) {
    const ok = await confirmDialog({ title: t("confirm.import.t"), body: t("confirm.import.b"), ok: t("btn.replace") });
    if (!ok) return;
  }
  ui.demo = null;
  replaceMonths(months, currency);
  setView("result", { push: true });
  showToast(months.length === 1 ? t("toast.importedOne") : t("toast.imported", { n: months.length }));
}

function replaceMonths(months, currency, asks = new Map()) {
  hideToast(); // its "undo" would put a deleted month back among other numbers
  state.months = months.length ? months : [emptyMonth(monthIdOf())];
  if (currency && CURRENCY_CODES.includes(currency)) state.currency = currency;
  ui.holdQuick = false;
  ui.invalid.clear();
  ui.asks = asks;
  ui.lastError = null;
  ui.groups.funnel = hasFunnelData();
  ui.wfQuarter = null;
  ui.wfAnimate = true;
  ui.month = null;
  ui.period = 3;
  ui.fresh = true;
  setGridError();
  applyStaticText();
  renderNumbers({ toLatest: true });
  renderReport();
  saveNow();
}

/** Show the example shop. The user's own months are set aside and never overwritten. */
function openDemo() {
  if (ui.demo) return;
  ui.demo = state.months;
  ui.demoAsks = ui.asks;
  replaceMonths(sampleMonths(), null);
  setView("result", { push: true });
  window.scrollTo(0, 0);
  $("#main").focus({ preventScroll: true });
}
function leaveDemo() {
  const own = ui.demo ?? [];
  ui.demo = null;
  replaceMonths(own, null, ui.demoAsks);
  setView("result", { push: true });
  window.scrollTo(0, 0);
  ($("#quick-revenue") ?? $("#main")).focus({ preventScroll: true });
}

async function clearAll() {
  const ok = await confirmDialog({
    title: t("confirm.clear.t"),
    body: t("confirm.clear.b"),
    ok: t("confirm.clear.ok"),
    extra: { label: t("confirm.clear.export"), onClick: exportJson },
  });
  if (!ok) return;
  const removed = state.months;
  ui.mode = "form";
  ui.quick = { month: defaultQuickMonth(), values: {} };
  replaceMonths([], null);
  setView("result", { push: true });
  showToast(t("toast.cleared"), {
    action: t("btn.undo"),
    ms: 15000, // it can be a whole year of numbers: more time than for one month
    onAction: () => {
      if (ui.demo || anyValue()) return; // new numbers were entered since
      replaceMonths(removed, null);
      setView("numbers", { push: true });
      $("#main").focus({ preventScroll: true });
    },
  });
}

// ---------- Diagnosis links ----------
function flash(el) {
  if (!el) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  // Move keyboard / screen-reader focus with the scroll, so it is not left on the link.
  if (!el.matches("a[href], button, input, select, textarea, [tabindex]")) el.tabIndex = -1;
  el.focus({ preventScroll: true });
  el.classList.add("flash");
  setTimeout(() => el.classList.remove("flash"), 1500);
}
function goTo(target) {
  const [kind, key, qid] = target.split(":");
  setView(kind === "grid" ? "numbers" : "details", { push: true, top: false });
  if (kind === "wf") {
    // The finding's quarter (may be an earlier complete quarter when the latest is partial).
    const ctx = context();
    const ids = ctx.quarters.map((q) => q.id);
    const want = ids.includes(qid) ? qid : ids[ids.length - 1];
    if (ui.wfQuarter !== want) {
      ui.wfQuarter = want;
      renderWaterfallSection(ctx);
    }
    flash($(`.wf-row[data-layer="${key}"]`));
  } else if (kind === "q") {
    flash($(`.q-table tr[data-row="${key}"]`));
  } else if (kind === "cash") {
    if (key === "latest") flash($(`[data-target="cash:latest"]`));
    else flash($$(`.cash-table tr[data-q="${key}"], .cash-block[data-q="${key}"]`).find((el) => el.offsetParent !== null));
  } else if (kind === "grid") {
    // Open the group that holds this field (revenue → P&L, delivered → COD funnel).
    const group = FIELDS.find((f) => f.key === key)?.group;
    if (group) ui.groups[group] = true;
    ui.month = sortMonths(state.months).filter(hasData).pop()?.id ?? ui.month;
    renderNumbers({ toLatest: true });
    flash($(`#grid-host [data-field="${key}"]`));
  }
}

// ---------- Language / currency ----------
function setLanguage(lang) {
  if (lang === getLang()) return;
  const y = window.scrollY;
  setLang(lang);
  state.lang = lang;
  closeHelp();
  applyStaticText();
  renderNumbers({ toLatest: true });
  renderReport();
  if (!anyData()) renderQuick();
  setGridError();
  saveNow();
  window.scrollTo(0, y);
}

// ---------- Theme ----------
function syncTheme() {
  $("#theme-btn").setAttribute("aria-pressed", String(document.documentElement.dataset.theme === "dark"));
}
function setTheme(dark) {
  if (dark) document.documentElement.dataset.theme = "dark";
  else delete document.documentElement.dataset.theme;
  syncTheme();
}
function toggleTheme() {
  const dark = document.documentElement.dataset.theme !== "dark";
  setTheme(dark);
  if (!dark) setTimeout(() => checkColours(true), 600); // give an extension time to act
  try {
    localStorage.setItem("hamesh:theme", dark ? "dark" : "light");
  } catch {
    /* storage blocked: the choice lasts until the page closes */
  }
}

/** Page colour in light mode, as the browser reports it (--bg in styles.css). */
const LIGHT_BG = "rgb(239, 243, 241)";

/**
 * Dark-mode extensions rewrite a light page's colours one by one, and the result is hard to read.
 * A page cannot switch them off, but it can notice, and use its own dark theme, which they leave
 * alone. Not saved: without the extension the page is light again.
 * @param {boolean} asked the user pressed the button for light mode, so say why it did not work
 */
function checkColours(asked = false) {
  if (document.documentElement.dataset.theme === "dark" || matchMedia("(forced-colors: active), print").matches) return;
  if (getComputedStyle(document.documentElement).filter !== "none") return; // whole page inverted: leave it
  if (getComputedStyle(document.body).backgroundColor === LIGHT_BG) return;
  setTheme(true);
  if (asked) showToast(t("theme.extension"), { sticky: true });
}
function watchColours() {
  for (const ms of [0, 150, 500, 1200, 3000]) setTimeout(() => checkColours(), ms);
}

// ---------- Events ----------
function bindEvents() {
  $("#lang-select").addEventListener("change", (e) => setLanguage(e.target.value));
  $("#theme-btn").addEventListener("click", toggleTheme);

  $$(".tab, .wordmark").forEach((a) => a.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    setView(a.dataset.view ?? "result", { push: true });
  }));
  window.addEventListener("popstate", () => setView(location.hash.slice(1) || "result"));

  $("#quick-form").addEventListener("input", (e) => {
    if (!e.target.matches(".quick-in")) return;
    filterInput(e.target, e);
    onQuickInput(e.target);
  });
  // Same as the cells: "12000" while typing, "12,000" once done, so what was understood is visible.
  $("#quick-form").addEventListener("focusin", (e) => {
    const k = e.target.dataset.field;
    // Read what was typed, not the text shown: French shows 3.125 as "3,125".
    if (e.target.matches(".quick-in")) enterBox(e.target, parseCell(ui.quick.values[k], k, state.currency));
  });
  $("#quick-form").addEventListener("focusout", (e) => {
    const v = e.target.matches(".quick-in") ? parseCell(e.target.value, e.target.dataset.field, state.currency) : undefined;
    if (v !== undefined) e.target.value = displayValue(v, state.currency);
  });
  keepSelectionOnClick($("#quick-form"), ".quick-in");
  $("#quick-form").addEventListener("change", (e) => {
    if (e.target.id === "quick-month") ui.quick.month = e.target.value;
  });
  $("#quick-form").addEventListener("submit", (e) => {
    e.preventDefault();
    submitQuick();
  });
  $("#currency-select").addEventListener("change", (e) => {
    state.currency = e.target.value;
    forgetAsks();
    applyStaticText();
    renderNumbers();
    renderReport();
    if (!anyData()) renderQuick();
    saveNow();
    // The user's own numbers, not the example shop's.
    if (anyValue(ui.demo ?? state.months) || Object.values(ui.quick.values).some((v) => v.trim())) showToast(t("toast.currency"));
  });
  $("#wf-quarter").addEventListener("change", (e) => {
    ui.wfQuarter = e.target.value;
    ui.wfAnimate = true;
    renderWaterfallSection();
  });

  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-action], [data-goto], .help-btn");
    // outside clicks close popovers
    if (helpOpenFor && !e.target.closest(".help-btn, #help-pop")) closeHelp();
    if (!el) return;
    if (el.matches(".help-btn")) {
      if (helpOpenFor === el && !helpByHover) closeHelp();
      else openHelp(el);
      return;
    }
    if (el.dataset.goto) return goTo(el.dataset.goto);
    switch (el.dataset.action) {
      case "example": return openDemo();
      case "leave-demo": return leaveDemo();
      case "period":
        ui.period = Number(el.dataset.n);
        renderReport();
        return $(`[data-action="period"][data-n="${ui.period}"]`)?.focus();
      case "mode":
        ui.mode = el.dataset.mode;
        return renderNumbers({ toLatest: true });
      case "pick-month": return pickMonth(el.dataset.month);
      case "add-prev": return addMonth(-1);
      case "show-result": return setView("result", { push: true });
      case "use-other": return useOther(el.dataset.for);
      case "import": return $("#file-input").click();
      case "export-json": return exportJson();
      case "export-excel": return exportExcel();
      case "clear": return clearAll();
      case "add-month": return addMonth();
      case "rename": return startRename(el.dataset.month);
      case "delete-month": return deleteMonth(el.dataset.month);
      case "toggle-group": return toggleGroup(el.dataset.group);
      default:
    }
  });

  // A click on a question's button leaves the focus where it is (and a phone's keyboard as it is).
  document.addEventListener("mousedown", (e) => e.target.closest(".ask-yes") && e.preventDefault());

  $("#file-input").addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) importFile(f);
  });

  // Point at a cost in the list: its piece of the strip stays lit, the others dim.
  if (matchMedia("(hover: hover)").matches) {
    let lit = null;
    $("#main").addEventListener("mouseover", (e) => {
      const row = e.target.closest(".cut-list li");
      if (row === lit) return;
      $$(".seg-cut.is-dim").forEach((x) => x.classList.remove("is-dim"));
      lit = row;
      if (row) $$(".seg-cut", row.closest(".sheet")).forEach((x) => x.classList.toggle("is-dim", x.dataset.line !== row.dataset.line));
    });
  }

  const host = $("#grid-host");
  host.addEventListener("input", (e) => {
    if (!e.target.matches(".cell")) return;
    filterInput(e.target, e);
    onCellInput(e.target);
  });
  for (const root of [host, $("#quick-form")]) {
    root.addEventListener("compositionend", (e) => {
      if (!e.target.matches(".cell, .quick-in")) return;
      filterInput(e.target, e);
      if (e.target.matches(".cell")) onCellInput(e.target);
      else onQuickInput(e.target);
    });
  }
  host.addEventListener("focusin", (e) => {
    const c = e.target;
    if (c.matches(".cell")) enterBox(c, ui.invalid.has(c.id) ? undefined : findMonth(c.dataset.month)?.[c.dataset.field]);
  });
  keepSelectionOnClick(host, ".cell");
  host.addEventListener("focusout", (e) => {
    const c = e.target;
    if (!c.matches(".cell") || ui.invalid.has(c.id)) return;
    const m = findMonth(c.dataset.month);
    if (m) c.value = displayValue(m[c.dataset.field], state.currency);
  });
  host.addEventListener("keydown", (e) => {
    if (e.target.matches(".cell") && e.key === "Enter") {
      e.preventDefault();
      moveVertical(e.target, e.shiftKey ? -1 : 1);
    }
  });
  // Keep the COD section open or closed when the form is rebuilt ("toggle" does not bubble).
  host.addEventListener("toggle", (e) => {
    if (e.target.id === "cod-group") ui.groups.funnel = e.target.open;
  }, true);
  // Toggletip on hover (hover-capable devices only), after 300ms.
  if (matchMedia("(hover: hover)").matches) {
    host.addEventListener("mouseover", (e) => {
      const b = e.target.closest(".help-btn");
      if (!b || helpOpenFor === b) return;
      clearTimeout(helpHoverTimer);
      helpHoverTimer = setTimeout(() => openHelp(b, true), 300);
    });
    host.addEventListener("mouseout", (e) => {
      const b = e.target.closest(".help-btn");
      if (!b) return;
      clearTimeout(helpHoverTimer);
      if (helpOpenFor === b && helpByHover && !b.contains(e.relatedTarget)) closeHelp();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && helpOpenFor) {
      e.preventDefault();
      closeHelp(true);
    }
  });
  window.addEventListener("scroll", positionHelp, { passive: true });
  window.addEventListener("resize", () => {
    positionHelp();
    alignColumns();
    updateSwipeHint();
  });

  // The last number typed is saved even when the page is closed right away.
  const flush = () => saveTimer && saveNow();
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", () => (document.visibilityState === "hidden" ? flush() : sync()));
  // Another tab saved. A frozen tab misses this event, so it also looks when it is shown again.
  window.addEventListener("storage", sync);
  window.addEventListener("pageshow", sync);

  // Print the whole report: every finding open, and the full table instead of one month.
  let before = null;
  window.addEventListener("beforeprint", () => {
    if (before) return;
    before = { mode: ui.mode, closed: [] };
    ui.mode = "table";
    renderNumbers();
    renderView("result");
    renderView("details");
    before.closed = $$(".finding details:not([open])");
    before.closed.forEach((d) => (d.open = true));
  });
  window.addEventListener("afterprint", () => {
    if (!before) return;
    before.closed.forEach((d) => (d.open = false));
    ui.mode = before.mode;
    before = null;
    renderNumbers({ toLatest: true });
  });
}

// ---------- Boot ----------
setLang(state.lang);
applyStaticText();
syncTheme();
document.body.dataset.view = ui.view;
renderNumbers({ toLatest: true });
renderReport();
bindEvents();
setView(location.hash.slice(1), { top: false });
delete document.documentElement.dataset.booting;
watchColours();
if (ui.view === "result") $('.tab[data-view="result"]').setAttribute("aria-current", "page");

// Expose for debugging/tests (read-only use).
window.__hamesh = { state, ui, GROUPS, FIELDS };
