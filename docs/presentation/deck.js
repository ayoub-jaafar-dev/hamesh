// Hamesh presentation deck: deterministic timeline. window.renderAt(seconds) draws one frame.
// ?lang=ar (default) or ?lang=en. All numbers come from the app's example data (src/sample.js).
// Opened in a browser it plays by itself, scaled to the window, and loops.
// With ?frames (used by render-video.cjs) it does nothing until renderAt(t) is called.
const LANG = new URLSearchParams(location.search).get("lang") === "en" ? "en" : "ar";
document.documentElement.lang = LANG;
document.documentElement.dir = LANG === "ar" ? "rtl" : "ltr";
const AR = LANG === "ar";
const N = (s) => `<span class="num">${s}</span>`;
const img = (name) => `img/${LANG}-${name}.png`;

const T = AR ? {
  brand: "هامش",
  s1k: "أداة مجانية ومفتوحة المصدر · للبائعين أونلاين و COD فالمغرب",
  s1t: "شوف المارج ديالك طبقة بطبقة،<br>وواش الكاش فلو كيكبر مع المبيعات.",
  s2k: "المشكل",
  s2t: "المبيعات طالعة… والفلوس فين هي؟",
  s2l: [
    "الشيفر دافير كيطلع، ولكن الفلوس اللي فجيبك ما كيطلعوش معاه.",
    "البيلون (الربح فالورق) ماشي هو الكاش فلو (الفلوس اللي دخلات بصح).",
    "شهر واحد كيكذب: الستوك اللي شريتي، الروتور، والفلوس اللي باقا عند شركة الليفريزون.",
  ],
  s3k: "مثال: متجر COD · الربع 4 - 2026 مقارنة مع الربع 3",
  s3t: "كلشي باين مزيان… حتى كتشوف الكاش",
  s3c: ["الشيفر دافير", "الربح فالورق", "الكاش فلو"],
  s3s: ["مقارنة مع الربع اللي قبل", "الربح الصافي من الشيفر دافير", "كان +31,000 DH فالربع اللي قبل"],
  s3call: "المبيعات طلعات، والربح فالورق مزيان… ولكن خرجو فلوس كثر من اللي دخلو.",
  s4k: "الفكرة ديال هامش",
  s4t: "3 قواعد بسيطة",
  s4l: [
    "البيلون ماشي هو الكاش فلو: شوف بجوج.",
    "شهر واحد كيكذب: شوف آخر 3، 6 و 12 شهر.",
    "قشّر المارج طبقة بطبقة، وكل 3 شهور شوف شمن طبقة تنقصات.",
  ],
  s5k: "المارج طبقة بطبقة · الربع 4 - 2026",
  s5t: "منين كيمشي كل درهم كتبيعو؟",
  wf: ["شيفر دافير", "مور ثمن البرودوي", "مور الأدز", "مور الليفريزون والروتور", "مور الأدوات", "ربح النشاط", "الربح الصافي"],
  s5call: `على كل ${N("100")} درهم كتبيع، كيبقاو ليك ${N("21.9")} درهم.`,
  s6k: "مقارنة الأرباع · الربع 3 ← الربع 4",
  s6t: "شمن طبقة تنقصات؟",
  s6h: ["", "الربع 3", "", "الربع 4", "التبدل"],
  s6r: ["الأدز (% من الشيفر دافير)", "الليفريزون والروتور", "الربح الصافي", "نسبة التوصيل"],
  s6call: "كل 3 شهور: گلس 10 دقايق، وشوف الطبقة اللي تنقصات بالنقط.",
  s7k: "التشخيص",
  s7t: "جمل واضحة، وفين خاصك تقلب",
  s7call: "كل ملاحظة معاها «فين تقلب»: الستوك وشركة الليفريزون، الـ CPA والكريياتيف، الكونفيرماسيون والروتور.",
  s8k: "الكاش فلو مقابل البيلون",
  s8t: "الربح فالورق ≠ الفلوس فجيبك",
  s8l: [
    `الربح فالورق: ${N("+72,550 DH")}`,
    `الكاش اللي تحرك: ${N("−54,100 DH")}`,
    `نسبة التحصيل: ${N("88.9%")} (كان ${N("93.2%")})`,
  ],
  s8call: "شهر نونبر: شريتي ستوك كبير. الربح ما تبدلش بزاف، ولكن الكاش طاح.",
  s9k: "كيفاش تخدم بيه",
  s9t: "3 خطوات",
  s9s: [
    ["حل الصفحة", "ما كاين لا حساب لا تسجيل. كتخدم فالبراوزر، حتى فالتيليفون."],
    ["دخل الأرقام ديال كل شهر", "الشيفر دافير، ثمن البرودوي، الأدز، الليفريزون، الفلوس اللي دخلات وخرجات… ولا جرب بأرقام المثال."],
    ["كل 3 شهور، قرا التشخيص", "شوف شنو تبدل، وابدا من الطبقة اللي تنقصات كثر."],
  ],
  s10k: "باش نكونو واضحين",
  s10t: "شنو كيعطيك هامش، وشنو ما كيعطيكش",
  yesT: "كيعطيك",
  yes: [
    "المارج طبقة بطبقة، بالدرهم وبالنسبة",
    "مقارنة الأرباع بالنقط، بالأخضر والحمر",
    "الكاش فلو حدا الربح فالورق",
    "تشخيص بالدارجة ولا بالإنجليزية، مع فين تقلب",
    "إكسبور وإمبور JSON و CSV (باكاپ)",
  ],
  noT: "ما كيعطيكش",
  no: [
    "ماشي محاسب، وماشي استشارة ديال الضرائب",
    "ما مربوطش مع Shopify ولا YouCan: كتدخل الأرقام بيدك",
    "ما كيبدلش العملات (MAD، USD، EUR غير للعرض)",
    "ما كيسنكرونيزيش بين الأجهزة: دير إكسبور",
    "ما كيصلحش الأرقام الغالطين: النتيجة على قد الأرقام اللي دخلتي",
  ],
  s11k: "الخصوصية",
  s11t: "الأرقام ديالك ما كيخرجوش من الجهاز ديالك",
  s11b: ["بلا حساب", "بلا سيرفور", "بلا تتبع", "مجاني", "مفتوح المصدر (MIT)", "دارجة و English", "كيخدم فالتيليفون"],
  s11l: "كلشي كيتسجل غير فالبراوزر ديالك. ديما دير إكسبور JSON كباكاپ.",
  s12t: "جرب هامش بأرقام المثال فدقيقة",
  s12l: "وكل 3 شهور، گلس وشوف شمن طبقة تنقصات.",
} : {
  brand: "Hamesh",
  s1k: "Free & open source · for online and COD sellers in Morocco",
  s1t: "See your margin layer by layer,<br>and whether your cash grows with your sales.",
  s2k: "The problem",
  s2t: "Sales are up… so where is the money?",
  s2l: [
    "Revenue goes up, but the money in your pocket does not follow.",
    "The P&L (profit on paper) is not the cash flow (money that really came in).",
    "One month lies: stock you bought, returns, money still held by the delivery company.",
  ],
  s3k: "Example: a COD shop · Q4 2026 vs Q3",
  s3t: "Everything looks fine… until you check the cash",
  s3c: ["Revenue", "Profit on paper", "Cash flow"],
  s3s: ["vs previous quarter", "net margin", "was +31,000 DH the quarter before"],
  s3call: "Sales went up and profit on paper looks fine… but more money went out than came in.",
  s4k: "The idea behind Hamesh",
  s4t: "3 simple rules",
  s4l: [
    "The P&L is not the cash flow: look at both.",
    "One month lies: look at the last 3, 6 and 12 months.",
    "Peel the margin layer by layer, and every 3 months check which layer shrank.",
  ],
  s5k: "Margin, layer by layer · Q4 2026",
  s5t: "Where does every dirham you sell go?",
  wf: ["Revenue", "After product cost", "After ads", "After shipping & returns", "After tools", "Operating profit", "Net profit"],
  s5call: `For every ${N("100 DH")} you sell, ${N("21.9 DH")} stays with you.`,
  s6k: "Quarter comparison · Q3 → Q4",
  s6t: "Which layer shrank?",
  s6h: ["", "Q3", "", "Q4", "Change"],
  s6r: ["Ad spend (% of revenue)", "Shipping & returns", "Net margin", "Delivery rate"],
  s6call: "Every 3 months: sit down for 10 minutes and find the layer that shrank, in points.",
  s7k: "Diagnosis",
  s7t: "Plain sentences, and where to look",
  s7call: "Every finding comes with “where to look”: stock and the delivery company, CPA and creatives, confirmation and returns.",
  s8k: "Cash flow vs P&L",
  s8t: "Profit on paper ≠ money in your pocket",
  s8l: [
    `Profit on paper: ${N("+72,550 DH")}`,
    `Cash that moved: ${N("−54,100 DH")}`,
    `Collection rate: ${N("88.9%")} (was ${N("93.2%")})`,
  ],
  s8call: "In November the shop bought a lot of stock. Profit barely moved, but cash dropped.",
  s9k: "How to use it",
  s9t: "3 steps",
  s9s: [
    ["Open the page", "No account, no sign-up. Runs in your browser, on your phone too."],
    ["Enter each month's numbers", "Revenue, product cost, ads, shipping, cash in and out… or try the example data."],
    ["Every 3 months, read the diagnosis", "See what changed, and start with the layer that shrank most."],
  ],
  s10k: "To be clear",
  s10t: "What Hamesh gives you, and what it doesn't",
  yesT: "It gives you",
  yes: [
    "Your margin layer by layer, in money and %",
    "Quarter comparison in points, green and red",
    "Cash flow next to profit on paper",
    "A diagnosis in Darija or English, with where to look",
    "JSON and CSV export/import (backup)",
  ],
  noT: "It does not",
  no: [
    "Replace an accountant or give tax advice",
    "Connect to Shopify or YouCan: you type the numbers",
    "Convert currencies (MAD, USD, EUR are display only)",
    "Sync between devices: export a backup",
    "Fix wrong numbers: the result is only as good as what you enter",
  ],
  s11k: "Privacy",
  s11t: "Your numbers never leave your device",
  s11b: ["No account", "No server", "No tracking", "Free", "Open source (MIT)", "Darija & English", "Works on phones"],
  s11l: "Everything is saved only in your browser. Export a JSON backup from time to time.",
  s12t: "Try Hamesh with the example data in one minute",
  s12l: "And every 3 months, sit down and check which layer shrank.",
};

