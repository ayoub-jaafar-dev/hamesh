// Hamesh presentation: a deterministic timeline. window.renderAt(seconds) draws one frame.
// ?lang=ar (Darija, default), arb (Standard Arabic), fr or en. Numbers come from the app's example data and its own
// calculations, and the app parts on screen (form, result, diagnosis) are the real components.
// Opened in a browser it plays by itself, scaled to the window, and loops (serve the repo root).
// ?video=problem (16:9, starts with the problem) and ?video=reel (1080×1920) are other videos made
// of the same parts: their words, moments and scenes are in video-problem.js and video-reel.js.
// cues.js holds the moments of the voices made with make-voice.py.
// With ?frames (used by render-video.cjs) it does nothing until renderAt(t) is called.
import { sampleMonths } from "../../src/sample.js";
import { trailing, costShares, cashFlow, reportQuarters, waterfall, emptyMonth } from "../../src/calc.js";
import { setLang, monthLabel, LANGUAGES } from "../../src/i18n.js";
import { formatNumber, decimalMark } from "../../src/format.js";
import { renderDiagnosis } from "../../src/ui/report.js";
import { buildQuickForm, renderQuickResult, QUICK_FIELDS } from "../../src/ui/month.js";
import { CUES } from "./cues.js";
import * as problemVideo from "./video-problem.js";
import * as reelVideo from "./video-reel.js";

const Q = new URLSearchParams(location.search);
const OTHER = { problem: problemVideo, reel: reelVideo }[Q.get("video")]; // undefined: the main video
const LANG = Object.hasOwn(LANGUAGES, Q.get("lang")) ? Q.get("lang") : "ar";
const [W, H] = OTHER?.SIZE ?? [1920, 1080];
document.documentElement.dataset.video = OTHER ? Q.get("video") : "main";
const RTL = LANGUAGES[LANG].dir === "rtl";
document.documentElement.lang = LANG === "arb" ? "ar" : LANG;
document.documentElement.dir = LANGUAGES[LANG].dir;
setLang(LANG);

// ---------- Data ----------
const months = sampleMonths();
const ctx = { lang: LANG, currency: "MAD", months, quarters: reportQuarters(months) };
const last = trailing(months, 3).totals;
const share = Object.fromEntries(costShares(last).map((s) => [s.line, s.share]));
const rest = share.tools + share.expenses + share.tax;
const net = 100 - share.productCost - share.ads - share.shipping - rest;
const quarters = ctx.quarters.map((q) => ({ rev: q.totals.revenue, profit: waterfall(q.totals).at(-1).amount, cash: cashFlow(q.totals).net }));

