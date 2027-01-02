// Hamesh — report sections (result with the "100" strip, diagnosis, waterfall, quarter table, cash vs P&L).
// Each function returns an HTML string built from pure calc results. No state is kept here.

import {
  COST_LINES, LAYERS, QUARTER_MONTHS, trailing, waterfall, costShares, cashFlow, compare, netMargin,
  isPartialQuarter, periodGrowth, cashChange, hasCashData,
} from "../calc.js";
import { CURRENCIES, arabicWord, formatMoney, formatNumber, formatPct, formatGrowth, formatDelta, direction } from "../format.js";
import { t, tHtml, esc, isArabic, quarterLabel, monthLabel } from "../i18n.js";

const EPS = 1e-9;
const THRESHOLD = 2;

/** Layer key → the cost line removed to reach it. */
export const LINE_OF_LAYER = Object.fromEntries(LAYERS.map((k, i) => [k, COST_LINES[i]]));
/** Cost line → the layer it produces. */
export const LAYER_OF_LINE = Object.fromEntries(COST_LINES.map((l, i) => [l, LAYERS[i]]));

// ---------- number helpers (always LTR-isolated) ----------
export function bdi(text, cls = "") {
  const s = String(text);
  // is-wide: tens of millions with a three-letter currency, a little smaller on the narrowest phones.
  const size = s.length > 15 ? " is-long" : s.length > 13 && /[A-Z]{3}$/.test(s) ? " is-wide" : "";
  return `<bdi class="num${cls ? " " + cls : ""}${size}">${esc(s)}</bdi>`;
}
export function money(ctx, v, opts) {
  return bdi(formatMoney(v, ctx.currency, ctx.lang, opts));
}
/** Money with an explicit "+" for positives (cash flow). */
export function signedMoneyText(ctx, v) {
  const s = formatMoney(v, ctx.currency, ctx.lang);
  return typeof v === "number" && Math.round(v) > 0 ? `+${s}` : s;
}
const pct = (v) => bdi(formatPct(v));
/** "+2.3 pts": only the signed number is LTR-isolated, so in Arabic the unit reads after it ("+2.3 نقطة"). */
function ptsHtml(v) {
  const d = formatDelta(v);
  return d === "—" ? bdi(d) : `${bdi(d)}\u00a0${esc(t("q.pts"))}`;
}
/** True when at least one month of the quarter has its revenue entered. */
const hasRevenueData = (q) => q.totals.monthCount > 0;
/** "partial: 1/3 months" (or "revenue not entered") tag for an incomplete quarter, else "". */
export function partialTag(q) {
  if (!isPartialQuarter(q)) return "";
  if (!hasRevenueData(q)) return `<span class="partial-tag">${tHtml("q.noRevenueTag")}</span>`;
  return `<span class="partial-tag">${tHtml("q.partial", { n: bdi(String(q.totals.monthCount)), total: bdi(String(QUARTER_MONTHS)) })}</span>`;
}
/** Plain-text quarter label with the partial mark, for <option>s. */
export function quarterOptionLabel(q) {
  const label = quarterLabel(q.id);
  if (!hasRevenueData(q)) return `${label} (${t("q.noRevenueTag")})`;
  return isPartialQuarter(q) ? `${label} (${t("q.partial", { n: q.totals.monthCount, total: QUARTER_MONTHS })})` : label;
}
/** "from +31,000 DH to −54,100 DH" (HTML), with " per month" when amounts are monthly averages. */
function fromToHtml(ctx, c) {
  return tHtml("cash.fromTo", { from: bdi(signedMoneyText(ctx, c.from)), to: bdi(signedMoneyText(ctx, c.to)) }) +
    (c.perMonth ? esc(t("unit.perMonth")) : "");
}

const signClass = (v) => (typeof v !== "number" ? "" : Math.round(v) > 0 ? "is-pos" : Math.round(v) < 0 ? "is-neg" : "");

// ---------- 1. Result: what is left out of every 100 sold ----------
/** Decimals of an amount out of 100: none from 1,000 up, where they only make the figure longer. */
const per100Decimals = (abs) => (abs >= 1000 ? 0 : 1);
/** Rough width of a figure in em, so the CSS can shrink one that would not fit its box. */
const emWidth = (text) => [...text].reduce((w, c) => w + (/[\d$€]/.test(c) ? 0.62 : /[A-Z]/.test(c) ? 0.8 : 0.32), 0);