const arrow = AR ? "←" : "→";
const PTS = AR ? "نقطة" : "pts";
const at = (s, html, tag = "div", cls = "") => `<${tag} class="${cls}" data-at="${s}">${html}</${tag}>`;

// [duration in seconds, html]
const SLIDES = [
  [7, `<div class="margin-line"></div>
    ${at(0.2, T.s1k, "p", "kicker")}
    ${at(0.5, T.brand, "div", "big-brand")}
    ${at(1.4, T.s1t, "h1", "")}`],
  [10, `${at(0.1, T.s2k, "p", "kicker")}${at(0.3, T.s2t, "h2")}
    <ul class="list">${T.s2l.map((l, i) => at(1.2 + i * 1.6, `<span class="dot num">${i + 1}</span><span>${l}</span>`, "li")).join("")}</ul>`],
  [11, `${at(0.1, T.s3k, "p", "kicker")}${at(0.3, T.s3t, "h2")}
    <div class="cards">
      ${at(1.0, `<p class="label">${T.s3c[0]}</p><p class="value num" data-count="332000" data-suffix=" DH">0 DH</p><p class="sub pos num">▲ +17.7%</p><p class="label" style="margin-top:6px">${T.s3s[0]}</p>`, "div", "card")}
      ${at(2.0, `<p class="label">${T.s3c[1]}</p><p class="value num" data-count="72550" data-suffix=" DH">0 DH</p><p class="sub num">21.9%</p><p class="label" style="margin-top:6px">${T.s3s[1]}</p>`, "div", "card")}
      ${at(3.2, `<p class="label">${T.s3c[2]}</p><p class="value neg num" data-count="-54100" data-suffix=" DH">0 DH</p><p class="sub neg num">▼</p><p class="label" style="margin-top:6px">${T.s3s[2]}</p>`, "div", "card is-neg")}
    </div>
    ${at(5.0, T.s3call, "p", "callout neg")}`],
  [11, `${at(0.1, T.s4k, "p", "kicker")}${at(0.3, T.s4t, "h2")}
    <ul class="list" style="gap:20px">${T.s4l.map((l, i) => at(1.0 + i * 1.8, `<span class="dot num">${i + 1}</span><span>${l}</span>`, "li")).join("")}</ul>
    ${at(6.4, `<img class="shot" src="${img("overview")}" alt="" style="width:1400px;margin-top:36px">`, "div", "")}`],
  [13, `${at(0.1, T.s5k, "p", "kicker")}${at(0.3, T.s5t, "h2")}
    <div class="wf">${[
      [100, 332000, "#232D80"], [67.7, 224700, "#2E3A9E"], [43.2, 143500, "#3D49B0"], [32.6, 108200, "#4F5BBC"],
      [30.0, 99600, "#5D69C2"], [23.2, 77100, "#6E78C8"], [21.9, 72550, "#1C7348"],
    ].map(([p, v, c], i) => `<div class="wf-row" data-at="${0.8 + i * 0.7}">
        <span class="wf-name">${T.wf[i]}</span>
        <div class="wf-track"><div class="wf-fill" style="--c:${c}" data-bar="${p}" data-bar-at="${1.0 + i * 0.7}"></div></div>
        <span class="wf-val num">${v.toLocaleString("en-US")} DH<small>${p.toFixed(1)}%</small></span></div>`).join("")}
    </div>
    ${at(6.6, T.s5call, "p", "callout")}`],
  [11, `${at(0.1, T.s6k, "p", "kicker")}${at(0.3, T.s6t, "h2")}
    ${at(0.6, T.s6h.map((h) => `<span>${h}</span>`).join(""), "div", "cmp-head")}
    <div class="cmp">${[
      [T.s6r[0], "21.0%", "24.5%", `+3.5 ${PTS}`], [T.s6r[1], "9.0%", "10.6%", `+1.7 ${PTS}`],
      [T.s6r[2], "26.0%", "21.9%", `−4.2 ${PTS}`], [T.s6r[3], "74.1%", "65.2%", `−9.0 ${PTS}`],
    ].map(([n, a, b, d], i) => at(1.0 + i * 0.9, `<span class="name">${n}</span><span class="num">${a}</span><span class="arrow">${arrow}</span><span class="num"><b>${b}</b></span><span class="pill bad"><span class="num">${d.split(" ")[0]}</span> ${d.split(" ")[1]}</span>`, "div", "cmp-row")).join("")}</div>
    ${at(5.2, T.s6call, "p", "callout")}`],
  [13, `${at(0.1, T.s7k, "p", "kicker")}${at(0.3, T.s7t, "h2")}
    ${at(0.8, `<img src="${img("diagnosis")}" alt="" data-pan="2.5" data-pan-end="10">`, "div", "pan")}
    ${at(10.4, T.s7call, "p", "callout")}`],
  [11, `${at(0.1, T.s8k, "p", "kicker")}${at(0.3, T.s8t, "h2")}
    ${at(0.8, `<img class="shot" src="${img("cash")}" alt="" style="width:1380px">`, "div", "shot-wrap")}
    <div class="badges" style="margin-top:34px">${T.s8l.map((l, i) => at(2.2 + i * 0.9, l, "span", "badge")).join("")}</div>
    ${at(5.4, T.s8call, "p", "callout neg")}`],
  [12, `${at(0.1, T.s9k, "p", "kicker")}${at(0.3, T.s9t, "h2")}
    <div class="steps">${T.s9s.map(([h, p], i) => at(1.0 + i * 1.6, `<div class="n num">${i + 1}</div><h3>${h}</h3><p>${p}</p>`, "div", "step")).join("")}</div>
  `],
  [14, `${at(0.1, T.s10k, "p", "kicker")}${at(0.3, T.s10t, "h2")}
    <div class="two-col">
      ${at(1.0, `<h3>${T.yesT}</h3><ul>${T.yes.map((l, i) => at(1.6 + i * 0.6, `<b>✓</b><span>${l}</span>`, "li")).join("")}</ul>`, "div", "col yes")}
      ${at(5.0, `<h3>${T.noT}</h3><ul>${T.no.map((l, i) => at(5.6 + i * 0.6, `<b>✕</b><span>${l}</span>`, "li")).join("")}</ul>`, "div", "col no")}
    </div>`],
  [9, `${at(0.1, T.s11k, "p", "kicker")}${at(0.3, T.s11t, "h2")}
    <div class="badges">${T.s11b.map((b, i) => at(1.0 + i * 0.35, b, "span", "badge")).join("")}</div>
    ${at(4.2, T.s11l, "p", "callout")}`],
  [8, `<div class="margin-line"></div>
    ${at(0.2, T.brand, "div", "big-brand")}
    ${at(0.8, T.s12t, "h2", "")}
    ${at(1.6, T.s12l, "p", "lead")}
    ${at(2.6, "github.com/ayoub-jaafar-dev/hamesh", "p", "url")}`],
];