// ---------- Words ----------
const T = {
 ar: {
  brand: "هامش", hook: "شحال كيبقى ليك بصح من كل 100 درهم كتبيع؟", free: "أداة مجانية ومفتوحة المصدر",
  problem: "المبيعات طالعة…", problem2: "والفلوس فين هي؟", paper: "الأرباح فالوراق ماشي هي الفلوس اللي فجيبك.",
  spots: [["الستوك", "سلعة شريتيها وباقا ما تباعت."], ["الروتور", "كوموندات رجعو وخلصتي عليهم."], ["شركة التوصيل", "فلوسك اللي باقا عندهم."]],
  example: "مثال: متجر COD، آخر 4 أرباع", ch: ["المبيعات", "الأرباح فالوراق", "الكاش"], qn: ["ر1", "ر2", "ر3", "ر4"],
  notes: ["+17.7% على الربع اللي قبل", "باينة مزيانة", "كان +31,000 DH"],
  where: "فين كيمشي كل درهم؟", unit: "درهم", cuts: ["ثمن البرودوي", "الأدز", "التوصيل والروتور", "أدوات ومصاريف"], keep: "كيبقى للمتجر",
  cash1: "الأرباح فالوراق", cash2: "الكاش اللي تحرك", inn: "الفلوس اللي دخلات", out: "الفلوس اللي خرجات", stock: "ستوك كبير",
  diag: "كيقول ليك المشكل، وفين تقلب.",
  steps: [["حل الصفحة", "بلا حساب"], ["دخل الأرقام ديال كل شهر", "ولا جرب المثال"], ["كل 3 شهور، قرا التشخيص", ""]],
  priv: "الأرقام ديالك ما كيخرجوش من الجهاز ديالك.", nos: ["بلا حساب", "بلا سيرفور", "بلا تتبع"], backup: "ودير نسخة احتياطية من وقت لوقت.",
  cta: "جرب هامش بأرقام المثال فدقيقة",
 },
 arb: {
  brand: "هامش", hook: "كم يبقى لك فعلًا من كل 100 درهم من مبيعاتك؟", free: "أداة مجانية ومفتوحة المصدر",
  problem: "المبيعات ترتفع…", problem2: "ولكن أين المال؟", paper: "الربح على الورق ليس المال الذي في جيبك.",
  spots: [["المخزون", "سلع اشتريتها ولم تُبَع بعد."], ["المرتجعات", "طلبات عادت ودفعت تكلفتها."], ["شركة التوصيل", "أموالك التي ما زالت لديها."]],
  example: "مثال: متجر بالدفع عند الاستلام، آخر 4 أرباع", ch: ["المبيعات", "الربح على الورق", "النقد"], qn: ["ر1", "ر2", "ر3", "ر4"],
  notes: ["+17.7% مقارنةً بالربع السابق", "يبدو جيدًا", "كان +31,000 DH"],
  where: "أين يذهب كل درهم؟", unit: "درهم", cuts: ["تكلفة المنتجات", "الإعلانات", "الشحن والمرتجعات", "أدوات ومصاريف"], keep: "يبقى للمتجر",
  cash1: "الربح على الورق", cash2: "النقد الذي تحرّك", inn: "الأموال الداخلة", out: "الأموال الخارجة", stock: "مخزون كبير",
  diag: "يخبرك أين المشكلة، وأين تبحث.",
  steps: [["افتح الصفحة", "بلا حساب"], ["أدخل أرقام كل شهر", "أو جرّب المثال"], ["كل 3 أشهر، اقرأ التشخيص", ""]],
  priv: "أرقامك لا تغادر جهازك أبدًا.", nos: ["بلا حساب", "بلا خادم", "بلا تتبّع"], backup: "واحفظ نسخة احتياطية من حين إلى آخر.",
  cta: "جرّب هامش بأرقام المثال في دقيقة",
 },
 fr: {
  brand: "Hamesh", hook: "Que vous reste-t-il vraiment sur 100\u00a0DH de ventes\u00a0?", free: "Gratuit et open source",
  problem: "Les ventes montent…", problem2: "mais où est l’argent\u00a0?", paper: "Le bénéfice sur le papier n’est pas l’argent dans votre poche.",
  spots: [["Stock", "Des produits achetés, pas encore vendus."], ["Retours", "Des commandes revenues, qui vous ont coûté."], ["Société de livraison", "Votre argent, encore chez elle."]],
  example: "Exemple\u00a0: une boutique COD, 4 derniers trimestres", ch: ["Ventes", "Bénéfice sur le papier", "Trésorerie"], qn: ["T1", "T2", "T3", "T4"],
  notes: ["+17,7\u00a0% en un trimestre", "Semble bon", "Était à +31\u00a0000\u00a0DH"],
  where: "Où part chaque dirham\u00a0?", unit: "DH", cuts: ["Produits", "Publicité", "Livraison<br>et retours", "Outils<br>et autres"], keep: "restent à la boutique",
  cash1: "Bénéfice sur le papier", cash2: "Trésorerie", inn: "Entrées d’argent", out: "Sorties d’argent", stock: "Gros stock",
  diag: "Où est le problème, et où regarder.",
  steps: [["Ouvrez la page", "sans compte"], ["Saisissez les chiffres de chaque mois", "ou essayez l’exemple"], ["Tous les 3 mois, lisez le diagnostic", ""]],
  priv: "Vos chiffres ne quittent jamais votre appareil.", nos: ["Sans compte", "Sans serveur", "Sans pistage"], backup: "Enregistrez une copie de temps en temps.",
  cta: "Essayez Hamesh avec l’exemple, en une minute",
 },
 en: {
  brand: "Hamesh", hook: "What do you really keep out of every 100 DH?", free: "Free and open source",
  problem: "Sales are going up…", problem2: "so where is the money?", paper: "Profit on paper is not the cash in your pocket.",
  spots: [["Stock", "Products you bought and haven't sold."], ["Returns", "Orders that came back, and still cost you."], ["Delivery company", "Your money, still with them."]],
  example: "Example: a COD shop, last 4 quarters", ch: ["Sales", "Profit on paper", "Cash"], qn: ["Q1", "Q2", "Q3", "Q4"],
  notes: ["+17.7% on the quarter before", "Looks fine", "Was +31,000 DH"],
  where: "Where does every dirham go?", unit: "DH", cuts: ["Product cost", "Ads", "Shipping & returns", "Tools & others"], keep: "stay with the shop",
  cash1: "Profit on paper", cash2: "Cash that moved", inn: "Cash in", out: "Cash out", stock: "A lot of stock",
  diag: "It names the problem, and where to look.",
  steps: [["Open the page", "no account"], ["Enter a month's numbers", "or try the example"], ["Every 3 months, read the diagnosis", ""]],
  priv: "Your numbers never leave your device.", nos: ["No account", "No server", "No tracking"], backup: "Just save a copy from time to time.",
  cta: "Try Hamesh with the example, in one minute",
 },
}[LANG];