/** The currency's word when the sentence is in Arabic ("درهم", "ريال", "دينار"), else null. */
const wordOf = (ctx) => (isArabic(ctx.lang) ? arabicWord(ctx.currency) : null);

/** An amount out of 100 in words: "21.9 درهم" (Arabic, except $ and €) or "21.9 DH" / "$21.9" / "21.9 €". */
export function per100Html(ctx, v) {
  const abs = Math.abs(v ?? 0);
  const word = wordOf(ctx);
  return word
    ? `${bdi(formatNumber(abs, per100Decimals(abs)))}<span class="unit">\u00a0${esc(word)}</span>`
    : bdi(formatMoney(abs, ctx.currency, ctx.lang, { decimals: per100Decimals(abs) }));
}

/**
 * The strip: 100 sold, cut into what each cost takes and what stays (green, first).
 * On a loss the costs are wider than 100, and the part past 100 is marked in red.
 * @returns {{ strip: string, list: string, net: number }|null} null without revenue
 */
export function renderCut(ctx, totals) {
  if (!(totals.revenue > 0)) return null;
  const shares = costShares(totals).filter((s) => s.share > 0);
  const layers = waterfall(totals);
  const net = layers[layers.length - 1].pct;
  const biggest = shares.reduce((a, b) => (b.share > (a?.share ?? 0) ? b : a), null);
  const loss = net < -0.05;
  const seg = (cls, line, share, name, i = 0) => {
    const val = formatNumber(share, share < 10 ? 1 : 0);
    return `<div class="seg-cut ${cls}${share >= 1000 ? " is-long" : ""}" data-line="${line}" style="flex-grow:${Math.max(share, 0.01).toFixed(3)};--i:${i};--em:${emWidth(val).toFixed(2)}"><span class="seg-name">${esc(name)}</span><span class="seg-val">${bdi(val)}</span></div>`;
  };
  const cls = (s) => (s === biggest ? "is-biggest" : "");
  const pieces = (net > 0.05 ? seg("is-yours", "net", net, t("cut.yours")) : "") +
    shares.map((s, i) => seg(cls(s), s.line, s.share, t(`field.${s.line}`), i)).join("");
  const sum = shares.reduce((a, s) => a + s.share, 0);
  const over = loss ? `<span class="cut-over" style="inline-size:${((1 - 100 / sum) * 100).toFixed(2)}%"></span>` : "";
  const strip = `<div class="cut" aria-hidden="true">${pieces}${over}</div>`;
  const row = (c, line, name, share, amount, tag) => `<li class="${c}" data-line="${line}">
      <span class="dot" aria-hidden="true"></span><span class="cut-name">${esc(name)}${tag ? ` <em>${esc(tag)}</em>` : ""}</span>
      <span class="cut-share">${per100Html(ctx, share)}</span><span class="cut-amount">${money(ctx, amount)}</span></li>`;
  const list = `<ul class="cut-list" aria-label="${esc(t("cut.aria", { hundred: hundredPlain(ctx) }))}">
    ${shares.map((s) => row(cls(s), s.line, t(`field.${s.line}`), s.share, s.amount, s === biggest ? t("cut.biggest") : "")).join("")}
    ${row(loss ? "is-loss" : "is-yours", "net", t(loss ? "cut.loss" : "cut.yours"), net, Math.abs(layers[layers.length - 1].amount), "")}</ul>`;
  return { strip, list, net };
}

/** "Out of every 100 DH you sell, you keep" + the big figure. */
export function renderVerdictLine(ctx, net, tag = "h1") {
  const loss = net < -0.05;
  const abs = Math.abs(net);
  const decimals = per100Decimals(abs);
  // 0.9em: "درهم", written smaller than the figure (.unit in styles.css).
  const em = wordOf(ctx)
    ? emWidth(formatNumber(abs, decimals)) + 0.9
    : emWidth(formatMoney(abs, ctx.currency, ctx.lang, { decimals }));
  return `<${tag} class="verdict${loss ? " is-loss" : ""}"><span class="verdict-line">${tHtml(loss ? "verdict.lose" : "verdict.keep", { hundred: hundredText(ctx) })}</span>
    <span class="verdict-num" style="--em:${em.toFixed(2)}">${per100Html(ctx, net)}</span></${tag}>`;
}