// Slide durations can be stretched to fit a voice-over: ?durations=7,10.5,... (seconds, per
// slide; 0 or missing keeps the default). render-video.cjs --audio sets it from the audio files.
window.BASE_DURATIONS = SLIDES.map(([d]) => d);
const OVERRIDE = (new URLSearchParams(location.search).get("durations") || "").split(",").map(Number);
SLIDES.forEach((s, i) => {
  if (OVERRIDE[i] > 0) s[0] = OVERRIDE[i];
});

const FADE = 0.5; // cross-fade between slides
const starts = [];
let acc = 0;
for (const [d] of SLIDES) { starts.push(acc); acc += d; }
const TOTAL = acc;

const stage = document.getElementById("stage");
stage.innerHTML = SLIDES.map(([, html]) => `<section class="slide">${html}</section>`).join("");
document.getElementById("brandmark").textContent = T.brand;
const slides = [...stage.children];

// Music credit on the last slide (?credit=…, set by render-video.cjs). textContent: never HTML.
const CREDIT = new URLSearchParams(location.search).get("credit");
if (CREDIT) {
  const p = document.createElement("p");
  p.className = "footnote num";
  p.dataset.at = "3";
  p.textContent = CREDIT.slice(0, 200);
  slides[slides.length - 1].append(p);
}