// Seconds into each voice clip when a phrase starts (measured from the audio in voice/).
const LEAD = OTHER?.LEAD ?? 0.45; // the voice starts this long after its scene
const MEASURED = {
 ar: {
  s1: [4.5, 6.2], s2: [1.4, 3.3, 8.1, 9.25, 10.1], s3: [4.4, 7.1, 10.0, 12.2, 15.5], s5: [2.55, 3.7, 4.55, 5.6, 10.7],
  s8: [0.3, 4.1, 5.6, 7.6, 11.5], s7: [0.3, 3.35, 5.9, 11.3], s9: [2.9, 4.9, 7.85], s11: [2.5, 3.35, 4.1, 5.0], s12: [4.1],
 },
 en: {
  s1: [3.0, 4.3], s2: [1.5, 3.0, 8.3, 9.5, 10.6], s3: [4.2, 7.1, 10.1, 12.1, 15.5], s5: [3.2, 4.8, 5.7, 7.2, 10.2],
  s8: [0.3, 4.1, 5.8, 8.0, 12.7], s7: [0.3, 5.6, 9.2, 12.0], s9: [2.5, 5.1, 9.3], s11: [2.6, 3.8, 5.0, 6.3], s12: [3.4],
 },
};
// Scene by scene for the voices made with make-voice.py: { s1: [...], s2: [...] … }.
const fromVoice = (name) => Object.fromEntries(Object.entries(CUES[name] ?? {}).map(([n, v]) => [`s${n}`, v]));
const C = MEASURED[LANG] ?? fromVoice(LANG);
for (const k of Object.keys(C)) C[k] = C[k].map((v) => v + LEAD);

// ---------- Timeline helpers ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const out3 = (p) => 1 - (1 - p) ** 3;
const inout = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2);
const prog = (t, at, dur = 0.6, e = out3) => e(clamp((t - at) / dur));
const lerp = (a, b, p) => a + (b - a) * p;
const num = (s) => `<bdi class="num">${s}</bdi>`;
const dec = (v) => v.toFixed(1).replace(".", decimalMark()); // 21.9, or 21,9 in French
const money = (v, plus) => `${v < 0 ? "−" : plus && v > 0 ? "+" : ""}${formatNumber(Math.round(Math.abs(v)))}${LANG === "fr" ? "\u00a0" : " "}DH`;
/** An element that rises into place at `at`. */
const rise = (at, html, cls = "", style = "") => `<div class="${cls}" style="${style}" data-at="${at}">${html}</div>`;
const mark = '<span class="mark"><i></i><i></i><i></i></span>';
const ICON = {
  box: '<svg viewBox="0 0 48 48"><path d="M6 15l18-9 18 9v19l-18 9-18-9zM6 15l18 9 18-9M24 24v19M15 10.5l18 9"/></svg>',
  back: '<svg viewBox="0 0 48 48"><path d="M16 8L6 18l10 10M6 18h23a12 12 0 0 1 0 24H18"/></svg>',
  truck: '<svg viewBox="0 0 48 48"><path d="M3 11h25v23H3zM28 19h9l8 8v7H28z"/><circle cx="13" cy="36" r="4.5"/><circle cx="36" cy="36" r="4.5"/></svg>',
  check: '<svg viewBox="0 0 48 48"><path d="M8 25l11 11 21-24"/></svg>',
};