/** Periods worth offering: a longer one only when it adds months that have data. */
export function periodOptions(months) {
  const out = [];
  let seen = 0;
  for (const n of [3, 6, 12]) {
    const c = trailing(months, n).monthCount;
    if (c > seen) out.push(n);
    seen = c;
  }
  return out;
}

export function renderResult(ctx, n) {
  const r = trailing(ctx.months, n);
  const opts = periodOptions(ctx.months);
  const monthsText = (k) => (k === 12 ? t("verdict.months12") : t("verdict.months", { n: k }));
  const range = r.months.filter((m) => typeof m.revenue === "number").map((m) => m.id);
  const rangeText = range.length > 1 ? `${monthLabel(range[0])} – ${monthLabel(range[range.length - 1])}` : monthLabel(range[0] ?? r.to);
  const partial = r.monthCount > 1 && r.monthCount < n
    ? `<span class="is-partial">${tHtml("overview.partial", { n: bdi(String(r.monthCount)), total: bdi(String(n)) })}</span>` : "";
  const head = `<div class="sheet-head"><p class="range">${esc(rangeText)}${partial}</p>${opts.length > 1
    ? `<div class="seg" role="group" aria-label="${esc(t("verdict.period"))}">${opts
        .map((k) => `<button type="button" data-action="period" data-n="${k}" aria-pressed="${k === n}">${esc(monthsText(k))}</button>`).join("")}</div>` : ""}</div>`;
  const cut = renderCut(ctx, r.totals);
  if (!cut) return `${head}<h1 class="verdict-line" id="overview-title">${esc(t("verdict.noRevenue"))}</h1>`;
  const cash = cashFlow(r.totals).net;
  const layers = waterfall(r.totals);
  const profit = layers[layers.length - 1].amount;
  const cashHtml = hasCashData(r.totals)
    ? `<dd class="${signClass(cash)}">${bdi(signedMoneyText(ctx, cash))}</dd>`
    : `<dd><button type="button" class="link-btn" data-goto="grid:cashIn">${esc(t("fact.addCash"))}</button></dd>`;
  return `${head}<div id="overview-title">${renderVerdictLine(ctx, cut.net)}</div>${cut.strip}
    <div class="sheet-foot">${cut.list}
      <dl class="facts">
        <div><dt>${esc(t("fact.revenue"))}</dt><dd>${money(ctx, r.totals.revenue)}</dd></div>
        <div><dt>${esc(t(profit < 0 ? "fact.loss" : "fact.profit"))}</dt><dd class="${signClass(profit)}">${money(ctx, profit)}</dd></div>
        <div><dt>${esc(t("fact.cash"))}</dt>${cashHtml}</div>
      </dl></div>`;
}

// ---------- 2. Diagnosis ----------
const LEVEL_GLYPH = { critical: "!", warning: "!", info: "i" };

/** Short headline and the one figure that matters, for the closed state of a finding. */
function findingHead(ctx, f) {
  const title = t(`short.${f.type}`, f.line ? { line: t(`field.${f.line}`) } : {});
  const figure = {
    costUp: () => ptsHtml(f.delta),
    marginDown: () => ptsHtml(f.delta),
    cashNegative: () => money(ctx, f.value),
    cashLagging: () => "",
    lowCollection: () => pct(f.value),
    deliveryDown: () => pct(f.to),
    noRevenue: () => "",
  }[f.type]?.() ?? "";
  return `<span class="finding-title">${esc(title)}</span>${figure ? `<span class="finding-fig">${figure}</span>` : ""}`;
}

function findingSentence(ctx, f) {
  const P = (v) => pct(v);
  const D = (v) => ptsHtml(v);
  switch (f.type) {
    case "costUp":
      return tHtml("diag.costUp", { line: esc(t(`field.${f.line}`)), from: P(f.from), to: P(f.to), delta: D(f.delta) });
    case "marginDown":
      return tHtml("diag.marginDown", { from: P(f.from), to: P(f.to), delta: D(f.delta) });
    case "cashNegative":
      return tHtml("diag.cashNegative", { value: money(ctx, f.value) });
    case "cashLagging":
      if (f.cashGrowth === null) {
        // Sign flip / previous cash ≤ 0: a % would mislead (e.g. −274.5%), show the amounts.
        return tHtml("diag.cashLaggingAmount", {
          revenueGrowth: bdi(formatGrowth(f.revenueGrowth)),
          from: bdi(signedMoneyText(ctx, f.cashFrom)),
          to: bdi(signedMoneyText(ctx, f.cashTo)),
          unit: f.perMonth ? esc(t("unit.perMonth")) : "",
        });
      }
      return tHtml("diag.cashLagging", { revenueGrowth: bdi(formatGrowth(f.revenueGrowth)), cashGrowth: bdi(formatGrowth(f.cashGrowth)) });
    case "lowCollection":
      return tHtml("diag.lowCollection", { value: P(f.value) });
    case "deliveryDown":
      return tHtml("diag.deliveryDown", { from: P(f.from), to: P(f.to) });
    case "noRevenue":
      return tHtml("diag.noRevenue", { costs: money(ctx, f.costs) });
    default:
      return "";
  }
}

