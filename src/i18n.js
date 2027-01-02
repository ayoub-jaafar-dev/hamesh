// Hamesh — every user-facing string: Darija (Arabic script) and English here, French and
// Standard Arabic in src/lang/.
// Source: DESIGN.md §6 (microcopy). Keys marked "added" are UI strings DESIGN.md implies
// (aria labels, print header, extra import errors) but does not spell out.
//
// t(key, vars)      → plain text with {placeholder} interpolation (vars inserted as text).
// tHtml(key, vars)  → HTML: the template is escaped, vars are inserted as-is (caller passes
//                     pre-escaped HTML such as <bdi class="num">…</bdi>). In Arabic, Latin
//                     acronyms (CPA, ROAS, COD, JSON…) are wrapped in <bdi lang="en">.

import { setNumberStyle } from "./format.js";
import arb from "./lang/arb.js";
import fr from "./lang/fr.js";

/** The languages, in the order of the menu. tag: the page's lang attribute. */
export const LANGUAGES = Object.freeze({
  ar: { name: "الدارجة", tag: "ar-MA", dir: "rtl" },
  arb: { name: "العربية", tag: "ar", dir: "rtl" },
  fr: { name: "Français", tag: "fr", dir: "ltr" },
  en: { name: "English", tag: "en", dir: "ltr" },
});

