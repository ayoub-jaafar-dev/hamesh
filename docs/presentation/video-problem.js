// "Problem first" video, 16:9: ?video=problem. Same parts, style and numbers as the main deck;
// only the order and the words differ. Texts of the voice: narration.json, "<lang>-problem".

// Darija: seconds into each voice clip when a phrase starts, measured from the recorded voice;
// measure again if it is recorded again. The other languages are in cues.js (make-voice.py).
const DARIJA_CUES = {
  p1: [1.1, 3.3], p2: [2.2, 4.3, 6.45, 8.5, 10.4, 12.3, 13.41], p3: [1.2, 4.2, 8.75], p4: [0.95, 2.3, 3.5, 5.95, 6.7, 7.55],
  p5: [1.75, 3.45], p6: [1.2, 2.65], p7: [0.0, 1.1, 1.95, 4.75, 5.75],
};

const WORDS = {
 ar: {
  sell: "كتبيع مزيان…", empty: "وما كتلقاش الفلوس؟", hook: ["شوف فين كيمشيو", "الأرباح ديالك"],
  tag: "متجر كمثال · آخر 3 شهور", tag4: "متجر كمثال · آخر 4 أرباع", from: "من كل 100 درهم كيبيع", left: "شحال بقا؟", unit: "درهم",
  cuts: { productCost: "السلعة", ads: "الأدز", shipping: "التوصيل والروتور", rest: "أدوات ومصاريف" },
  paper: "الأرباح فالوراق ماشي هي الفلوس اللي فجيبك",
  why: "علاش؟ ستوك كبير فنونبر", you: "ونتا، فين واقفين الفلوس ديالك؟",
  app: "كيوريك", ask: "جاوب على 5 ديال الأسئلة", layer: "كل 3 شهور: شمن طبقة نقصات، وفين تقلب",
  free: ["مجاني", "بلا حساب", "الأرقام ديالك كيبقاو فالجهاز ديالك"],
 },
 arb: {
  sell: "مبيعاتك جيدة…", empty: "ولا تجد المال؟", hook: ["اكتشف أين", "تذهب أرباحك"],
  tag: "متجر نموذجي · آخر 3 أشهر", tag4: "متجر نموذجي · آخر 4 أرباع", from: "من كل 100 درهم من المبيعات", left: "كم بقي؟", unit: "درهم",
  cuts: { productCost: "المنتجات", ads: "الإعلانات", shipping: "الشحن والمرتجعات", rest: "أدوات ومصاريف" },
  paper: "الربح على الورق ليس المال الذي في جيبك",
  why: "لماذا؟ مخزون كبير في نونبر", you: "وأنت، أين تجمّدت أموالك؟",
  app: "يُريك ذلك", ask: "أجب عن 5 أسئلة", layer: "كل 3 أشهر: أي طبقة تقلّصت، وأين تبحث",
  free: ["مجاني", "بلا حساب", "أرقامك تبقى في جهازك"],
 },
 fr: {
  sell: "Vous vendez bien…", empty: "mais où est l’argent\u00a0?", hook: ["Voyez où part", "votre bénéfice"],
  tag: "Boutique d’exemple · 3 derniers mois", tag4: "Exemple · 4 trimestres", from: "Sur 100 DH de ventes", left: "Que reste-t-il\u00a0?", unit: "DH",
  cuts: { productCost: "Produits", ads: "Publicité", shipping: "Livraison<br>et retours", rest: "Outils<br>et autres" },
  paper: "Le bénéfice n’est pas l’argent en poche",
  why: "Pourquoi\u00a0?\u00a0Gros\u00a0stock\u00a0en\u00a0novembre", you: "Et vous, où est bloqué votre argent\u00a0?",
  app: "", ask: "Répondez à 5 questions", layer: "Tous les 3 mois\u00a0: ce qui a baissé, et où regarder",
  free: ["Gratuit", "Sans compte", "Vos chiffres restent chez vous"],
 },
 en: {
  sell: "Sales are good…", empty: "but where is the money?", hook: ["See where", "your profit goes"],
  tag: "Example shop · last 3 months", tag4: "Example shop · last 4 quarters", from: "Out of every 100 DH it sells", left: "What is left?", unit: "DH",
  cuts: { productCost: "Products", ads: "Ads", shipping: "Shipping<br>& returns", rest: "Tools<br>& others" },
  paper: "Profit is not the cash in your pocket",
  why: "Why?\u00a0Lots\u00a0of\u00a0stock\u00a0in\u00a0November", you: "And you, where is your money stuck?",
  app: "shows you", ask: "Answer 5 questions", layer: "Every 3 months: what shrank, and where to look",
  free: ["Free", "No account", "Your numbers stay with you"],
 },
};