/** Where a finding's "see in…" link goes. `qid` = the quarter the diagnosis is about. */
function findingTarget(f, qid, isLatest) {
  switch (f.type) {
    case "costUp": return { kind: "waterfall", target: `wf:${LAYER_OF_LINE[f.line]}:${qid}` };
    case "marginDown": return { kind: "table", target: "q:layer-net" };
    case "cashNegative":
    case "cashLagging":
    case "lowCollection": return { kind: "table", target: isLatest ? "cash:latest" : `cash:${qid}` };
    case "deliveryDown": return { kind: "table", target: "grid:delivered" };
    case "noRevenue": return { kind: "table", target: "grid:revenue" };
    default: return null;
  }
}

/**
 * Which two quarters the diagnosis compares.
 * Latest quarter complete → latest vs the one before. Latest partial (fewer than 3 months
 * with data) → the last two complete quarters; if there are not two, latest vs previous
 * using monthly averages (compare() already uses them for revenue and cash growth).
 * @returns {{ prev: object, curr: object, partial: object|null, mode: "normal"|"skip"|"avg" } | null}
 */
export function diagnosisPair(quarters) {
  // Quarters without any revenue entered cannot be compared (they still show in the tables).
  const qs = (quarters || []).filter(hasRevenueData);
  if (qs.length < 2) return null;
  const latest = qs[qs.length - 1];
  if (!isPartialQuarter(latest)) return { prev: qs[qs.length - 2], curr: latest, partial: null, mode: "normal" };
  const complete = qs.filter((q) => !isPartialQuarter(q));
  if (complete.length >= 2) return { prev: complete[complete.length - 2], curr: complete[complete.length - 1], partial: latest, mode: "skip" };
  return { prev: qs[qs.length - 2], curr: latest, partial: latest, mode: "avg" };
}

/** @returns {{ title: string, html: string, currId: string|null }} */
export function renderDiagnosis(ctx) {
  const qs = ctx.quarters;
  const pair = diagnosisPair(qs);
  if (!pair) {
    const have = Math.min(ctx.months.filter((m) => typeof m.revenue === "number").length, 5);
    const top = costShares(trailing(ctx.months, 12).totals).reduce((a, s) => (s.share > (a?.share ?? 0) ? s : a), null);
    const tip = top ? `<p class="tip"><strong>${tHtml("diag.tip", { line: esc(t(`field.${top.line}`)) })}</strong> ${tHtml(`hint.${top.line}`)}</p>` : "";
    return { title: t("diag.heading"), html: `<div class="next-step"><div><strong>${tHtml("diag.progress", { n: bdi(String(have)) })}</strong>
      <span class="steps6" aria-hidden="true">${Array.from({ length: 6 }, (_, i) => `<i${i < have ? ' class="on"' : ""}></i>`).join("")}</span><p>${tHtml("diag.needTwo")}</p></div><button type="button" class="btn btn-primary" data-action="add-prev">${esc(t("diag.addPrev"))}</button></div>${tip}`, currId: null };
  }
  const { prev, curr, partial, mode } = pair;
  const isLatest = curr === qs[qs.length - 1];
  const title = t("diag.title", { curr: quarterLabel(curr.id), prev: quarterLabel(prev.id) });
  const note = partial
    ? `<p class="info-line partial-note">${tHtml(mode === "skip" ? "diag.partialSkip" : "diag.partialAvg", {
        quarter: esc(quarterLabel(partial.id)),
        n: bdi(String(partial.totals.monthCount)),
        total: bdi(String(QUARTER_MONTHS)),
      })}</p>`
    : "";
  const findings = compare(prev.totals, curr.totals, THRESHOLD);
  if (findings.length === 0) {
    return {
      title,
      currId: curr.id,
      html: `${note}<div class="findings"><article class="finding is-healthy">
        <span class="badge" aria-hidden="true">✓</span>
        <p class="finding-text">${tHtml("diag.healthy")}</p></article></div>`,
    };
  }
  const cards = findings.map((f, i) => {
    const hintKey = f.type === "costUp" ? `hint.${f.line}` : `hint.${f.type}`;
    const tg = findingTarget(f, curr.id, isLatest);
    const link = tg
      ? `<button type="button" class="link-btn" data-goto="${esc(tg.target)}">${esc(t(tg.kind === "waterfall" ? "diag.seeWaterfall" : "diag.seeTable"))}</button>`
      : "";
    return `<article class="finding lvl-${f.level}"><details${i === 0 ? " open" : ""}>
      <summary><span class="badge" aria-hidden="true">${LEVEL_GLYPH[f.level]}</span><span class="visually-hidden">${esc(t(`diag.${f.level}`))}: </span>${findingHead(ctx, f)}<span class="chev" aria-hidden="true"></span></summary>
      <div class="finding-body"><p class="finding-text">${findingSentence(ctx, f)}</p>
      <p class="finding-hint"><strong>${esc(t("diag.investigate"))}</strong> ${tHtml(hintKey)}</p>
      ${link}</div></details>
    </article>`;
  });
  return { title, currId: curr.id, html: `${note}<div class="findings">${cards.join("")}</div>` };
}