export const STRINGS = {
  arb,
  fr,
  ar: {
    "nav.result": "النتيجة",
    "nav.details": "التفاصيل",
    "header.dark": "الوضع الليلي",
    "demo.text": "هادي أرقام ديال متجر مثال، ماشي ديالك. جرب فيها على راحتك، ما كيتسجل والو.",
    "demo.leave": "بدا بالأرقام ديالي",
    "demo.back": "رجع للأرقام ديالي", // the user already has numbers
    "empty.noNumbers": "ما عندكش الأرقام دابا؟",
    "empty.haveFile": "عندك نسخة محفوظة؟",
    "files.title": "النسخ والملفات",
    "files.json": "ملف فيه كاع الأرقام ديالك. خليه عندك باش ما يضيع والو.",
    "files.excel": "ملف Excel، كيتحل حتى فـ Google Sheets.",
    "file.month": "الشهر", // title of the first column in the Excel file
    "files.import": "رجع نسخة محفوظة، ولا دخل ملف Excel ولا CSV.",
    "quick.month": "شمن شهر؟",
    "quick.revenue": "بشحال بعتي؟",
    "quick.revenue.h": "غير الكوموندات اللي توصلات وتخلصات.",
    "quick.productCost": "بشحال قامت عليك السلعة اللي تباعت؟",
    "quick.productCost.h": "ثمن الشرا، الجلب والديوانة.",
    "quick.ads": "شحال خلصتي فالأدز؟",
    "quick.ads.h": "فيسبوك، إنستا، تيك توك، أنفلوانسرز.",
    "quick.shipping": "شحال خلصتي فالليفريزون والروتور؟",
    "quick.shipping.h": "حتى الكوموندات اللي رجعو.",
    "quick.expenses": "وشحال فالمصاريف الأخرى؟",
    "quick.expenses.h": "الخلصة، الكرا، الأبونمونات، الضرائب.",
    "quick.submit": "شوف التقرير الكامل",
    "quick.needRevenue": "كتب بشحال بعتي باش نحسبو ليك الباقي.",
    "input.invalid": "كتب رقم 0 ولا كثر، بحال 1200 ولا 12.5.",
    "input.digits": "كتب غير الأرقام، بحال 1200 ولا 12.5.",
    "input.tooBig": "هاد الرقم كبير بزاف. الأكثر هو {max}.",
    "input.whole": "كتب عدد كامل بلا فاصلة، بحال 120.",
    "ask.question": "فهمناها {read}. واش قصدتي {other}؟",
    "ask.yes": "إيه، {other}",
    "quick.example": "مثال",
    "quick.yours": "الأرقام ديالك",
    "quick.addCosts": "زيد المصاريف باش يبان شحال كيبقى ليك بصح.",
    "verdict.keep": "من كل {hundred} كتبيع، كيبقى ليك",
    "verdict.lose": "من كل {hundred} كتبيع، كتخسر",
    "verdict.noRevenue": "المبيعات ديال هاد الشهور 0، داكشي علاش ما نقدروش نحسبو شحال كيبقى ليك.",
    "verdict.period": "المدة",
    "verdict.months": "{n} شهور",
    "verdict.months12": "12 شهر",
    "cut.yours": "ديالك",
    "cut.biggest": "أكبر مصروف",
    "cut.loss": "خسارة",
    "cut.aria": "فين كتمشي كل {hundred}",
    "fact.revenue": "المبيعات",
    "fact.profit": "الربح الصافي",
    "fact.loss": "الخسارة",
    "fact.cash": "الكاش (دخل ناقص خرج)",
    "fact.addCash": "زيد أرقام الكاش",
    "diag.heading": "شنو خاصك تشوف",
    "diag.addPrev": "زيد الشهر اللي قبل",
    "short.costUp": "{line}: المصروف طلع",
    "short.marginDown": "الربح الصافي نزل",
    "short.cashNegative": "خرجو فلوس كثر من اللي دخلو",
    "short.cashLagging": "الفلوس ما تابعاش المبيعات",
    "short.lowCollection": "باقي فلوس ما وصلاتكش",
    "short.deliveryDown": "الكوموندات اللي توصلات نقصو",
    "short.noRevenue": "ما كايناش مبيعات فهاد الربع",
    "numbers.mode": "طريقة العرض",
    "numbers.modeForm": "شهر بشهر",
    "numbers.modeTable": "جدول كامل",
    "numbers.addNext": "زيد {month}",
    "numbers.pick": "الشهور",
    "numbers.deleteThis": "مسح هاد الشهر",
    "numbers.empty": "خاوي",
    "numbers.liveEmpty": "كتب المبيعات والنتيجة ديال هاد الشهر غادي تبان هنا.",
    "theme.extension": "شي إكستونسيون ديال الدارك مود فالبراوزر ديالك كتبدل الألوان ديال السيت، داكشي علاش الوايت ما كيبانش مقاد. طفيها على هاد السيت وعاود جرب.",
    "diag.progress": "عندك {n} من 6 شهور",
    "diag.tip": "من دابا، شوف أكبر مصروف عندك، {line}:",
    "month.addPrev": "كمل: زيد {month}",
    "month.result": "شوف النتيجة",
    "app.name": "هامش",
    "app.promise": "شحال كيبقى ليك بصح من كل {hundred} كتبيع.",
    "header.currency": "العملة",
    "header.language": "اللغة",
    "nav.label": "الأقسام",
    "nav.numbers": "الأرقام ديالي",
    skip: "دوز للمحتوى",

    "group.pl": "المبيعات والمصاريف",
    "group.cash": "الكاش: الفلوس اللي تحركات بصح",
    "group.cod": "الكوموندات COD (اختياري)",
    "group.count": "{n} خانات",
    "field.revenue": "المبيعات (الشيفر دافير)",
    "help.revenue": "المبيعات ديال الكوموندات اللي توصلات بصح فهاد الشهر. ما تحسبش الكوموندات اللي رجعو ولا اللي باقا فالطريق.",
    "field.productCost": "ثمن البرودوي",
    "help.productCost": "شحال كلفوك البرودويات اللي تباعو فهاد الشهر (ثمن الشرا + الجلب والديوانة). ماشي كاع السلعة اللي شريتي.",
    "field.ads": "الأدز",
    "help.ads": "كاع اللي خلصتي على الإشهار: فيسبوك/إنستا، تيك توك، غوغل، أنفلوانسرز.",
    "field.shipping": "الليفريزون والروتور",
    "help.shipping": "مصاريف الليفريزون + فري ديال COD + شحال خسرتي فالكوموندات اللي رجعو.",
    "field.tools": "الأدوات والأبونمونات",
    "help.tools": "شوبيفاي/يوكان، الأبليكاسيونات، الدومين، الكونفيرماسيون، أي أبونمون شهري.",
    "field.expenses": "مصاريف أخرى",
    "help.expenses": "الخلصة، الكرا، الفريلانسرز، التصاور، والمصاريف الأخرى ديال البيزنس.",
    "field.tax": "الضرائب",
    "help.tax": "الضرائب اللي خلصتي فهاد الشهر. إلا ما عرفتيش شنو تحط، سول محاسب.",
    "field.cashIn": "الفلوس اللي دخلات",
    "help.cashIn": "الفلوس اللي وصلاتك بصح: تحويلات شركة الليفريزون، الكاش فاليد، الكارط.",
    "field.cashOut": "الفلوس اللي خرجات",
    "help.cashOut": "كاع الفلوس اللي خرجو: شرا السلعة، الأدز، الخلصة، الليفريزون… كلشي.",
    "field.orders": "الكوموندات",
    "help.orders": "كاع الكوموندات اللي جاوك فهاد الشهر، قبل الكونفيرماسيون.",
    "field.confirmed": "الكوموندات المكونفيرميين",
    "help.confirmed": "الكوموندات اللي الكليان كونفيرماهم فالتيليفون.",
    "field.delivered": "الكوموندات اللي توصلات",
    "help.delivered": "الكوموندات اللي الكليان خداهم وخلص.",
    "help.button": "شنو خاصني نحط فـ {field}؟", // added

    "layer.revenue": "شيفر دافير",
    "layer.gross": "المارج الخام (مور البرودوي)",
    "layer.afterAds": "مور الأدز",
    "layer.afterShipping": "مور الليفريزون",
    "layer.afterTools": "مور الأدوات",
    "layer.operating": "ربح النشاط",
    "layer.net": "الربح الصافي",
    "wf.removed": "− {line} {value}",
    "wf.loss": "خسارة",
    "wf.ofRevenue": "من الشيفر دافير",
    "wf.reading": "على كل {hundred} كتبيع، كيبقاو ليك {net}. أكبر حاجة كتاكل المارج هي {line} ({pct}).",
    "wf.readingLoss": "على كل {hundred} كتبيع، كتخسر {net}. أكبر حاجة كتاكل المارج هي {line} ({pct}).",
    "wf.noRevenue": "زيد الشيفر دافير ديال هاد الربع باش يبان ليك المارج طبقة بطبقة.",
    "wf.rowLabel": "{layer}: {amount}، {pct} من الشيفر دافير", // added
    "wf.tableCaption": "المارج طبقة بطبقة ديال {quarter}", // added
    "wf.amount": "المبلغ", // added
    "wf.share": "% من الشيفر دافير", // added

    "overview.partial": "غير {n} من {total} شهور فيهم أرقام",

    "diag.title": "شنو تبدل: {curr} مقارنة مع {prev}",
    "diag.needTwo": "زيد الشهور اللي فاتو باش نقارنو 3 شهور مع 3 شهور، ونقولو ليك شنو تبدل وفين تقلب.",
    "diag.critical": "عاجل",
    "diag.warning": "رد البال",
    "diag.info": "معلومة",
    "diag.investigate": "فين تقلب:",
    "diag.seeWaterfall": "شوف فالمارج طبقة بطبقة",
    "diag.seeTable": "شوف فالجدول",
    "diag.costUp": "{line} طلع من {from} حتى {to} من الشيفر دافير ({delta}).",
    "diag.marginDown": "الربح الصافي نزل من {from} حتى {to} ({delta}).",
    "diag.cashNegative": "الكاش فلو ديال هاد الربع ناقص: {value}. خرجو فلوس كثر من اللي دخلو.",
    "diag.cashLagging": "الشيفر دافير تبدل بـ {revenueGrowth} والكاش فلو تبدل بـ {cashGrowth}. الفلوس ما تابعاش المبيعات.",
    "diag.lowCollection": "غير {value} من الشيفر دافير اللي وصلك كاش.",
    "diag.deliveryDown": "نسبة الكوموندات اللي توصلات نزلات من {from} حتى {to}.",
    "diag.noRevenue": "الشيفر دافير ديال هاد الربع 0، داكشي علاش ما نقدروش نحسبو المارج. المصاريف ديالو: {costs}.",
    "diag.healthy": "ما بان حتى مشكل كبير بين هاد الربع واللي قبلو. كمل تراقب كل 3 شهور.",
    "diag.cashLaggingAmount": "الشيفر دافير تبدل بـ {revenueGrowth}، والكاش فلو مشى من {from} لـ {to}{unit}. الفلوس ما تابعاش المبيعات.",
    "diag.partialSkip": "{quarter} باقي ما كملش ({n} من {total} شهور فيهم أرقام)، داكشي علاش كنقارنو آخر جوج أرباع كاملين.",
    "diag.partialAvg": "{quarter} باقي ما كملش ({n} من {total} شهور فيهم أرقام)، داكشي علاش الشيفر دافير والكاش كيتقارنو بالمعدل ديال الشهر. النتيجة تقدر تبدل حتى يكمل الربع.",
    "unit.perMonth": " فالشهر",

    "hint.productCost": "شوف ثمن الفورنيسور واش طلع، مصاريف الجلب والديوانة، والسلعة اللي تخسرات ولا ضاعت.",
    "hint.ads": "شوف الـ CPA (شحال كتخلص على كل كوموند)، واش الكريياتيف عياو، والـ ROAS ديال كل كومبانيا.",
    "hint.shipping": "شوف نسبة الروتور، الثمن ديال كل كوليا، وواش شركة الليفريزون بدلات التعريفة.",
    "hint.tools": "راجع الأبونمونات: شي أبليكاسيون ما بقيتيش خدام بيها؟ شي حاجة كتخلصها جوج مرات؟",
    "hint.expenses": "شوف الخلصة، الكرا والفريلانسرز: واش المصاريف كبرو قبل ما تكبر المبيعات؟",
    "hint.tax": "هضر مع محاسب باش تفهم علاش تبدلات الضرائب وتكون مقاد مع القانون.",
    "hint.marginDown": "شوف المارج طبقة بطبقة ومقارنة الأرباع: شمن مصروف كبر كثر، وبدا منو.",
    "hint.cashNegative": "شوف شرا السلعة (شريتي ستوك كبير؟) والفلوس اللي باقا عند شركة الليفريزون ما خلصاتكش.",
    "hint.cashLagging": "الفلوس تقدر تكون محبوسة فالستوك ولا عند شركة الليفريزون. قارن الكاش اللي دخل مع الكوموندات اللي توصلات.",
    "hint.lowCollection": "طلب من شركة الليفريزون الكشف ديال الحساب وقارنو مع الكوموندات اللي توصلات.",
    "hint.deliveryDown": "شوف الكونفيرماسيون (واش الكليان جديين؟)، المدن اللي فيها بزاف ديال الروتور، والوقت ديال الليفريزون.",
    "hint.noRevenue": "تأكد واش دخلتي الشيفر دافير ديال كل شهر (المبيعات ديال الكوموندات اللي توصلات). إلا كان بصح 0، شوف علاش المصاريف خدامة بلا مبيعات.",

    "wf.title": "المارج طبقة بطبقة",
    "wf.subtitle": "فين كيمشي كل {unit} من الشيفر دافير.",
    "wf.period": "الربع",
    "q.title": "شنو تبدل كل 3 شهور",
    "q.subtitle": "شحال كيبقى ليك من المبيعات مور كل مصروف، وشحال كياكل كل مصروف.",
    "q.margins": "المارجات (% من الشيفر دافير)",
    "q.costs": "المصاريف (% من الشيفر دافير)",
    "q.pts": "نقطة",
    "q.legend": "الأخضر = مزيان ليك، الحمر = خايب. فالمصاريف، إلا طلعو راه خايب.",
    "q.aria.better": "{dir} {delta} نقطة، أحسن",
    "q.aria.worse": "{dir} {delta} نقطة، كفس",
    "q.aria.growthBetter": "{dir} {delta}، أحسن", // added
    "q.aria.growthWorse": "{dir} {delta}، كفس", // added
    "q.aria.flat": "ما تبدل والو", // added
    "q.up": "طلع",
    "q.down": "نزل",
    "q.metric": "الطبقة", // added (corner header)
    "q.partial": "ناقص: {n} من {total} شهور",
    "q.swipe": "سحب للجنب باش تشوف الأرباع الأخرى",
    "q.noRevenueTag": "الشيفر دافير ما مدخلش",
    "q.avgNote": "الربع الناقص كيتقارن بالمعدل ديال الشهر، ماشي بالمجموع.",

    "cash.title": "الربح والكاش ماشي بحال بحال",
    "cash.profit": "الربح فالورق",
    "cash.net": "الكاش اللي تحرك",
    "cash.revGrowth": "نمو الشيفر دافير",
    "cash.cashGrowth": "تبدل الكاش فلو",
    "cash.fromTo": "من {from} لـ {to}",
    "cash.collection": "نسبة التحصيل",
    "cash.low": "ناقصة",
    "cash.explain": "البيلون كيقول ليك شحال ربحتي فالحساب. الكاش فلو كيقول ليك شحال دخل لجيبك بصح. يقدرو يختالفو: الفلوس تقدر تكون باقا عند شركة الليفريزون، ولا محبوسة فالستوك اللي شريتي. بيزنس مزيان خاص الربح والكاش يكبرو بجوج.",

    "numbers.title": "الأرقام ديالي",
    "numbers.subtitle": "عمر شهر بشهر بـ {currency}. كلشي كيتسجل بوحدو فهاد الجهاز.",
    "numbers.addMonth": "+ زيد شهر",
    "numbers.deleteMonth": "مسح {month}",
    "numbers.renameMonth": "بدل الشهر",
    "numbers.swipe": "سحب للجنب باش تشوف كاع الشهور",
    "numbers.saved": "تسجل فهاد الجهاز · {time}",
    "numbers.saveFailed": "ما قدرناش نسجلو فهاد البراوزر. صدر JSON باش ما تضيعش الأرقام.", // added
    "numbers.invalid": "{field}، {month}: {problem}",
    "numbers.duplicate": "هاد الشهر ديجا كاين.",
    "numbers.field": "الخانة", // added (corner header, visually hidden)
    "numbers.cellLabel": "{field}، {month}", // added

    "cur.MAD": "الدرهم (DH)", // added
    "cur.USD": "الدولار ($)", // added
    "cur.EUR": "الأورو (€)", // added
    "cur.SAR": "الريال السعودي (SAR)",
    "cur.AED": "الدرهم الإماراتي (AED)",
    "cur.QAR": "الريال القطري (QAR)",
    "cur.KWD": "الدينار الكويتي (KWD)",
    "cur.BHD": "الدينار البحريني (BHD)",
    "cur.OMR": "الريال العُماني (OMR)",
    "menu.MAD": "درهم مغربي",
    "menu.USD": "دولار أمريكي",
    "menu.EUR": "أورو",
    "menu.SAR": "ريال سعودي",
    "menu.AED": "درهم إماراتي",
    "menu.QAR": "ريال قطري",
    "menu.KWD": "دينار كويتي",
    "menu.BHD": "دينار بحريني",
    "menu.OMR": "ريال عُماني",
    "toast.currency": "تبدلات غير العملة. الأرقام ديالك بقاو كيفما هوما، بلا تحويل.",

    "btn.example": "شوف مثال كامل",
    "btn.import": "حل ملف",
    "btn.exportJson": "حفظ نسخة",
    "btn.exportExcel": "حل فـ Excel",
    "btn.clear": "بدا من الصفر",
    "btn.cancel": "لا، رجع",
    "btn.undo": "رجعها",
    "btn.delete": "مسح",
    "btn.replace": "بدل الأرقام",
    "btn.close": "سد", // added

    "empty.title": "واش البيزنس ديالك رابح بصح؟",
    "empty.intro": "جاوب على 5 ديال الأسئلة على شهر واحد، وشوف شحال كيبقى ليك من كل {hundred} كتبيع.",

    "confirm.clear.t": "تمسح كاع الأرقام؟",
    "confirm.clear.b": "غادي يتمسحو كاع الشهور من هاد الجهاز. ما يمكنش ترجعهم إلا إلا صدرتي نسخة.",
    "confirm.clear.export": "صدر JSON قبل",
    "confirm.clear.ok": "مسح كلشي",
    "confirm.delete.t": "تمسح {month}؟",
    "confirm.delete.b": "غادي تمسح كاع الأرقام ديال هاد الشهر.",
    "confirm.import.t": "تبدل الأرقام اللي عندك؟",
    "confirm.import.b": "الملف غادي ياخد بلاصة الأرقام اللي كاينين دابا.",

    "toast.cleared": "تمسحو كاع الأرقام.",
    "toast.deleted": "تمسح {month}.",
    "toast.imported": "دخلو {n} شهور من الفيشي (تبدلو الأرقام القدام).",
    "toast.importedOne": "دخل شهر واحد من الفيشي (تبدلو الأرقام القدام).",
    "toast.exported": "تصدر الملف.",
    "toast.importError": "ما قدرناش نقراو الملف: {reason}",
    "err.format": "ماشي ملف JSON ولا Excel ولا CSV ديال هامش.",
    "err.version": "نسخة ديال الملف ما معروفاش.",
    "err.noMonths": "ما لقينا حتى شهر فالملف.",
    "err.month": "«{value}» ماشي شهر صحيح (كتب YYYY-MM).", // added (ImportError badMonth)
    "err.cell": "السطر {line}، {column}: «{value}» ماشي رقم 0 ولا كثر.", // added (ImportError badCell)
    "err.tooLarge": "الملف كبير بزاف (على الأكثر {max} شهر).",
    "err.cellJson": "{month}، {column}: «{value}» ماشي رقم 0 ولا كثر.",

    privacy: "الأرقام ديالك ما كيخرجوش من هاد الجهاز. كيتسجلو غير فالبراوزر ديالك.",
    disclaimer: "هامش أداة باش تفهم الأرقام ديالك، ماشي استشارة محاسبة ولا ضرائب. للقرارات المهمة، سول محاسب.",
    opensource: "مجاني ومفتوح المصدر.",
    "opensource.link": "الكود فـ GitHub",

    "print.generated": "تقرير تصاوب نهار {date}", // added
    "print.currency": "العملة: {currency}", // added

    "quarter.label": "الربع {q} - {year}",
    months: ["يناير", "فبراير", "مارس", "أبريل", "ماي", "يونيو", "يوليوز", "غشت", "شتنبر", "أكتوبر", "نونبر", "دجنبر"],
  },

  en: {
    "nav.result": "Result",
    "nav.details": "Details",
    "header.dark": "Dark mode",
    "demo.text": "These numbers belong to an example shop, not yours. Play with them, nothing is saved.",
    "demo.leave": "Start with my numbers",
    "demo.back": "Back to my numbers",
    "empty.noNumbers": "Don't have your numbers right now?",
    "empty.haveFile": "Have a saved copy?",
    "files.title": "Copies and files",
    "files.json": "One file with all your numbers. Keep it somewhere safe.",
    "files.excel": "An Excel file, which also opens in Google Sheets.",
    "file.month": "Month", // title of the first column in the Excel file
    "files.import": "Bring back a saved copy, or load an Excel or CSV file.",
    "quick.month": "Which month?",
    "quick.revenue": "How much did you sell?",
    "quick.revenue.h": "Only orders that were delivered and paid.",
    "quick.productCost": "What did the products you sold cost you?",
    "quick.productCost.h": "Purchase price, import and customs.",
    "quick.ads": "How much did you spend on ads?",
    "quick.ads.h": "Meta, TikTok, Google, influencers.",
    "quick.shipping": "How much went to shipping and returns?",
    "quick.shipping.h": "Include orders that came back.",
    "quick.expenses": "And everything else?",
    "quick.expenses.h": "Salaries, rent, subscriptions, taxes.",
    "quick.submit": "See the full report",
    "quick.needRevenue": "Enter how much you sold so we can work out the rest.",
    "input.invalid": "Enter a number 0 or more, like 1200 or 12.5.",
    "input.digits": "Numbers only, like 1200 or 12.5.",
    "input.tooBig": "This number is too big. The most is {max}.",
    "input.whole": "Enter a whole number, like 120.",
    "ask.question": "Read as {read}. Did you mean {other}?",
    "ask.yes": "Yes, {other}",
    "quick.example": "Example",
    "quick.yours": "Your numbers",
    "quick.addCosts": "Add your costs to see what you really keep.",
    "verdict.keep": "Out of every {hundred} you sell, you keep",
    "verdict.lose": "Out of every {hundred} you sell, you lose",
    "verdict.noRevenue": "Revenue for these months is 0, so there is nothing to split yet.",
    "verdict.period": "Period",
    "verdict.months": "{n} months",
    "verdict.months12": "12 months",
    "cut.yours": "Yours",
    "cut.biggest": "Biggest cost",
    "cut.loss": "Loss",
    "cut.aria": "Where every {hundred} goes",
    "fact.revenue": "Sales",
    "fact.profit": "Net profit",
    "fact.loss": "Net loss",
    "fact.cash": "Cash in minus cash out",
    "fact.addCash": "Add cash numbers",
    "diag.heading": "What to look at",
    "diag.addPrev": "Add the month before",
    "short.costUp": "{line} went up",
    "short.marginDown": "You keep less than before",
    "short.cashNegative": "More money went out than came in",
    "short.cashLagging": "Cash isn't keeping up with sales",
    "short.lowCollection": "Some of your money hasn't reached you",
    "short.deliveryDown": "Fewer orders are being delivered",
    "short.noRevenue": "No sales this quarter",
    "numbers.mode": "View",
    "numbers.modeForm": "Month by month",
    "numbers.modeTable": "Full table",
    "numbers.addNext": "Add {month}",
    "numbers.pick": "Months",
    "numbers.deleteThis": "Delete this month",
    "numbers.empty": "empty",
    "numbers.liveEmpty": "Enter your revenue and this month's result will show here.",
    "theme.extension": "A dark mode extension in your browser is changing this site's colours, so light mode can't show properly. Turn it off for this site and try again.",
    "diag.progress": "You have {n} of 6 months",
    "diag.tip": "Until then, start with your biggest cost, {line}:",
    "month.addPrev": "Next: add {month}",
    "month.result": "See the result",
    "app.name": "Hamesh",
    "app.promise": "What you really keep out of every 100 you sell.",
    "header.currency": "Currency",
    "header.language": "Language",
    "nav.label": "Sections",
    "nav.numbers": "My numbers",
    skip: "Skip to content",

    "group.pl": "Sales and costs",
    "group.cash": "Cash: money that really moved",
    "group.cod": "COD orders (optional)",
    "group.count": "{n} fields",
    "field.revenue": "Revenue",
    "help.revenue": "Sales from orders actually delivered this month. Don't count returned or still-in-transit orders.",
    "field.productCost": "Product cost",
    "help.productCost": "What the products you sold this month cost you (purchase + import and customs). Not all the stock you bought.",
    "field.ads": "Ad spend",
    "help.ads": "Everything spent on ads: Meta, TikTok, Google, influencers.",
    "field.shipping": "Shipping & returns",
    "help.shipping": "Delivery fees + COD fees + what returned orders cost you.",
    "field.tools": "Tools & subscriptions",
    "help.tools": "Shopify/YouCan, apps, domain, confirmation service, any monthly subscription.",
    "field.expenses": "Other expenses",
    "help.expenses": "Salaries, rent, freelancers, photos, other business costs.",
    "field.tax": "Taxes",
    "help.tax": "Taxes you paid this month. If unsure what to enter, ask an accountant.",
    "field.cashIn": "Cash in",
    "help.cashIn": "Money that really reached you: delivery-company payouts, cash in hand, card payments.",
    "field.cashOut": "Cash out",
    "help.cashOut": "All money that left: stock purchases, ads, salaries, shipping… everything.",
    "field.orders": "Orders placed",
    "help.orders": "All orders received this month, before confirmation.",
    "field.confirmed": "Orders confirmed",
    "help.confirmed": "Orders the customer confirmed by phone.",
    "field.delivered": "Orders delivered",
    "help.delivered": "Orders the customer received and paid for.",
    "help.button": "What to enter in {field}",

    "layer.revenue": "Revenue",
    "layer.gross": "Gross margin (after product cost)",
    "layer.afterAds": "After ads",
    "layer.afterShipping": "After shipping",
    "layer.afterTools": "After tools",
    "layer.operating": "Operating profit",
    "layer.net": "Net profit",
    "wf.removed": "− {line} {value}",
    "wf.loss": "loss",
    "wf.ofRevenue": "of revenue",
    "wf.reading": "Out of every {hundred} you sell, {net} stay with you. The biggest cut is {line} ({pct}).",
    "wf.readingLoss": "Out of every {hundred} you sell, you lose {net}. The biggest cut is {line} ({pct}).",
    "wf.noRevenue": "Add revenue for this quarter to see the waterfall.",
    "wf.rowLabel": "{layer}: {amount}, {pct} of revenue",
    "wf.tableCaption": "Waterfall figures for {quarter}",
    "wf.amount": "Amount",
    "wf.share": "% of revenue",

    "overview.partial": "Only {n} of {total} months with data",

    "diag.title": "What changed: {curr} vs {prev}",
    "diag.needTwo": "Add your past months. We compare 3 months with the 3 before and tell you what changed and where to look.",
    "diag.critical": "Urgent",
    "diag.warning": "Watch",
    "diag.info": "Note",
    "diag.investigate": "Investigate here:",
    "diag.seeWaterfall": "See in waterfall",
    "diag.seeTable": "See in table",
    "diag.costUp": "{line} rose from {from} to {to} of revenue ({delta}).",
    "diag.marginDown": "Net margin fell from {from} to {to} ({delta}).",
    "diag.cashNegative": "Cash flow this quarter is negative: {value}. More money went out than came in.",
    "diag.cashLagging": "Revenue changed by {revenueGrowth} while cash flow changed by {cashGrowth}. Cash isn't keeping up with sales.",
    "diag.lowCollection": "Only {value} of your revenue reached you as cash.",
    "diag.deliveryDown": "Delivery rate dropped from {from} to {to}.",
    "diag.noRevenue": "Revenue this quarter is 0, so margins can't be computed. Costs this quarter: {costs}.",
    "diag.healthy": "No big problem between this quarter and the last. Keep checking every 3 months.",
    "diag.cashLaggingAmount": "Revenue changed by {revenueGrowth} while cash flow went from {from} to {to}{unit}. Cash isn't keeping up with sales.",
    "diag.partialSkip": "{quarter} is not complete yet ({n} of {total} months with data), so this compares the last two complete quarters.",
    "diag.partialAvg": "{quarter} is not complete yet ({n} of {total} months with data), so revenue and cash are compared as monthly averages. Results may change until the quarter is complete.",
    "unit.perMonth": " per month",

    "hint.productCost": "Check supplier prices, import and customs (landing cost), and damaged or lost stock.",
    "hint.ads": "Check CPA (cost per order), tired creatives, and ROAS per campaign.",
    "hint.shipping": "Check the return rate, price per parcel, and whether the delivery company changed rates.",
    "hint.tools": "Review subscriptions: apps you no longer use? Anything paid twice?",
    "hint.expenses": "Check salaries, rent and freelancers: did costs grow before sales did?",
    "hint.tax": "Talk to an accountant to understand why taxes changed and stay compliant.",
    "hint.marginDown": "Look at the waterfall and the quarter table: find the cost that grew most and start there.",
    "hint.cashNegative": "Check stock purchases (did you buy a lot of stock?) and money still held by the delivery company.",
    "hint.cashLagging": "Cash may be stuck in stock or at the delivery company. Compare cash in with delivered orders.",
    "hint.lowCollection": "Ask the delivery company for your statement and match it to delivered orders.",
    "hint.deliveryDown": "Check confirmation quality, cities with many returns, and delivery times.",
    "hint.noRevenue": "Check that each month's revenue (delivered orders) is entered. If it really is 0, find out why costs are running without sales.",

    "wf.title": "Margin, layer by layer",
    "wf.subtitle": "Where each unit of revenue goes.",
    "wf.period": "Quarter",
    "q.title": "What changed every 3 months",
    "q.subtitle": "How much of your sales is left after each cost, and how much each cost takes.",
    "q.margins": "Margins (% of revenue)",
    "q.costs": "Costs (% of revenue)",
    "q.pts": "pts",
    "q.legend": "Green = better for you, red = worse. For costs, going up is worse.",
    "q.aria.better": "{dir} {delta} points, better",
    "q.aria.worse": "{dir} {delta} points, worse",
    "q.aria.growthBetter": "{dir} {delta}, better",
    "q.aria.growthWorse": "{dir} {delta}, worse",
    "q.aria.flat": "no change",
    "q.up": "up",
    "q.down": "down",
    "q.metric": "Layer",
    "q.partial": "partial: {n}/{total} months",
    "q.swipe": "Swipe sideways to see the other quarters",
    "q.noRevenueTag": "revenue not entered",
    "q.avgNote": "A partial quarter is compared by its monthly average, not its total.",

    "cash.title": "Profit and cash are not the same",
    "cash.profit": "Profit on paper",
    "cash.net": "Cash that moved",
    "cash.revGrowth": "Revenue growth",
    "cash.cashGrowth": "Cash flow change",
    "cash.fromTo": "from {from} to {to}",
    "cash.collection": "Collection rate",
    "cash.low": "low",
    "cash.explain": "The P&L tells you what you earned on paper. Cash flow tells you what actually reached your pocket. They can differ: money can still be at the delivery company, or locked in stock you bought. A healthy business grows both together.",

    "numbers.title": "My numbers",
    "numbers.subtitle": "Fill in one month at a time, in {currency}. Everything saves by itself on this device.",
    "numbers.addMonth": "+ Add month",
    "numbers.deleteMonth": "Delete {month}",
    "numbers.renameMonth": "Change month",
    "numbers.swipe": "Swipe sideways to see all months",
    "numbers.saved": "Saved on this device at {time}",
    "numbers.saveFailed": "Couldn't save in this browser. Export JSON so you don't lose your numbers.",
    "numbers.invalid": "{field}, {month}: {problem}",
    "numbers.duplicate": "This month already exists.",
    "numbers.field": "Field",
    "numbers.cellLabel": "{field}, {month}",

    "cur.MAD": "dirhams (DH)",
    "cur.USD": "dollars ($)",
    "cur.EUR": "euros (€)",
    "cur.SAR": "Saudi riyals (SAR)",
    "cur.AED": "UAE dirhams (AED)",
    "cur.QAR": "Qatari riyals (QAR)",
    "cur.KWD": "Kuwaiti dinars (KWD)",
    "cur.BHD": "Bahraini dinars (BHD)",
    "cur.OMR": "Omani rials (OMR)",
    "menu.MAD": "Moroccan dirham",
    "menu.USD": "US dollar",
    "menu.EUR": "euro",
    "menu.SAR": "Saudi riyal",
    "menu.AED": "UAE dirham",
    "menu.QAR": "Qatari riyal",
    "menu.KWD": "Kuwaiti dinar",
    "menu.BHD": "Bahraini dinar",
    "menu.OMR": "Omani rial",
    "toast.currency": "Only the currency changed. Your numbers stay the same, with no conversion.",

    "btn.example": "See a full example",
    "btn.import": "Open a file",
    "btn.exportJson": "Save a copy",
    "btn.exportExcel": "Open in Excel",
    "btn.clear": "Start from zero",
    "btn.cancel": "Cancel",
    "btn.undo": "Undo",
    "btn.delete": "Delete",
    "btn.replace": "Replace numbers",
    "btn.close": "Close",

    "empty.title": "Find out if your shop really makes money",
    "empty.intro": "Answer 5 questions about one month and see how much you keep out of every {hundred} you sell.",

    "confirm.clear.t": "Clear all your numbers?",
    "confirm.clear.b": "All months will be deleted from this device. You can't get them back unless you exported a copy.",
    "confirm.clear.export": "Export JSON first",
    "confirm.clear.ok": "Clear all",
    "confirm.delete.t": "Delete {month}?",
    "confirm.delete.b": "All numbers for this month will be deleted.",
    "confirm.import.t": "Replace your current numbers?",
    "confirm.import.b": "The file will replace the numbers you have now.",

    "toast.cleared": "All numbers cleared.",
    "toast.deleted": "{month} deleted.",
    "toast.imported": "{n} months imported (replaced your previous numbers).",
    "toast.importedOne": "1 month imported (replaced your previous numbers).",
    "toast.exported": "File exported.",
    "toast.importError": "Couldn't read the file: {reason}",
    "err.format": "Not a Hamesh JSON, Excel or CSV file.",
    "err.version": "Unknown file version.",
    "err.noMonths": "No months found in the file.",
    "err.month": "“{value}” is not a valid month (use YYYY-MM).",
    "err.cell": "Line {line}, {column}: “{value}” is not a number 0 or more.",
    "err.tooLarge": "The file is too large (at most {max} months).",
    "err.cellJson": "{month}, {column}: “{value}” is not a number 0 or more.",

    privacy: "Your numbers never leave this device. They are stored only in your browser.",
    disclaimer: "Hamesh helps you read your numbers. It is not accounting or tax advice. For important decisions, ask an accountant.",
    opensource: "Free and open source.",
    "opensource.link": "Code on GitHub",

    "print.generated": "Report generated {date}",
    "print.currency": "Currency: {currency}",

    "quarter.label": "Q{q} {year}",
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  },
};