// The strip, green (yours) first; pieces are cut from the far end.
const PIECES = [["net", net], ["rest", rest], ["shipping", share.shipping], ["ads", share.ads], ["productCost", share.productCost]];
const stripHtml = (labels, text = dec) => {
  let x = 0;
  return `<div class="bar">${PIECES.map(([k, v]) => {
    const html = `<div class="pc ${k === "productCost" ? "big" : ""}" data-k="${k}" style="inset-inline-start:${x}%;inline-size:${v}%"><i></i>${k === "net" ? "" : "<b></b>"}</div>` +
      (labels?.[k] ? `<div class="pl" data-l="${k}" style="inset-inline-start:${x}%;inline-size:${v}%"><strong>${num(text(v))}</strong>${labels[k]}</div>` : "");
    x += v;
    return html;
  }).join("")}</div>`;
};
/** Cut a piece: it turns from yours to a cost, drops, and leaves a gap. p: 0 whole … 1 cut. */
const cut = (root, k, p, drop = 56) => {
  const el = root.querySelector(`[data-k="${k}"]`);
  el.style.transform = `translateY(${p * drop}px)`;
  el.lastElementChild.style.opacity = p;
  el.firstElementChild.style.visibility = p < 1 ? "" : "hidden"; // no green edge showing behind
  const gap = `${p * 6}px`;
  el.style.clipPath = `inset(0 ${gap} round 12px)`;
  const l = root.querySelector(`[data-l="${k}"]`);
  if (l) { l.style.opacity = p; l.style.transform = `translateY(${(p - 1) * 20}px)`; }
};
/** Join uncut pieces seamlessly: round only the outer corners while whole. */
const whole = (root, cutAmount) => {
  root.querySelectorAll(".pc").forEach((el, i, all) => {
    const r = 12;
    const start = i === 0 || cutAmount[i] > 0 ? r : 0;
    const end = i === all.length - 1 || cutAmount[i] > 0 || cutAmount[i + 1] > 0 ? r : 0;
    el.style.borderStartStartRadius = el.style.borderEndStartRadius = `${start}px`;
    el.style.borderStartEndRadius = el.style.borderEndEndRadius = `${end}px`;
    if (!cutAmount[i]) el.style.clipPath = "none";
    // Overlap the next piece a little while both are whole, or a hairline shows between them.
    const joined = i < all.length - 1 && !cutAmount[i] && !cutAmount[i + 1];
    el.style.inlineSize = joined ? `calc(${PIECES[i][1]}% + 2px)` : `${PIECES[i][1]}%`;
  });
};

const colChart = (key, i) => {
  const vals = quarters.map((q) => q[key]);
  const neg = Math.min(0, ...vals);
  const span = Math.max(...vals) - neg;
  const zero = (Math.max(...vals) / span) * 100;
  return `<div class="ch" data-ch="${key}"><h3>${T.ch[i]}</h3><p class="v ${key === "cash" ? "is-neg" : ""}">${num("")}</p><p class="n">${T.notes[i].replace(/[+−]?\d[\d,.\s]*(%|DH)/, (m) => num(m))}</p>
    <div class="plot">${vals.map((v, j) => `<div class="col ${j === 3 ? "now" : ""} ${v < 0 ? "neg" : ""}"><i data-v="${v}" style="${v < 0 ? `top:${zero}%` : `bottom:${100 - zero}%`}" data-h="${(Math.abs(v) / span) * 100}"></i><span>${T.qn[j]}</span></div>`).join("")}<div class="zero" style="top:${zero}%"></div></div></div>`;
};

/** The quarter charts: cues[k] is when chart k appears, last[k] when its latest quarter moves. */
const drawCharts = (r, t, cues, last) => {
  r.querySelectorAll(".ch").forEach((ch) => {
    const k = ch.dataset.ch;
    const at = cues[k];
    ch.style.opacity = lerp(0.16, 1, prog(t, at - 0.3, 0.5));
    const lastAt = last[k];
    ch.querySelectorAll(".col i").forEach((b, j) => { b.style.height = `${b.dataset.h * (j < 3 ? prog(t, at + j * 0.18, 0.8) : prog(t, lastAt, 1, inout))}%`; });
    const p = prog(t, lastAt, 1, inout);
    const from = quarters[2][k];
    const show = t < lastAt ? from * prog(t, at, 0.8) : lerp(from, quarters[3][k], p);
    const v = ch.querySelector(".v");
    v.firstElementChild.textContent = money(show, k === "cash");
    v.style.opacity = prog(t, at - 0.1, 0.3);
    v.classList.toggle("is-neg", k === "cash" && show < 0);
    ch.querySelector(".n").style.opacity = p;
  });
};

const q4 = months.slice(-3);
const maxCash = Math.max(...q4.flatMap((m) => [m.cashIn, m.cashOut]));
const monthsHtml = `${q4.map((m, i) => `<div class="mo">
      ${[["cashIn", ""], ["cashOut", i === 1 ? "out hotable" : "out"]].map(([k, c]) => `<div class="b ${c}"><i data-h="${(m[k] / maxCash) * 88}"></i><em data-h="${(m[k] / maxCash) * 88}">${num(formatNumber(m[k]))}</em></div>`).join("")}
      <span>${monthLabel(m.id).split(" ")[0]}</span></div>`).join("")}`;
