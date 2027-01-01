// Instagram reel, 1080×1920: ?video=reel. Same parts, style and numbers as the main deck,
// laid out for a phone. One voice clip runs through it; the panels and captions follow PHRASES.
// Everything readable stays inside a safe box, clear of Instagram's own buttons and texts:
// at least 250 px from the top, 400 px from the bottom and 130 px from the right.
export const SIZE = [1080, 1920];
export const LEAD = 0; // the voice starts with the first frame
export const HOLD = 1.2;

// [seconds into the voice clip, caption]. No caption where the big text already says it word for word.
// Darija: measured from the recorded voice; measure again if it is recorded again. The other
// languages take their moments from cues.js (make-voice.py). The voice rounds the costs ("almost
// 32", "11"); the screen shows them with one decimal, so they add up to 100.
const DARIJA = [
  [0, ""], [2.15, "كتبيع مزيان،"], [3.05, "وفآخر الشهر ما كتلقاش الفلوس؟"],
  [5.55, "هادا متجر كمثال"], [7.25, "من كل 100 درهم:"],
  [8.65, "32.3 للسلعة"], [10.95, "24.5 للأدز"], [12.95, "10.6 للتوصيل والروتور"], [14.95, "و10.7 للمصاريف"],
  [16.6, "شحال بقا؟"], [17.73, "21.9 درهم"],
  [20.45, "ونتا، شحال كيبقى ليك؟"], [22.3, "جاوب على 5 ديال الأسئلة"], [23.9, "وهامش يقول ليك"],
  [25.15, ""], [26.7, ""],
];

const CAPTIONS = {
  arb: ["", "مبيعاتك جيدة،", "وفي آخر الشهر لا تجد المال؟", "هذا متجر نموذجي", "من كل 100 درهم:", "32.3 للمنتجات", "24.5 للإعلانات", "10.6 للشحن والمرتجعات", "و10.7 للمصاريف",
    "كم بقي؟", "21.9 درهمًا", "وأنت، كم يبقى لك؟", "أجب عن 5 أسئلة", "وهامش يخبرك", "", ""],
  fr: ["", "Vous vendez bien,", "mais pas d’argent en fin de mois\u00a0?", "Une boutique d’exemple", "Sur 100 DH\u00a0:", "32,3 pour les produits", "24,5 pour la publicité", "10,6 livraison et retours", "10,7 autres dépenses",
    "Que reste-t-il\u00a0?", "21,9 DH", "Et vous, que vous reste-t-il\u00a0?", "Répondez à 5 questions", "et Hamesh vous le dit", "", ""],
  en: ["", "Sales are good,", "but no money at month’s end?", "An example shop", "Out of every 100 DH:", "32.3 for the products", "24.5 for ads", "10.6 for shipping & returns", "10.7 for other costs",
    "What is left?", "21.9 DH", "And you, how much do you keep?", "Answer 5 questions", "and Hamesh tells you", "", ""],
};

const WORDS = {
 ar: {
  hook: "شوف فين<br>كيمشيو الأرباح<br>ديالك", hook2: "شوف فين كيمشيو الأرباح ديالك", sell: "المبيعات طالعة", empty: "والفلوس؟", tag: "متجر كمثال · آخر 3 شهور",
  cuts: { productCost: "السلعة", ads: "الأدز", shipping: "التوصيل والروتور", rest: "المصاريف" },
  left: "كيبقى ليه", of: "درهم من كل 100", you: "ونتا؟", ask: "5 ديال الأسئلة", answer: "والجواب ديالك",
  free: "مجاني، وبلا حساب", link: "الرابط فالبيو",
 },
 arb: {
  hook: "اكتشف أين<br>تذهب<br>أرباحك", hook2: "اكتشف أين تذهب أرباحك", sell: "المبيعات ترتفع", empty: "والمال؟", tag: "متجر نموذجي · آخر 3 أشهر",
  cuts: { productCost: "المنتجات", ads: "الإعلانات", shipping: '<small style="font-size:38px">الشحن<br>والمرتجعات</small>', rest: '<small style="font-size:43px">المصاريف</small>' },
  left: "يبقى له", of: "درهم من كل 100", you: "وأنت؟", ask: "5 أسئلة", answer: "وهذا جوابك",
  free: "مجاني، وبلا حساب", link: "الرابط في البايو",
  size: { link: 98 },
 },
 fr: {
  hook: "Voyez où<br>part votre<br>bénéfice", hook2: "Voyez où part votre bénéfice", sell: "Bonnes ventes", empty: "Et l’argent\u00a0?", tag: "Boutique d’exemple · 3 derniers mois",
  cuts: { productCost: "Produits", ads: "Publicité", shipping: "Livraison<br>et retours", rest: "Autres" },
  left: "Il lui reste", of: "DH sur 100", you: "Et vous\u00a0?", ask: "5 questions", answer: "Votre réponse",
  free: "Gratuit, sans compte", link: "Lien en bio",
  size: { empty: 130, you: 180, free: 80 },
 },
 en: {
  hook: "See where<br>your profit<br>goes", hook2: "See where your profit goes", sell: "Sales are up", empty: "The money?", tag: "Example shop · last 3 months",
  cuts: { productCost: "Products", ads: "Ads", shipping: "Shipping<br>& returns", rest: "Others" },
  left: "It keeps", of: "DH out of 100", you: "And you?", ask: "5 questions", answer: "Your answer",
  free: "Free, no account", link: "Link in bio",
  size: { empty: 140, you: 160 },
 },
};