const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (p) => 1 - Math.pow(1 - p, 3);
const fmt = (v) => `${v < 0 ? "−" : ""}${Math.round(Math.abs(v)).toLocaleString("en-US")}`;

function renderAt(t) {
  slides.forEach((s, i) => {
    const lt = t - starts[i];
    const d = SLIDES[i][0];
    let op = 0;
    if (lt >= 0 && lt < d + FADE) {
      const fin = i === 0 ? 1 : clamp(lt / FADE);
      const fout = i === slides.length - 1 ? 1 : clamp((d + FADE - lt) / FADE);
      op = Math.min(fin, fout);
    }
    s.style.opacity = op;
    s.style.visibility = op > 0 ? "visible" : "hidden";
    if (op === 0) return;
    s.querySelectorAll("[data-at]").forEach((el) => {
      const p = ease(clamp((lt - Number(el.dataset.at)) / 0.6));
      el.style.opacity = p;
      el.style.transform = `translateY(${(1 - p) * 26}px)`;
    });
    s.querySelectorAll("[data-bar]").forEach((el) => {
      const p = ease(clamp((lt - Number(el.dataset.barAt)) / 0.9));
      el.style.width = `${Number(el.dataset.bar) * p}%`;
    });
    s.querySelectorAll("[data-pan]").forEach((el) => {
      const box = el.parentElement;
      const max = Math.max(0, el.offsetHeight - box.clientHeight);
      const a = Number(el.dataset.pan), b = Number(el.dataset.panEnd);
      const p = clamp((lt - a) / (b - a));
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      el.style.transform = `translateY(${-max * e}px)`;
    });
    s.querySelectorAll("[data-count]").forEach((el) => {
      const host = el.closest("[data-at]");
      const p = ease(clamp((lt - Number(host?.dataset.at || 0) - 0.1) / 1.2));
      const v = Number(el.dataset.count) * p;
      el.textContent = `${v > 0 && Number(el.dataset.count) < 0 ? "" : ""}${fmt(v)}${el.dataset.suffix || ""}`;
    });
  });
  document.getElementById("progress").style.transform = `scaleX(${clamp(t / TOTAL)})`;
}

window.TOTAL = TOTAL;
window.renderAt = renderAt;
window.deckReady = document.fonts.ready.then(() => Promise.all([...document.images].map((im) => im.decode().catch(() => {}))));
renderAt(0);

if (!new URLSearchParams(location.search).has("frames")) {
  const fit = () => {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    Object.assign(document.documentElement.style, { width: `${innerWidth}px`, height: `${innerHeight}px`, background: "#1B2136" });
    Object.assign(document.body.style, { position: "absolute", left: `${(innerWidth - 1920 * s) / 2}px`, top: `${(innerHeight - 1080 * s) / 2}px`, transformOrigin: "0 0", transform: `scale(${s})` });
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