// ---------- 3. Waterfall ----------
const clampPct = (v) => Math.max(0, Math.min(100, typeof v === "number" ? v : 0));

/** "100 درهم" / "100 ريال" in Arabic, else "100 DH" / "$100" / "100 SAR": plain text. */
export function hundredPlain(ctx) {
  const word = wordOf(ctx);
  return word ? `100 ${word}` : formatMoney(100, ctx.currency, ctx.lang);
}
/** The same as HTML. */
export function hundredText(ctx) {
  if (wordOf(ctx)) return esc(hundredPlain(ctx));
  return bdi(isArabic(ctx.lang) ? `100 ${CURRENCIES[ctx.currency].symbol}` : hundredPlain(ctx));
}

/**
 * @param {object} ctx
 * @param {object} quarter  one entry of ctx.quarters
 * @param {boolean} animate grow bars (first render / quarter change)
 */
export function renderWaterfall(ctx, quarter, animate) {
  if (!quarter || !(quarter.totals.revenue > 0)) {
    return `<p class="muted-line">${tHtml("wf.noRevenue")}</p>`;
  }
  const totals = quarter.totals;
  const layers = waterfall(totals);
  const shares = costShares(totals);
  const rows = [{ key: "revenue", amount: totals.revenue, pct: 100 }, ...layers];

  const lis = rows.map((layer, i) => {
    const prevPct = i === 0 ? 100 : rows[i - 1].pct;
    const isNet = layer.key === "net";
    const loss = layer.amount < 0 && Math.round(layer.amount) !== 0;
    const color = layer.key === "net" ? (loss ? "var(--wf-net-neg)" : "var(--wf-net-pos)") : `var(--wf-${layer.key})`;
    const name = t(`layer.${layer.key}`);
    let bar;
    if (loss) {
      bar = `<span class="wf-lossfill" style="inline-size:${clampPct(Math.abs(layer.pct)).toFixed(2)}%"></span>`;
    } else {
      const solid = clampPct(layer.pct);
      const cut = i === 0 ? 0 : Math.max(0, clampPct(prevPct) - solid);
      bar = `<span class="wf-solid" style="inline-size:${solid.toFixed(2)}%"></span>` +
        (cut > 0 ? `<span class="wf-cut" style="inline-size:${cut.toFixed(2)}%"></span>` : "");
    }
    let caption = "";
    if (i > 0) {
      const line = LINE_OF_LAYER[layer.key];
      const sh = shares.find((s) => s.line === line);
      caption = `<p class="wf-caption">${tHtml("wf.removed", {
        line: esc(t(`field.${line}`)),
        value: bdi(`${formatMoney(sh.amount, ctx.currency, ctx.lang)} (${formatPct(sh.share)})`),
      })}</p>`;
    }
    const amountTxt = formatMoney(layer.amount, ctx.currency, ctx.lang);
    const pctTxt = formatPct(layer.pct);
    const pctLine = loss
      ? `<span class="wf-pct">${esc(t("wf.loss"))} ${bdi(pctTxt)}</span>`
      : `<span class="wf-pct">${bdi(pctTxt)}</span>`;
    const aria = t("wf.rowLabel", { layer: name, amount: amountTxt, pct: pctTxt }) + (loss ? `, ${t("wf.loss")}` : "");
    return `<li class="wf-row${loss ? " is-loss" : ""}" data-layer="${layer.key}" style="--wf-color:${color};--i:${i}" aria-label="${esc(aria)}">
      <span class="wf-label">${esc(name)}</span>
      <div class="wf-bar-wrap" aria-hidden="true"><div class="wf-track">${bar}</div>${caption}</div>
      <span class="wf-value">${bdi(amountTxt, "wf-amount")}${pctLine}</span>
    </li>`;
  });

  // Reading in words.
  const net = layers[layers.length - 1];
  const biggest = shares.reduce((a, b) => ((b.share ?? -1) > (a.share ?? -1) ? b : a), shares[0]);
  const netPer100 = Math.abs(net.pct ?? 0);
  const readingKey = net.amount < 0 ? "wf.readingLoss" : "wf.reading";
  const reading = tHtml(readingKey, {
    hundred: hundredText(ctx),
    net: wordOf(ctx)
      ? `${bdi(formatNumber(netPer100, per100Decimals(netPer100)))}\u00a0${esc(wordOf(ctx))}`
      : bdi(formatMoney(netPer100, ctx.currency, ctx.lang, { decimals: per100Decimals(netPer100) })),
    line: esc(t(`field.${biggest.line}`)),
    pct: pct(biggest.share),
  });

  // Visually hidden data table.
  const table = `<div class="visually-hidden"><table><caption>${esc(t("wf.tableCaption", { quarter: quarterLabel(quarter.id) }))}</caption>
    <thead><tr><th scope="col">${esc(t("q.metric"))}</th><th scope="col">${esc(t("wf.amount"))}</th><th scope="col">${esc(t("wf.share"))}</th></tr></thead>
    <tbody>${rows.map((r) => `<tr><th scope="row">${esc(t(`layer.${r.key}`))}</th><td>${money(ctx, r.amount)}</td><td>${pct(r.pct)}</td></tr>`).join("")}</tbody></table></div>`;

  // The quarter selector is hidden in print, so the printed report names the quarter here.
  return `<p class="wf-print-period">${esc(quarterOptionLabel(quarter))}</p><div class="wf-layout">
    <ol class="wf-list${animate ? " wf-animate" : ""}">${lis.join("")}</ol>
    <aside class="wf-reading"><p>${reading}</p></aside>
  </div>${table}`;
}