/** Cash in and out by month; the big stock purchase grows at stockAt. */
const drawMonths = (r, t, at, stockAt) => {
  r.querySelectorAll(".mo").forEach((mo, i) => mo.querySelectorAll(".b").forEach((b, j) => {
    const hot = b.classList.contains("hotable");
    const p = prog(t, hot ? stockAt : at + i * 0.12 + j * 0.06, hot ? 1.2 : 0.8, hot ? inout : out3);
    const [bar, lab] = b.children;
    bar.style.height = `${bar.dataset.h * p}%`;
    lab.style.bottom = `calc(${lab.dataset.h * p}% + 10px)`;
    lab.style.opacity = clamp(p * 2 - 1);
    if (hot) {
      b.classList.toggle("hot", p > 0);
      if (!lab.dataset.done) { lab.dataset.done = 1; lab.innerHTML = `${T.stock}<br>${lab.innerHTML}`; }
    }
  }));
};

const quick = { ...emptyMonth(months.at(-1).id) };
const src = months.at(-1);
Object.assign(quick, { revenue: src.revenue, productCost: src.productCost, ads: src.ads, shipping: src.shipping, expenses: src.tools + src.expenses + src.tax });
const diagHtml = renderDiagnosis(ctx).html.replaceAll("<details>", "<details open>");

/** Open findings one after the other: steps are [finding, opens at, closes at]. */
const drawFindings = (r, t, steps) => {
  const f = [...r.querySelectorAll(".finding")];
  f.forEach((el, i) => {
    const s = steps.find(([k]) => k === i);
    const p = s ? prog(t, s[1], 0.55, inout) * (1 - prog(t, s[2], 0.55, inout)) : 0;
    const body = el.querySelector(".finding-body");
    body.dataset.full ??= body.scrollHeight;
    body.style.height = `${body.dataset.full * p}px`;
    body.style.paddingBlockEnd = `${20 * p}px`;
    body.style.opacity = p;
    el.style.opacity = t > steps[0][1] ? lerp(0.45, 1, s ? p : 0) : 1;
    el.querySelector(".chev").style.transform = `translateY(${lerp(-3, 2, p)}px) rotate(${lerp(45, 225, p)}deg)`;
  });
};
/** Type the five answers between t0 and t1; the result is recomputed by the app's own code. */
const typeAnswers = (r, t, t0, t1, isExample) => { // isExample: keep the label "example" on the result
  const per = (t1 - t0) / QUICK_FIELDS.length;
  const m = emptyMonth(src.id);
  let active = -1;
  QUICK_FIELDS.forEach((k, i) => {
    const full = String(quick[k]);
    const n = Math.floor(clamp((t - t0 - i * per) / (per * 0.75)) * full.length + 1e-6);
    const input = r.querySelector(`[data-field="${k}"].quick-in`);
    const txt = full.slice(0, n);
    input.value = n === full.length ? formatNumber(quick[k]) : txt;
    if (n) m[k] = Number(txt);
    if (t >= t0 + i * per && t < t1 + 0.05) active = i;
    input.parentElement.style.cssText = "";
  });
  if (active >= 0) r.querySelector(`[data-field="${QUICK_FIELDS[active]}"].quick-in`).parentElement.style.cssText = "outline:2px solid var(--focus);outline-offset:-1px";
  const own = m.revenue > 0;
  const html = renderQuickResult(ctx, own ? m : quick, isExample ?? !own);
  const side = r.querySelector(".start-side .sheet");
  if (side.dataset.h !== html) { side.dataset.h = html; side.innerHTML = html; }
};
const formHtml = `<div class="start"><form class="quick">${buildQuickForm({ currency: "MAD", monthId: src.id, monthIds: [src.id], values: {}, example: quick })}</form><div class="start-side"><div class="sheet"></div></div></div>`;
// French and English questions are longer: smaller, so the whole form shows.
const FORM_ZOOM = { en: 1.4, fr: 1.3 }[LANG] ?? 1.5;
const resultHtml = renderQuickResult(ctx, quick, false);
const exampleHtml = renderQuickResult(ctx, quick, true);

