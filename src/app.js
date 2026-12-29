// Hamesh — app entry: state, rendering, events.
// Rendering strategy: the report sections (overview → cash) are rebuilt from state on every
// change; the data grid is rebuilt only on structural changes, so typing never loses focus.

import { FIELDS, FIELD_KEYS, emptyMonth, hasData, sortMonths, reportQuarters, nextMonthId, monthIdOf, isMonthId } from "./calc.js";
import { load, save, exportJSON, exportCSV, importJSON, importCSV, ImportError, MAX_MONTHS, MAX_IMPORT_BYTES, CURRENCY_CODES } from "./storage.js";
import { sampleMonths } from "./sample.js";
import { t, setLang, getLang, monthLabel, esc } from "./i18n.js";
import { renderOverview, renderDiagnosis, renderWaterfall, renderQuarters, renderCash, quarterOptionLabel } from "./ui/report.js";
import { buildGrid, parseCell, rawValue, displayValue, cellId, GROUPS } from "./ui/grid.js";
import { showToast, confirmDialog } from "./ui/feedback.js";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ---------- State ----------
const state = load();
if (state.months.length === 0) state.months = [emptyMonth(monthIdOf())];

const ui = {
  groups: { pnl: true, cash: true, funnel: hasFunnelData() },
  wfQuarter: null,
  wfAnimate: true,
  invalid: new Map(), // cellId → raw text the user typed
  lastError: null, // cellId whose message is shown
  swipeSeen: false,
  hadData: null,
};

function hasFunnelData() {
  return state.months.some((m) => ["orders", "confirmed", "delivered"].some((k) => typeof m[k] === "number"));
}
const anyData = () => state.months.some(hasData);
const anyValue = () => state.months.some((m) => FIELD_KEYS.some((k) => typeof m[k] === "number"));
const findMonth = (id) => state.months.find((m) => m.id === id);

// ---------- Persistence ----------
let saveTimer = null;
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 300);
}
function saveNow() {
  clearTimeout(saveTimer);
  const ok = save(state);
  const el = $("#save-status");
  if (ok && !anyValue()) {
    el.textContent = ""; // nothing entered yet: only the language or currency was stored
  } else if (ok) {
    const d = new Date();
    const time = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    el.innerHTML = esc(t("numbers.saved", { time: "\u0000" })).replace("\u0000", `<bdi class="num">${time}</bdi>`);
  } else {
    el.textContent = t("numbers.saveFailed");
  }
}