// ---------- 4. Quarter comparison ----------
/**
 * Delta pill. kind: "margin" (up good), "cost" (up bad), "growth" (up good, % not pts).
 */
export function pill(delta, kind) {
  if (typeof delta !== "number" || !Number.isFinite(delta)) return "";
  const dir = direction(delta);
  const textHtml = kind === "growth" ? bdi(formatGrowth(delta)) : ptsHtml(delta);
  if (dir === "flat") {
    return `<span class="pill flat" role="img" aria-label="${esc(t("q.aria.flat"))}"><span aria-hidden="true">=</span><span aria-hidden="true">${textHtml}</span></span>`;
  }
  const good = kind === "cost" ? dir === "down" : dir === "up";
  const strong = !good && kind !== "growth" && Math.abs(delta) >= THRESHOLD - EPS;
  const absTxt = kind === "growth" ? formatGrowth(Math.abs(delta)).replace(/^\+/, "") : formatDelta(Math.abs(delta)).replace(/^\+/, "");
  const ariaKey = kind === "growth" ? (good ? "q.aria.growthBetter" : "q.aria.growthWorse") : good ? "q.aria.better" : "q.aria.worse";
  const aria = t(ariaKey, { dir: t(dir === "up" ? "q.up" : "q.down"), delta: absTxt });
  return `<span class="pill ${good ? "good" : "bad"}${strong ? " strong" : ""}" role="img" aria-label="${esc(aria)}"><span aria-hidden="true">${dir === "up" ? "▲" : "▼"}</span><span>${textHtml}</span></span>`;
}