let current = "ar";

/** Set the active language (a key of LANGUAGES), and how numbers are written with it. */
export function setLang(lang) {
  current = Object.hasOwn(LANGUAGES, lang) ? lang : "ar";
  setNumberStyle(current);
}

/** Active language. */
export function getLang() {
  return current;
}

/** True for Darija and Standard Arabic. */
export function isArabic(lang = current) {
  return LANGUAGES[lang]?.dir === "rtl";
}

function lookup(key, lang = current) {
  const v = STRINGS[lang]?.[key] ?? STRINGS.en[key];
  return v === undefined ? key : v;
}

/** Plain-text translation with {placeholder} interpolation. */
export function t(key, vars = {}, lang = current) {
  const s = String(lookup(key, lang));
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

/** Escape text for HTML. */
export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

/** Wrap Latin runs (acronyms, product names) in <bdi lang="en"> inside Arabic text. */
function isolateLatin(html) {
  // Only touch text outside tags and HTML entities (the input is already escaped).
  return html.replace(/(<[^>]*>|&#?\w+;)|([A-Za-z][A-Za-z0-9/.+-]*(?: [A-Z][A-Za-z0-9/.+-]*)*)/g, (m, keep, word) =>
    keep ? keep : `<bdi lang="en">${word}</bdi>`,
  );
}

/** HTML translation: escaped template, vars inserted raw (must already be safe HTML). */
export function tHtml(key, vars = {}, lang = current) {
  const keys = [];
  // Protect placeholders (as numeric tokens) so Latin-isolation never touches them.
  let s = esc(lookup(key, lang)).replace(/\{(\w+)\}/g, (m, k) => `\u0001${keys.push(k) - 1}\u0002`);
  if (isArabic(lang)) s = isolateLatin(s);
  return s.replace(/\u0001(\d+)\u0002/g, (m, i) => {
    const k = keys[Number(i)];
    return k in vars ? String(vars[k]) : `{${k}}`;
  });
}

/** Titles of the Excel file's columns in the active language: the month, then the given fields. */
export function columnTitles(fields) {
  return [t("file.month"), ...fields.map((k) => t(`field.${k}`))];
}

/** Those titles in every language, in lower case → "month" or the field key, to read a file back. */
export function columnLabels(fields) {
  const labels = new Map();
  for (const lang of Object.keys(LANGUAGES)) {
    labels.set(lookup("file.month", lang).toLowerCase(), "month");
    for (const k of fields) labels.set(lookup(`field.${k}`, lang).toLowerCase(), k);
  }
  return labels;
}

/** "2026-05" → "May 2026" / "ماي 2026". */
export function monthLabel(id, lang = current) {
  const [y, m] = String(id).split("-").map(Number);
  const names = lookup("months", lang);
  if (!y || !m || !Array.isArray(names)) return String(id);
  return `${names[m - 1]} ${y}`;
}

/** "2026-Q2" → "Q2 2026" / "الربع 2 - 2026". */
export function quarterLabel(qid, lang = current) {
  const [year, q] = String(qid).split("-Q");
  return t("quarter.label", { q, year }, lang);
}