// ---------- Scenes: [voice clip, base seconds, html, draw(root, t, duration)] ----------
const MAIN = [
  [1, 10, `<div class="word">${mark}<span>${T.brand}</span></div>
    <h1 class="ttl" style="font-size:104px;margin-top:64px;max-width:1500px">${T.hook}</h1>
    ${rise(1.7 + LEAD, T.free, "sub", "margin-top:22px")}
    <div class="fill" style="bottom:150px">${stripHtml()}</div>`,
  (r, t) => {
    const p = PIECES.map(([k], i) => (k === "net" ? 0 : prog(t, C.s1[0] + (PIECES.length - 1 - i) * 0.55, 0.7, inout)));
    PIECES.forEach(([k], i) => i && cut(r, k, p[i], 40));
    whole(r, p);
  }],

  [2, 13, `<h1 class="ttl" style="font-size:104px;line-height:1.3">${T.problem}<br><span data-at="${C.s2[0]}" style="display:inline-block">${T.problem2}</span></h1>
    ${rise(C.s2[1], T.paper, "sub", "margin-top:20px;font-size:44px")}
    <div class="hide3 fill" style="bottom:120px">${T.spots.map(([h, p], i) => rise(C.s2[2 + i], `${[ICON.box, ICON.back, ICON.truck][i]}<h3>${h}</h3><p>${p}</p>`, "spot")).join("")}</div>
    <div class="grow fill">${months.map((m) => `<i data-h="${(m.revenue / src.revenue) * 100}"></i>`).join("")}</div>`,
  (r, t) => {
    const box = r.querySelector(".grow");
    box.style.opacity = 1 - prog(t, C.s2[2] - 0.6, 0.4);
    [...box.children].forEach((b, i) => { b.style.height = `${b.dataset.h * prog(t, 0.25 + i * 0.09, 0.8)}%`; });
  }],

  [3, 16, `<h1 class="ttl" style="font-size:60px">${T.example.replace("4", num("4"))}</h1>
    <div class="charts fill" style="top:250px">${colChart("rev", 0)}${colChart("profit", 1)}${colChart("cash", 2)}</div>`,
  (r, t) => {
    drawCharts(r, t, { rev: 0.7, profit: C.s3[2], cash: C.s3[3] }, { rev: C.s3[0] + 0.2, profit: C.s3[2] + 0.6, cash: C.s3[4] });
  }],

  [5, 14, `<h1 class="ttl" style="font-size:60px">${T.where}</h1>
    <div style="display:flex;align-items:flex-end;gap:40px;margin-top:26px"><p class="huge">${num("100")}<span class="u">&nbsp;${T.unit}</span></p><p class="ttl keep" style="font-size:54px;padding-bottom:52px;color:var(--yours-text)">${T.keep}</p></div>
    <div class="fill" style="top:600px">${stripHtml({ productCost: T.cuts[0], ads: T.cuts[1], shipping: T.cuts[2], rest: T.cuts[3] })}</div>`,
  (r, t) => {
    const at = { productCost: C.s5[0], ads: C.s5[1], shipping: C.s5[2], rest: C.s5[3] };
    let left = 100;
    const p = PIECES.map(([k, v]) => { const x = k === "net" ? 0 : prog(t, at[k], 0.8, inout); left -= x * v; return x; });
    PIECES.forEach(([k], i) => i && cut(r, k, p[i]));
    whole(r, p);
    r.querySelector(".huge .num").textContent = left > 99.95 ? "100" : dec(left);
    r.querySelector(".keep").style.opacity = prog(t, C.s5[4] - 1.2, 0.6);
  }],

  [8, 13, `<div style="display:flex;gap:140px">
      ${rise(C.s8[0], `<p class="sub">${T.cash1}</p><p class="ttl" style="font-size:92px;line-height:1.25">${num(money(quarters[3].profit, true))}</p>`)}
      ${rise(C.s8[1], `<p class="sub">${T.cash2}</p><p class="ttl is-neg" style="font-size:92px;line-height:1.25">${num(money(quarters[3].cash, true))}</p>`)}</div>
    ${rise(C.s8[0] + 0.5, `<span><i style="background:var(--left)"></i>${T.inn}</span><span><i style="background:var(--cost)"></i>${T.out}</span>`, "legend", "margin-top:34px")}
    <div class="months fill" style="bottom:140px">${monthsHtml}</div>`,
  (r, t) => {
    drawMonths(r, t, C.s8[0] + 0.7, C.s8[3] + 0.4);
  }],

  [7, 13, `<h1 class="ttl" style="font-size:60px">${T.diag}</h1>
    <div class="app" style="zoom:${MEASURED[LANG] ? 1.62 : 1.5};inset-inline:${MEASURED[LANG] ? 92 : 100}px;top:148px" data-at="${C.s7[0]}">${diagHtml}</div>`,
  (r, t) => {
    drawFindings(r, t, [[0, C.s7[1] - 0.5, C.s7[2] - 0.2], [1, C.s7[2] - 0.2, C.s7[3] - 0.2], [4, C.s7[3] - 0.2, 99]]);
  }],

  [9, 12, `${T.steps.map(([h, s], i) => `<div class="step" data-step="${i}" style="position:absolute;top:78px"><b class="num">${i + 1}</b><span>${h}</span>${s ? `<small>${s}</small>` : ""}</div>`).join("")}
    <div class="win" data-at="${C.s9[0] - 1.6}" style="inset-inline:150px;top:206px;height:790px">
      <div class="app-form" style="zoom:${FORM_ZOOM}">${formHtml}</div>
      <div class="app-diag" style="zoom:1.5;position:absolute;inset:0;padding:32px 36px;background:var(--bg)"><h2 class="section-title">${renderDiagnosis(ctx).title}</h2>${diagHtml}</div>
      <svg class="cursor" viewBox="0 0 24 24"><path d="M5 2l14 11-6.5.8L16.5 21l-3 1.3-3.3-7L5 19z" fill="#14211B" stroke="#fff" stroke-width="1.5"/></svg></div>`,
  (r, t) => {
    const at = [0.2, C.s9[1] - 0.35, C.s9[2] - 0.1];
    r.querySelectorAll(".step").forEach((el, i) => {
      const a = prog(t, at[i], 0.4) * (i < 2 ? 1 - prog(t, at[i + 1] - 0.25, 0.25) : 1);
      el.style.opacity = a;
      el.style.transform = `translateY(${(1 - prog(t, at[i], 0.5)) * 24}px)`;
    });
    typeAnswers(r, t, C.s9[1] + 0.1, C.s9[2] - 0.75);
    // Pointer goes to the button, clicks, and the diagnosis opens.
    const c = r.querySelector(".cursor");
    const click = C.s9[2] - 0.15;
    const go = prog(t, click - 0.65, 0.5, inout);
    c.style.opacity = prog(t, click - 0.7, 0.15) * (1 - prog(t, click + 0.15, 0.2));
    const win = r.querySelector(".win");
    const wr = win.getBoundingClientRect();
    const br = r.querySelector(".quick .btn").getBoundingClientRect();
    const k = wr.width / win.offsetWidth; // the live page is scaled to the window
    c.style.left = `${lerp(810, (br.left + br.width / 2 - wr.left) / k, go)}px`;
    c.style.top = `${lerp(420, (br.top + br.height / 2 - wr.top) / k, go)}px`;
    c.style.transform = `scale(${t > click - 0.08 && t < click + 0.08 ? 0.86 : 1})`;
    const d = r.querySelector(".app-diag");
    const p = prog(t, click + 0.1, 0.45);
    d.style.opacity = p;
    d.style.transform = `translateY(${(1 - p) * 26}px)`;
    d.querySelectorAll(".finding").forEach((f, i) => {
      f.querySelector(".finding-body").style.display = i ? "none" : "";
      f.querySelector(".chev").style.transform = i ? "translateY(-3px) rotate(45deg)" : "translateY(2px) rotate(225deg)";
    });
  }],

  [11, 9, `<div class="phone" data-at="0.15"><div class="start-side" style="zoom:1.18"><div class="sheet">${resultHtml}</div></div></div>
    <h1 class="ttl" style="font-size:80px;max-width:980px">${T.priv}</h1>
    <ul class="nos" style="margin-top:70px">${T.nos.map((n, i) => `<li data-at="${C.s11[i]}">${ICON.check}<span>${n}</span></li>`).join("")}</ul>
    ${rise(C.s11[3], T.backup, "sub", "margin-top:60px;font-size:44px")}`],

  [12, 8.5, `<div class="word" data-at="0.1" style="font-size:120px"><span class="mark" style="block-size:86px"><i></i><i></i><i></i></span><span>${T.brand}</span></div>
    ${rise(0.35, T.cta, "ttl", "font-size:84px;margin-top:70px")}
    ${rise(1.2, "ayoub-jaafar-dev.github.io/hamesh", "url", "margin-top:56px")}
    <div class="fill" style="bottom:140px" data-at="0.7"><div style="zoom:.42">${stripHtml()}</div></div>`,
  (r, t) => {
    const p = PIECES.map(([k], i) => (k === "net" ? 0 : prog(t, C.s12[0] - 1 + (PIECES.length - 1 - i) * 0.3, 0.6, inout)));
    PIECES.forEach(([k], i) => i && cut(r, k, p[i], 0));
    whole(r, p);
  }],
];