// ---------- Static text ----------
function applyStaticText() {
  const lang = getLang();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.title = `${t("app.name")} · ${t("app.promise")}`;
  $$("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
  $$("[data-i18n-aria]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.i18nAria)));
  $$(".lang-btn").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
  $("#currency-select").value = state.currency;
  $("#numbers-subtitle").textContent = t("numbers.subtitle", { currency: t(`cur.${state.currency}`) });
  const d = new Date();
  const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  $("#print-meta").textContent = `${t("print.generated", { date })} · ${t("print.currency", { currency: t(`cur.${state.currency}`) })}`;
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

  $("#empty").hidden = has;
  $$(".result").forEach((s) => (s.hidden = !has));
  $$("#section-nav [data-result]").forEach((li) => (li.hidden = !has));
  const ex = $("#tb-example");
  ex.classList.toggle("btn-primary", !has);
  ex.classList.toggle("btn-secondary", has);
  $("#numbers").classList.toggle("is-first", !has);
  // Nothing to export or clear yet: keep the toolbar to the two useful actions.
  const values = anyValue();
  $("#export-wrap").hidden = !values;
  $("#tb-clear").hidden = !values;

  if (ui.hadData === false && has) ui.wfAnimate = true;
  ui.hadData = has;
  if (!has) return;

  $("#overview-tiles").innerHTML = renderOverview(ctx);

  const diag = renderDiagnosis(ctx);
  $("#diagnosis-title").textContent = diag.title;
  $("#diagnosis-body").innerHTML = diag.html;

  renderWaterfallSection(ctx);
  $("#quarters-body").innerHTML = renderQuarters(ctx);
  $("#cash-body").innerHTML = renderCash(ctx);
  bindScrollShadows();
  alignColumns();
  // The latest quarter is the one to check: on narrow screens show it, not the oldest.
  scrollToLatest($("#quarters-body .table-scroll"));
}

/**
 * Size columns so that, scrolled to the end, a whole number of them fits next to the sticky
 * label column: no half-hidden month or quarter whose digits could be misread.
 */
function alignColumns() {
  const grid = $("#grid-scroll");
  const month = grid && $(".month-th", grid);
  if (month) {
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
  if (quarters) {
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
function renderGrid({ toLatest = false } = {}) {
  $("#grid-host").innerHTML = buildGrid({ months: state.months, groups: ui.groups, invalid: ui.invalid });
  bindScrollShadows();
  alignColumns();
  updateSwipeHint();
  if (toLatest) scrollToLatest($("#grid-scroll"), $$("#grid-scroll .month-th").pop());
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

function setGridError() {
  const el = $("#grid-error");
  const id = ui.lastError && ui.invalid.has(ui.lastError) ? ui.lastError : [...ui.invalid.keys()].pop();
  if (!id) {
    el.textContent = "";
    return;
  }
  const input = document.getElementById(id);
  if (!input) return;
  el.textContent = t("numbers.invalid", { field: t(`field.${input.dataset.field}`), month: monthLabel(input.dataset.month) });
}

function onCellInput(input) {
  const id = input.id;
  const v = parseCell(input.value);
  if (v === undefined) {
    ui.invalid.set(id, input.value);
    ui.lastError = id;
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", `help-${input.dataset.field} grid-error`);
    setGridError();
    return;
  }
  if (ui.invalid.delete(id)) {
    input.removeAttribute("aria-invalid");
    input.setAttribute("aria-describedby", `help-${input.dataset.field}`);
    if (ui.lastError === id) ui.lastError = null;
    setGridError();
  }
  const m = findMonth(input.dataset.month);
  if (!m) return;
  m[input.dataset.field] = v;
  scheduleSave();
  const before = ui.hadData;
  renderReport();
  if (before === false && ui.hadData) input.scrollIntoView({ block: "nearest", inline: "nearest" });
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
  if (!ui.groups.pnl && field === "revenue") toggleGroup("pnl", true);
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

function addMonth() {
  const sorted = sortMonths(state.months);
  const id = sorted.length ? nextMonthId(sorted[sorted.length - 1].id) : monthIdOf();
  if (!isMonthId(id)) return; // past 9999-12 there is no valid next month
  state.months = sortMonths([...state.months, emptyMonth(id)]);
  renderGrid();
  renderReport();
  saveNow();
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
    renderGrid();
    $(`.month-btn[data-month="${focusId}"]`)?.focus();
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
    m.id = v;
    state.months = sortMonths(state.months);
    for (const k of [...ui.invalid.keys()]) if (k.startsWith(`cell-${monthId}-`)) ui.invalid.delete(k);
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
  if (!ok) return;
  const removed = findMonth(monthId);
  state.months = state.months.filter((m) => m.id !== monthId);
  for (const k of [...ui.invalid.keys()]) if (k.startsWith(`cell-${monthId}-`)) ui.invalid.delete(k);
  setGridError();
  renderGrid();
  renderReport();
  saveNow();
  $(".add-btn")?.focus();
  showToast(t("toast.deleted", { month: label }), {
    action: t("btn.undo"),
    onAction: () => {
      if (findMonth(removed.id)) return;
      state.months = sortMonths([...state.months, removed]);
      renderGrid();
      renderReport();
      saveNow();
      $(`.month-btn[data-month="${removed.id}"]`)?.focus();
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
function download(text, ext, type) {
  const blob = new Blob([text], { type });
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
const exportCsv = () => download("\uFEFF" + exportCSV(state.months), "csv", "text/csv;charset=utf-8");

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
  let text;
  try {
    text = await file.text();
  } catch {
    showToast(t("toast.importError", { reason: t("err.format") }), { sticky: true });
    return;
  }
  let months;
  let currency = null;
  try {
    const trimmed = text.replace(/^\uFEFF/, "").trimStart();
    const isJson = /\.json$/i.test(file.name) || trimmed.startsWith("{") || trimmed.startsWith("[");
    if (isJson) {
      const st = importJSON(text);
      months = st.months;
      if (/"currency"\s*:/.test(text)) currency = st.currency;
    } else {
      months = importCSV(text);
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
  if (anyValue()) {
    const ok = await confirmDialog({ title: t("confirm.import.t"), body: t("confirm.import.b"), ok: t("btn.replace") });
    if (!ok) return;
  }
  replaceMonths(months, currency);
  showToast(months.length === 1 ? t("toast.importedOne") : t("toast.imported", { n: months.length }));
}

function replaceMonths(months, currency) {
  state.months = months.length ? months : [emptyMonth(monthIdOf())];
  if (currency && CURRENCY_CODES.includes(currency)) state.currency = currency;
  ui.invalid.clear();
  ui.lastError = null;
  ui.groups.funnel = hasFunnelData();
  ui.wfQuarter = null;
  ui.wfAnimate = true;
  setGridError();
  applyStaticText();
  renderGrid({ toLatest: true });
  renderReport();
  saveNow();
}

async function loadExample() {
  if (anyValue()) {
    const ok = await confirmDialog({ title: t("confirm.import.t"), body: t("confirm.example.b"), ok: t("btn.replace") });
    if (!ok) return;
  }
  replaceMonths(sampleMonths(), null);
  showToast(t("toast.example"));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  $("#overview-title").setAttribute("tabindex", "-1");
  $("#overview-title").focus({ preventScroll: true });
}

async function clearAll() {
  const ok = await confirmDialog({
    title: t("confirm.clear.t"),
    body: t("confirm.clear.b"),
    ok: t("confirm.clear.ok"),
    extra: { label: t("confirm.clear.export"), onClick: exportJson },
  });
  if (!ok) return;
  replaceMonths([], null);
  showToast(t("toast.cleared"));
}

// ---------- Export menu ----------
function openMenu(focusIndex = 0) {
  const btn = $("#export-btn");
  const menu = $("#export-menu");
  menu.hidden = false;
  btn.setAttribute("aria-expanded", "true");
  $$("[role=menuitem]", menu)[focusIndex]?.focus();
}
function closeMenu(returnFocus = false) {
  const menu = $("#export-menu");
  if (menu.hidden) return;
  menu.hidden = true;
  $("#export-btn").setAttribute("aria-expanded", "false");
  if (returnFocus) $("#export-btn").focus();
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
    if (group) toggleGroup(group, true);
    flash($(`.grid tr[data-field="${key}"]`));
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
  renderGrid({ toLatest: true });
  renderReport();
  setGridError();
  saveNow();
  window.scrollTo(0, y);
}

/** Scroll the nav chip row (only it, never the page) so the active chip is visible. */
function keepChipVisible(chip) {
  const list = chip.closest(".nav-list");
  if (!list || list.scrollWidth <= list.clientWidth) return;
  const l = list.getBoundingClientRect();
  const c = chip.getBoundingClientRect();
  if (c.left < l.left + 8) list.scrollLeft -= l.left + 8 - c.left;
  else if (c.right > l.right - 16) list.scrollLeft += c.right - (l.right - 16);
}

// ---------- Events ----------
function bindEvents() {
  $(".lang-toggle").addEventListener("click", (e) => {
    const b = e.target.closest(".lang-btn");
    if (b) setLanguage(b.dataset.lang);
  });
  $("#currency-select").addEventListener("change", (e) => {
    state.currency = e.target.value;
    applyStaticText();
    renderReport();
    saveNow();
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
    if (!e.target.closest(".menu-wrap")) closeMenu();
    if (!el) return;
    if (el.matches(".help-btn")) {
      if (helpOpenFor === el && !helpByHover) closeHelp();
      else openHelp(el);
      return;
    }
    if (el.dataset.goto) return goTo(el.dataset.goto);
    switch (el.dataset.action) {
      case "example": return loadExample();
      case "start": {
        const first = sortMonths(state.months)[0];
        if (!first) return addMonth();
        return focusCell(first.id);
      }
      case "import": return $("#file-input").click();
      case "export-json": closeMenu(true); return exportJson();
      case "export-csv": closeMenu(true); return exportCsv();
      case "clear": return clearAll();
      case "add-month": return addMonth();
      case "rename": return startRename(el.dataset.month);
      case "delete-month": return deleteMonth(el.dataset.month);
      case "toggle-group": return toggleGroup(el.dataset.group);
      default:
    }
  });

  $("#export-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    if ($("#export-menu").hidden) openMenu(0);
    else closeMenu();
  });
  $("#export-btn").addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      openMenu(e.key === "ArrowUp" ? 1 : 0);
    }
  });
  $("#export-menu").addEventListener("keydown", (e) => {
    const items = $$("[role=menuitem]", e.currentTarget);
    const i = items.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    else if (e.key === "Home") { e.preventDefault(); items[0].focus(); }
    else if (e.key === "End") { e.preventDefault(); items[items.length - 1].focus(); }
    else if (e.key === "Escape") { e.preventDefault(); closeMenu(true); }
    else if (e.key === "Tab") closeMenu();
  });

  $("#file-input").addEventListener("change", (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) importFile(f);
  });

  const host = $("#grid-host");
  host.addEventListener("input", (e) => {
    if (e.target.matches(".cell")) onCellInput(e.target);
  });
  host.addEventListener("focusin", (e) => {
    const c = e.target;
    if (!c.matches(".cell") || ui.invalid.has(c.id)) return;
    const m = findMonth(c.dataset.month);
    if (m) c.value = rawValue(m[c.dataset.field]);
  });
  host.addEventListener("focusout", (e) => {
    const c = e.target;
    if (!c.matches(".cell") || ui.invalid.has(c.id)) return;
    const m = findMonth(c.dataset.month);
    if (m) c.value = displayValue(m[c.dataset.field]);
  });
  host.addEventListener("keydown", (e) => {
    if (e.target.matches(".cell") && e.key === "Enter") {
      e.preventDefault();
      moveVertical(e.target, e.shiftKey ? -1 : 1);
    }
  });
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

  // Sticky header shadow + keep the nav's sticky offset equal to the real header height
  // (the header grows past 56px when the promise line wraps).
  const header = $("#app-header");
  const syncHeaderHeight = () =>
    document.documentElement.style.setProperty("--header-h", `${Math.max(56, Math.round(header.getBoundingClientRect().height))}px`);
  new ResizeObserver(syncHeaderHeight).observe(header);
  syncHeaderHeight();
  new IntersectionObserver(([entry]) => header.classList.toggle("is-scrolled", !entry.isIntersecting)).observe($("#top-sentinel"));

  // Active nav chip.
  const chips = new Map($$(".section-nav .chip").map((a) => [a.getAttribute("href").slice(1), a]));
  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        chips.forEach((a, id) => {
          const on = id === en.target.id;
          a.classList.toggle("is-active", on);
          if (on) {
            a.setAttribute("aria-current", "true");
            keepChipVisible(a);
          }
          else a.removeAttribute("aria-current");
        });
      }
    },
    { rootMargin: "-40% 0px -55% 0px" },
  );
  chips.forEach((a, id) => {
    const s = document.getElementById(id);
    if (s) io.observe(s);
  });
}

// ---------- Boot ----------
setLang(state.lang);
applyStaticText();
renderGrid({ toLatest: true });
renderReport();
bindEvents();

// Expose for debugging/tests (read-only use).
window.__hamesh = { state, ui, GROUPS, FIELDS };