export const scenes = (K) => {
  const { T, LEAD, PIECES, ICON, prog, inout, num, rise, cut, whole } = K;
  const W = WORDS[K.LANG];
  const cues = K.LANG === "ar" ? DARIJA_CUES : Object.fromEntries(Object.entries(K.CUES ?? {}).map(([n, v]) => [`p${n}`, v]));
  const C = Object.fromEntries(Object.entries(cues).map(([k, v]) => [k, v.map((x) => x + LEAD)]));
  const src = K.months.at(-1);
  const tag = `<p class="extag">${W.tag.replace("3", num("3"))}</p>`;
  const two = (a, b) => `<div data-a style="position:absolute;inset:104px 150px">${a}</div><div data-b style="position:absolute;inset:104px 150px">${b}</div>`;
  const swap = (r, t, at) => {
    r.querySelector("[data-a]").style.opacity = 1 - prog(t, at - 0.3, 0.25);
    r.querySelector("[data-b]").style.opacity = prog(t, at - 0.05, 0.3);
  };
  return [
    // The pain, on screen from the first frame; then the hook.
    [1, 6, `${two(`<h1 class="ttl" style="font-size:128px;line-height:1.3">${W.sell}<br><span class="is-neg" data-at="${C.p1[0]}" style="display:inline-block">${W.empty}</span></h1>`,
      `<h1 class="ttl" style="font-size:168px;line-height:1.3;white-space:nowrap">${W.hook.join("<br>")}</h1>`)}
      <div class="grow fill" style="block-size:470px">${K.months.map((m) => `<i data-h="${(m.revenue / src.revenue) * 100}"></i>`).join("")}</div>
      <div class="fill" data-strip style="bottom:130px">${K.stripHtml()}</div>`,
    (r, t) => {
      swap(r, t, C.p1[1]);
      const drain = prog(t, C.p1[0] + 0.5, 1.3, inout);
      const box = r.querySelector(".grow");
      box.style.opacity = 1 - prog(t, C.p1[1] - 0.3, 0.25);
      // Already growing on the first frame, so the thumbnail is not empty.
      [...box.children].forEach((b, i) => {
        b.style.height = `${b.dataset.h * (0.35 + 0.65 * prog(t, 0, 1))}%`;
        b.style.background = `linear-gradient(var(--cost) ${drain * 100}%, var(--left) ${drain * 100}%)`;
      });
      r.querySelector("[data-strip]").style.opacity = prog(t, C.p1[1], 0.4);
      const p = PIECES.map(([k], i) => (k === "net" ? 0 : prog(t, C.p1[1] + 0.6 + (PIECES.length - 1 - i) * 0.3, 0.6, inout)));
      PIECES.forEach(([k], i) => i && cut(r, k, p[i], 40));
      whole(r, p);
    }],

    // 100 DH, cut piece by piece. One decimal: the pieces and what is left add up to 100.
    [2, 16.6, `<div style="display:flex;justify-content:space-between;align-items:center"><h1 class="ttl" style="font-size:60px">${W.from.replace("100", num("100"))}</h1>${tag}</div>
      <div style="display:flex;align-items:flex-end;gap:40px;margin-top:26px"><p class="huge">${num("100")}<span class="u">&nbsp;${W.unit}</span></p><p class="ttl keep" style="font-size:54px;padding-bottom:52px;color:var(--yours-text)"></p></div>
      <div class="fill" style="top:600px">${K.stripHtml(W.cuts)}</div>`,
    (r, t) => {
      const fill = prog(t, 0.1, C.p2[0] - 0.1, inout); // the 100 fills up first
      const at = { productCost: C.p2[1], ads: C.p2[2], shipping: C.p2[3], rest: C.p2[4] };
      // The voice asks "how much is left?" first: no answer on screen before it says it.
      const told = t >= C.p2[6];
      const asked = !told && t >= at.rest + 0.8;
      let left = 100;
      const p = PIECES.map(([k, v]) => { const x = k === "net" ? 0 : prog(t, at[k], 0.8, inout); if (k !== "rest" || told) left -= x * v; return x; });
      PIECES.forEach(([k], i) => i && cut(r, k, p[i]));
      whole(r, p);
      const hidden = `${(1 - fill) * 100}%`;
      r.querySelector(".bar").style.clipPath = fill < 1 ? (K.RTL ? `inset(0 0 0 ${hidden})` : `inset(0 ${hidden} 0 0)`) : "";
      r.querySelector(".huge .num").textContent = fill < 1 ? Math.round(fill * 100) : asked ? K.ASK : left > 99.95 ? "100" : K.dec(left);
      const keep = r.querySelector(".keep");
      keep.textContent = told ? T.keep : W.left;
      keep.style.opacity = told ? prog(t, C.p2[6], 0.25) : prog(t, C.p2[5] - 0.1, 0.35);
    }],

    // Profit is not cash.
    [3, 11.4, `<div style="display:flex;justify-content:space-between;align-items:center;gap:60px"><h1 class="ttl" style="font-size:52px;white-space:nowrap">${W.paper}</h1><p class="extag">${W.tag4.replace("4", num("4"))}</p></div>
      <div class="charts fill" style="top:260px;grid-template-columns:repeat(2,1fr);gap:140px">${K.colChart("profit", 1)}${K.colChart("cash", 2)}</div>`,
    (r, t) => K.drawCharts(r, t, { profit: C.p3[0], cash: C.p3[2] - 1.1 }, { profit: C.p3[1] + 0.4, cash: C.p3[2] + 0.3 })],

    // Why: the stock; then the same question to the viewer.
    [4, 9.8, `${two(`<div style="display:flex;justify-content:space-between;align-items:center"><h1 class="ttl" style="font-size:60px">${W.why}</h1>${tag}</div>
        <div class="legend" style="margin-top:20px"><span><i style="background:var(--left)"></i>${T.inn}</span><span><i style="background:var(--cost)"></i>${T.out}</span></div>
        <div class="months" style="position:absolute;inset-inline:0;bottom:60px;block-size:500px">${K.monthsHtml}</div>`,
      `<h1 class="ttl" style="font-size:92px">${W.you}</h1>
        <div class="hide3" style="position:absolute;inset-inline:0;bottom:110px">${T.spots.map(([h, p], i) => `<div class="spot">${[ICON.box, ICON.back, ICON.truck][i]}<h3>${h}</h3><p>${p}</p></div>`).join("")}</div>`)}`,
    (r, t) => {
      swap(r, t, C.p4[2]);
      K.drawMonths(r, t, 0.1, C.p4[0] + 0.2);
      // All three wait, faded, and light up when they are named.
      r.querySelectorAll(".spot").forEach((el, i) => { el.style.opacity = K.lerp(0.3, 1, prog(t, C.p4[3 + i] - 0.1, 0.4)); });
    }],

    // The app: five questions, and the answer.
    [5, 6.9, `<div class="word" style="font-size:84px">${K.mark}<span>${T.brand}</span><span style="font-weight:400;color:var(--muted);font-size:60px">${W.app}</span></div>
      <p class="ttl" data-at="${C.p5[0]}" style="position:absolute;top:104px;inset-inline-end:150px;font-size:60px;line-height:84px">${W.ask.replace("5", num("5"))}</p>
      <div class="win" data-at="0.2" style="inset-inline:150px;top:226px;height:770px"><div class="nolist" style="zoom:${K.FORM_ZOOM}">${K.formHtml}</div></div>`,
    (r, t) => K.typeAnswers(r, t, C.p5[0] - 0.2, C.p5[1] + 0.6, true)],

    // Then, every quarter.
    [6, 4.4, `<h1 class="ttl" style="font-size:60px">${W.layer.replace("3", num("3"))}</h1>
      <div class="app" style="zoom:1.5;inset-inline:100px;top:150px" data-at="0.15">${K.diagHtml}</div>`,
    (r, t) => K.drawFindings(r, t, [[1, C.p6[0] - 0.2, 99]])],

    [7, 10.1, `<div class="phone" data-at="0.15" style="top:56px;block-size:880px"><div class="start-side" style="zoom:1.18"><div class="sheet">${K.exampleHtml}</div></div></div>
      <div class="word" style="font-size:104px"><span class="mark" style="block-size:76px"><i></i><i></i><i></i></span><span>${T.brand}</span></div>
      <ul class="nos" style="margin-top:56px;gap:10px">${W.free.map((n, i) => `<li data-at="${C.p7[i]}">${ICON.check}<span>${n}</span></li>`).join("")}</ul>
      ${rise(C.p7[3] - 0.1, "ayoub-jaafar-dev.github.io/hamesh", "url", "margin-top:52px")}
      ${rise(C.p7[4] - 0.1, W.hook.join(" "), "ttl", "font-size:68px;margin-top:44px;color:var(--yours-text)")}`],
  ];
};