// What the other videos build with.
const KIT = {
  LANG, RTL, CUES: CUES[`${LANG}-${Q.get("video")}`], ASK: RTL ? "؟" : "?", dec,
  T, LEAD, months, quarters, share, rest, net, PIECES, ICON, mark, diagHtml, formHtml, FORM_ZOOM, exampleHtml, monthsHtml,
  clamp, inout, prog, lerp, num, money, rise, stripHtml, cut, whole, colChart, drawCharts, drawMonths, drawFindings, typeAnswers,
};
const SCENES = OTHER ? OTHER.scenes(KIT) : MAIN;

// Durations can be stretched to fit the voice: ?durations=10.2,13,… (seconds per scene; 0 or
// missing keeps the default). render-video.cjs --audio sets it from the audio files.
const OVERRIDE = (Q.get("durations") || "").split(",").map(Number);
const lens = SCENES.map(([, d], i) => (OVERRIDE[i] > 0 ? OVERRIDE[i] : d));
const starts = lens.map((_, i) => lens.slice(0, i).reduce((a, b) => a + b, 0));
const TOTAL = lens.reduce((a, b) => a + b, 0);

const stage = document.getElementById("stage");
stage.innerHTML = SCENES.map(([, , html]) => `<section class="scene">${html}</section>`).join("");
const scenes = [...stage.children];
stage.querySelectorAll(".quick .btn").forEach((b) => (b.type = "button"));