export function renderQuarters(ctx) {
  const qs = ctx.quarters;
  const n = qs.length;
  const printHide = (i) => (n > 4 && i < n - 4 ? " print-hide" : "");
  const latest = (i) => (i === n - 1 ? " is-latest" : "");
  const sums = qs.map((q) => ({ wf: waterfall(q.totals), cs: costShares(q.totals), rev: q.totals.revenue }));
  const anyPartial = qs.some((q) => isPartialQuarter(q) && hasRevenueData(q));

  const head = `<tr><th scope="col">${esc(t("q.metric"))}</th>${qs
    .map((q, i) => `<th scope="col" class="num-cell${latest(i)}${printHide(i)}">${esc(quarterLabel(q.id))}${partialTag(q)}</th>`)
    .join("")}</tr>`;

  const revRow = `<tr data-row="revenue"><th scope="row">${esc(t("layer.revenue"))}</th>${qs
    .map((q, i) => {
      // Monthly averages, so a partial quarter (e.g. 1 month) is not shown as a fake drop.
      const g = i === 0 || !hasRevenueData(q) ? null : periodGrowth(qs[i - 1].totals, q.totals, "revenue");
      return `<td class="num-cell${latest(i)}${printHide(i)}"><span class="cell-val">${hasRevenueData(q) ? money(ctx, sums[i].rev) : pct(null)}</span>${i === 0 ? "" : pill(g, "growth")}</td>`;
    })
    .join("")}</tr>`;

  const groupRow = (label) =>
    `<tr class="group-row"><th scope="rowgroup" class="group-th">${esc(label)}</th>${qs.map((q, i) => `<td class="${printHide(i)}"></td>`).join("")}</tr>`;

  const marginRows = LAYERS.map((key, li) => `<tr data-row="layer-${key}"${key === "net" ? ' class="is-net"' : ""}><th scope="row">${esc(t(`layer.${key}`))}</th>${qs
    .map((q, i) => {
      const v = sums[i].wf[li].pct;
      const p = i === 0 || v === null || sums[i - 1].wf[li].pct === null ? "" : pill(v - sums[i - 1].wf[li].pct, "margin");
      return `<td class="num-cell${latest(i)}${printHide(i)}"><span class="cell-val${v !== null && v < 0 ? " is-neg" : ""}">${pct(v)}</span>${p}</td>`;
    })
    .join("")}</tr>`).join("");

  const costRows = COST_LINES.map((line, li) => `<tr data-row="cost-${line}"><th scope="row">${esc(t(`field.${line}`))}</th>${qs
    .map((q, i) => {
      const v = sums[i].cs[li].share;
      const p = i === 0 || v === null || sums[i - 1].cs[li].share === null ? "" : pill(v - sums[i - 1].cs[li].share, "cost");
      return `<td class="num-cell${latest(i)}${printHide(i)}"><span class="cell-val">${pct(v)}</span>${p}</td>`;
    })
    .join("")}</tr>`).join("");

  return `<div class="table-scroll" tabindex="0" role="region" aria-labelledby="quarters-title">
    <table class="data-table q-table">
      <caption class="visually-hidden">${esc(t("q.title"))}</caption>
      <thead>${head}</thead>
      <tbody>${revRow}</tbody>
      <tbody>${groupRow(t("q.margins"))}${marginRows}</tbody>
      <tbody>${groupRow(t("q.costs"))}${costRows}</tbody>
    </table></div>
    <p class="swipe-hint" id="q-swipe-hint" hidden>${tHtml("q.swipe")}</p>
    <p class="table-legend">${tHtml("q.legend")}${anyPartial ? ` ${tHtml("q.avgNote")}` : ""}</p>`;
}

// ---------- 5. Cash flow vs P&L ----------
function quarterCashRows(ctx) {
  const qs = ctx.quarters;
  return qs.map((q, i) => {
    const wf = waterfall(q.totals);
    const cf = cashFlow(q.totals);
    const prev = i > 0 ? qs[i - 1] : null;
    // No cash typed for this quarter (e.g. a month just started): show "—", not 0 / −100% / 0%.
    const hasCash = hasCashData(q.totals);
    return {
      id: q.id,
      q,
      hasCash,
      profit: wf[wf.length - 1].amount,
      cash: cf.net,
      revGrowth: prev && hasRevenueData(q) ? periodGrowth(prev.totals, q.totals, "revenue") : null,
      // Needs a known month count on both sides to compare fairly.
      cashChange: prev && hasCash && hasCashData(prev.totals) && hasRevenueData(q) && hasRevenueData(prev) ? cashChange(prev.totals, q.totals) : null,
      collection: hasCash ? cf.collectionRate : null,
    };
  });
}