export const scenes = (K) => {
  const { T, PIECES, prog, inout, clamp, num } = K;
  const W = WORDS[K.LANG];
  const size = { empty: 150, you: 250, free: 92, link: 120, ...W.size };
  const PHRASES = K.LANG === "ar" ? DARIJA : CAPTIONS[K.LANG].map((text, i) => [i ? K.CUES[1][i - 1] : 0, text]);
  const side = K.RTL ? 1 : -1; // Latin text: the column stands on the left, its labels on the right
  const at = PHRASES.map(([t]) => t);
  const digits = (s) => s.replace(/\d+([.,]\d+)?/g, (n) => num(n));
  const src = K.months.at(-1);
  // The 100 DH standing up: what is kept at the bottom, the costs cut from the top.
  let y = 0;
  const column = PIECES.map(([k, v]) => {
    const html = `<div class="vp ${k === "productCost" ? "big" : ""}" data-v="${k}" style="bottom:${y}%;height:${v}%"><i></i>${k === "net" ? "" : "<b></b>"}</div>` +
      (k === "net" ? "" : `<div class="vl" data-vl="${k}" style="bottom:${y}%;height:${v}%"><strong>${num(K.dec(v))}</strong><span>${W.cuts[k]}</span></div>`);
    y += v;
    return html;
  }).join("");
  // Panels: [from, to, html]
  const P = [
    [0, at[1], `<h1 class="hl" style="font-size:126px;top:300px;white-space:nowrap">${W.hook}</h1><div class="box" style="top:960px"><div class="hz">${K.stripHtml()}</div></div>`],
    [at[1], at[3], `<h1 class="hl" style="font-size:112px;top:280px">${W.sell}</h1><h1 class="hl is-neg" data-empty style="font-size:${size.empty}px;top:420px">${W.empty}</h1>
      <div class="box grow" style="top:760px;bottom:auto;block-size:580px;gap:14px">${K.months.map((m) => `<i data-h="${(m.revenue / src.revenue) * 100}"></i>`).join("")}</div>`],
    [at[3], at[10], `<p class="extag box" style="top:270px;inline-size:max-content">${digits(W.tag)}</p><div class="box vcol" style="top:400px">${column}<p class="vn">${num("100")}</p></div>`],
    [at[10], at[11], `<p class="extag box" style="top:270px;inline-size:max-content">${digits(W.tag)}</p><p class="hl yours" style="top:400px;font-size:120px">${W.left}</p>
      <p class="hl yours" style="top:630px;font-size:460px;line-height:1">${num(K.dec(K.net))}</p><p class="hl yours" style="top:1170px;font-size:92px">${digits(W.of)}</p>`],
    [at[11], at[12], `<h1 class="hl" style="font-size:${size.you}px;top:300px;line-height:1.2">${W.you}</h1><div class="box vask" style="top:720px"><span>${K.ASK}</span></div>`],
    [at[12], at[13], `<h1 class="hl" style="font-size:104px;top:270px">${digits(W.ask)}</h1><div class="box rform" style="top:460px">${K.formHtml}</div>`],
    [at[13], at[14], `<h1 class="hl" style="font-size:104px;top:270px">${W.answer}</h1><div class="box rres nolist" style="top:520px"><div class="start-side"><div class="sheet">${K.exampleHtml}</div></div></div>`],
    [at[14], 1e9, `<div class="word box" style="top:330px;font-size:150px"><span class="mark" style="block-size:108px"><i></i><i></i><i></i></span><span>${T.brand}</span></div>
      <p class="hl" style="top:590px;font-size:${size.free}px">${W.free}</p><p class="hl" data-link style="top:800px;font-size:${size.link}px"><span class="linkpill">${W.link}</span></p>
      <p class="hl yours" data-link style="top:1080px;font-size:84px">${W.hook2}</p>`],
  ];
  const html = P.map(([, , h]) => `<div class="pnl">${h}</div>`).join("") + '<p class="cap"><span></span></p>';

  return [[1, 29.5, html, (r, t) => {
    const panels = [...r.querySelectorAll(".pnl")];
    P.forEach(([a, b], i) => {
      const on = t >= a - 1e-6 && t < b;
      panels[i].style.visibility = on ? "visible" : "hidden";
      if (!on) return;
      const p = i ? prog(t, a, 0.28) : 1;
      panels[i].style.opacity = p;
      panels[i].style.transform = p < 1 ? `translateY(${(1 - p) * 40}px)` : "";
    });

    // Hook: the green 100 starts losing pieces at once.
    const hook = panels[0];
    const hp = PIECES.map(([k], i) => (k === "net" ? 0 : prog(t, 0.35 + (PIECES.length - 1 - i) * 0.3, 0.5, inout)));
    PIECES.forEach(([k], i) => i && K.cut(hook, k, hp[i], 36));
    K.whole(hook, hp);

    // Sales grow, then the money is not there.
    const drain = prog(t, at[2] + 0.5, 1.4, inout);
    panels[1].querySelector("[data-empty]").style.opacity = prog(t, at[2] + 0.1, 0.3);
    [...panels[1].querySelector(".grow").children].forEach((b) => {
      b.style.height = `${b.dataset.h * (0.3 + 0.7 * prog(t, at[1], 0.9))}%`;
      b.style.background = `linear-gradient(var(--cost) ${drain * 100}%, var(--left) ${drain * 100}%)`;
    });

    // The column.
    const cutAt = { productCost: at[5], ads: at[6], shipping: at[7], rest: at[8] };
    let left = 100;
    let green = 100;
    const vp = PIECES.map(([k, v]) => {
      const p = k === "net" ? 0 : prog(t, cutAt[k], 0.7, inout);
      if (k !== "rest") left -= p * v; // the answer waits for the voice: next panel
      green -= p * v;
      return p;
    });
    PIECES.forEach(([k], i) => {
      const el = panels[2].querySelector(`[data-v="${k}"]`);
      const last = i === PIECES.length - 1;
      const free = vp[i] > 0;
      const top = last || free || vp[i + 1] > 0 ? 16 : 0;
      const bottom = i === 0 || free ? 16 : 0;
      el.style.borderRadius = `${top}px ${top}px ${bottom}px ${bottom}px`;
      el.style.transform = `translateX(${-side * vp[i] * 34}px)`;
      el.style.clipPath = free ? `inset(${vp[i] * 8}px 0 0 0 round 16px)` : "none";
      el.style.paddingTop = 0;
      el.style.height = last || free || vp[i + 1] > 0 ? `${PIECES[i][1]}%` : `calc(${PIECES[i][1]}% + 2px)`;
      if (i) {
        el.lastElementChild.style.opacity = vp[i];
        el.firstElementChild.style.visibility = vp[i] < 1 ? "" : "hidden";
        const l = panels[2].querySelector(`[data-vl="${k}"]`);
        l.style.opacity = clamp(vp[i] * 1.6 - 0.6);
        l.style.transform = `translateX(${side * (1 - vp[i]) * 40}px)`;
      }
    });
    const n = panels[2].querySelector(".vn");
    n.firstElementChild.textContent = t >= cutAt.rest + 0.7 ? K.ASK : left > 99.95 ? "100" : K.dec(left);
    n.style.height = `${green}%`;

    // The five answers, typed in the app's own form.
    K.typeAnswers(panels[5], t, at[12] + 0.15, at[13] - 0.35, true);

    r.querySelectorAll("[data-link]").forEach((el, i) => {
      const p = prog(t, at[15] + i * 0.35, 0.4);
      el.style.opacity = p;
      el.style.transform = `translateY(${(1 - p) * 34}px)`;
    });
    const credit = r.querySelector(".credit");
    if (credit) credit.style.opacity = prog(t, at[14] + 0.1, 0.3);

    // Captions, in step with the voice.
    const i = at.findLastIndex((x) => t >= x - 1e-6);
    const cap = r.querySelector(".cap");
    if (cap.dataset.i !== String(i)) { cap.dataset.i = i; cap.firstElementChild.innerHTML = digits(PHRASES[i][1]); }
    cap.style.opacity = PHRASES[i][1] ? 1 : 0;
  }]];
};