// Music credit on the last scene (?credit=…, set by render-video.cjs). textContent: never HTML.
if (Q.get("credit")) {
  const p = document.createElement("p");
  p.className = "credit";
  p.textContent = Q.get("credit").slice(0, 200);
  scenes.at(-1).append(p);
}

function renderAt(t) {
  scenes.forEach((s, i) => {
    const lt = t - starts[i];
    const on = lt >= 0 && lt < lens[i];
    s.style.visibility = on || (i === scenes.length - 1 && lt >= lens[i]) ? "visible" : "hidden";
    if (!on) return;
    // Out, then in: the page colour never changes, so two scenes never show through each other.
    const fin = i === 0 ? 1 : prog(lt, 0, 0.3);
    s.style.opacity = i === scenes.length - 1 ? fin : fin * (1 - prog(lt, lens[i] - 0.28, 0.28));
    s.querySelectorAll("[data-at]").forEach((el) => {
      const p = prog(lt, Number(el.dataset.at), 0.65);
      el.style.opacity = p;
      el.style.transform = p < 1 ? `translateY(${(1 - p) * 34}px)` : "";
    });
    SCENES[i][3]?.(s, lt, lens[i]);
  });
}

window.VOICE = SCENES.map(([v]) => v);
window.BASE_DURATIONS = SCENES.map(([, d]) => d);
window.LEAD = LEAD;
window.HOLD = OTHER?.HOLD ?? 1.5; // extra time on the last scene, to read the address
window.TOTAL = TOTAL;
window.STARTS = starts;
window.renderAt = renderAt;
renderAt(0);
window.deckReady = Promise.all([400, 500, 600].flatMap((w) => [document.fonts.load(`${w} 40px "Readex Pro"`, "هامش"), document.fonts.load(`${w} 40px "Readex Pro"`, "Hamesh 123")])).then(() => {
  document.querySelectorAll("[data-full]").forEach((b) => { b.style.height = ""; delete b.dataset.full; });
});

if (!Q.has("frames")) {
  const fit = () => {
    const s = Math.min(innerWidth / W, innerHeight / H);
    Object.assign(document.documentElement.style, { width: `${innerWidth}px`, height: `${innerHeight}px`, background: "#14211B" });
    Object.assign(document.body.style, { position: "absolute", left: `${(innerWidth - W * s) / 2}px`, top: `${(innerHeight - H * s) / 2}px`, transformOrigin: "0 0", transform: `scale(${s})` });
  };
  fit();
  addEventListener("resize", fit);
  window.deckReady.then(() => {
    const t0 = performance.now();
    const tick = (now) => {
      renderAt(((now - t0) / 1000) % (TOTAL + 2));
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