function collectionHtml(r) {
  const low = typeof r.collection === "number" && r.collection < 80;
  return `<span class="${low ? "is-warn" : ""}">${pct(r.collection)}${low ? `<span class="low-word">${esc(t("cash.low"))}</span>` : ""}</span>`;
}

export function renderCash(ctx) {
  const rows = quarterCashRows(ctx);
  if (rows.length === 0) return "";
  const last = rows[rows.length - 1];
  const scale = Math.max(Math.abs(last.profit), Math.abs(last.cash)) || 1;
  const w = (v) => ((Math.abs(v) / scale) * 100).toFixed(2);
  const profitNeg = last.profit < 0;

  const latestCard = `<div class="cash-card" data-target="cash:latest">
      <h3>${esc(quarterLabel(last.id))}${partialTag(last.q)}</h3>
      <div class="mini-bar">
        <div class="mini-head"><span>${esc(t("cash.profit"))}</span><span class="${profitNeg ? "is-neg" : ""}">${money(ctx, last.profit)}</span></div>
        <div class="mini-track" aria-hidden="true"><div class="mini-fill ${profitNeg ? "cash-neg" : "profit"}" style="inline-size:${w(last.profit)}%"></div></div>
      </div>
      <div class="mini-bar">
        <div class="mini-head"><span>${esc(t("cash.net"))}</span>${last.hasCash ? `<span class="${signClass(last.cash)}">${bdi(signedMoneyText(ctx, last.cash))}</span>` : bdi(formatGrowth(null))}</div>
        <div class="mini-track" aria-hidden="true"><div class="mini-fill ${last.cash < 0 ? "cash-neg" : "cash-pos"}" style="inline-size:${w(last.cash)}%"></div></div>
      </div>
      <div class="meter-wrap">
        <div class="mini-head"><span>${esc(t("cash.collection"))}</span>${collectionHtml(last)}</div>
        <div class="meter" aria-hidden="true"><div class="meter-fill" style="inline-size:${clampPct(last.collection).toFixed(2)}%"></div><span class="meter-tick"><span class="num">${esc(formatPct(80, 0))}</span></span></div>
      </div>
    </div>`;

  const explain = `<p class="explain">${tHtml("cash.explain")}</p>`;

  const cols = ["cash.profit", "cash.net", "cash.revGrowth", "cash.cashGrowth", "cash.collection"];
  const cellsOf = (r) => [
    `<span class="${r.profit < 0 ? "is-neg" : ""}">${money(ctx, r.profit)}</span>`,
    r.hasCash ? `<span class="${signClass(r.cash)}">${bdi(signedMoneyText(ctx, r.cash))}</span>` : bdi(formatGrowth(null)),
    bdi(formatGrowth(r.revGrowth)),
    !r.cashChange ? bdi(formatGrowth(null)) : r.cashChange.pct !== null ? bdi(formatGrowth(r.cashChange.pct)) : `<span class="from-to">${fromToHtml(ctx, r.cashChange)}</span>`,
    collectionHtml(r),
  ];
  const table = `<div class="cash-table-wrap"><div class="table-scroll" tabindex="0" role="region" aria-labelledby="cash-title">
    <table class="data-table cash-table">
      <caption class="visually-hidden">${esc(t("cash.title"))}</caption>
      <thead><tr><th scope="col">${esc(t("wf.period"))}</th>${cols.map((c) => `<th scope="col" class="num-cell">${esc(t(c))}</th>`).join("")}</tr></thead>
      <tbody>${rows
        .map((r, i) => `<tr data-q="${esc(r.id)}"${i === rows.length - 1 ? ' class="is-latest"' : ""}><th scope="row">${esc(quarterLabel(r.id))}${partialTag(r.q)}</th>${cellsOf(r)
          .map((c) => `<td class="num-cell">${c}</td>`)
          .join("")}</tr>`)
        .join("")}</tbody>
    </table></div></div>`;

  const blocks = `<div class="cash-blocks">${[...rows]
    .reverse()
    .map((r) => `<article class="cash-block" data-q="${esc(r.id)}"><h3>${esc(quarterLabel(r.id))}${partialTag(r.q)}</h3><dl>${cellsOf(r)
      .map((c, j) => `<dt>${esc(t(cols[j]))}</dt><dd>${c}</dd>`)
      .join("")}</dl></article>`)
    .join("")}</div>`;

  return `<div class="cash-latest">${latestCard}${explain}</div>${table}${blocks}`;
}

