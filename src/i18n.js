// Hamesh — every user-facing string, in Darija (Arabic script) and English.
// Source: DESIGN.md §6 (microcopy). Keys marked "added" are UI strings DESIGN.md implies
// (aria labels, print header, extra import errors) but does not spell out.
//
// t(key, vars)      → plain text with {placeholder} interpolation (vars inserted as text).
// tHtml(key, vars)  → HTML: the template is escaped, vars are inserted as-is (caller passes
//                     pre-escaped HTML such as <bdi class="num">…</bdi>). In Arabic, Latin
//                     acronyms (CPA, ROAS, COD, JSON…) are wrapped in <bdi lang="en">.

export const STRINGS = {
  ar: {
    "app.name": "هامش",
    "app.promise": "شوف المارج ديالك طبقة بطبقة، وواش الكاش فلو كيكبر مع المبيعات.",
    "header.lang": "اللغة",
    "header.currency": "العملة",
    "nav.label": "الأقسام",
    "nav.overview": "الملخص",
    "nav.diagnosis": "التشخيص",
    "nav.waterfall": "المارج",
    "nav.quarters": "الأرباع",
    "nav.cash": "الكاش فلو",
    "nav.numbers": "الأرقام ديالي",
    skip: "دوز للأرقام ديالي",

    "group.pl": "البيلون (الأرباح والمصاريف)",
    "group.cash": "الكاش (الفلوس اللي تحركات بصح)",
    "group.cod": "الكوموندات COD (اختياري)",
    "group.count": "{n} خانات",
    "field.revenue": "شيفر دافير",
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
    "wf.hundredMAD": "100 درهم", "wf.dirham": "درهم", // DESIGN.md note under wf.reading (ar + MAD only)
    "wf.rowLabel": "{layer}: {amount}، {pct} من الشيفر دافير", // added
    "wf.tableCaption": "المارج طبقة بطبقة ديال {quarter}", // added
    "wf.amount": "المبلغ", // added
    "wf.share": "% من الشيفر دافير", // added

    "overview.title": "الملخص",
    "overview.last3": "آخر 3 شهور",
    "overview.last6": "آخر 6 شهور",
    "overview.last12": "آخر 12 شهر",
    "overview.revenue": "شيفر دافير",
    "overview.netMargin": "الربح الصافي",
    "overview.cash": "الكاش فلو",
    "overview.coverage": "{n}/{total} شهور فيهم أرقام",
    "overview.partial": "غير {n} من {total} شهور فيهم أرقام",
    "overview.noData": "مازال ما كاينش أرقام كافيين",

    "diag.title": "شنو تبدل: {curr} مقارنة مع {prev}",
    "diag.needTwo": "زيد على الأقل جوج أرباع (6 شهور) باش نقارنو.",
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
    "wf.subtitle": "منين كيمشي كل درهم من الشيفر دافير.",
    "wf.period": "الربع",
    "q.title": "مقارنة الأرباع",
    "q.subtitle": "كل 3 شهور، گلس وشوف شمن طبقة اللي تنقصات.",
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

    "cash.title": "الكاش فلو مقابل البيلون",
    "cash.profit": "الربح فالورق",
    "cash.net": "الكاش اللي تحرك",
    "cash.revGrowth": "نمو الشيفر دافير",
    "cash.cashGrowth": "تبدل الكاش فلو",
    "cash.fromTo": "من {from} لـ {to}",
    "cash.collection": "نسبة التحصيل",
    "cash.low": "ناقصة",
    "cash.explain": "البيلون كيقول ليك شحال ربحتي فالحساب. الكاش فلو كيقول ليك شحال دخل لجيبك بصح. يقدرو يختالفو: الفلوس تقدر تكون باقا عند شركة الليفريزون، ولا محبوسة فالستوك اللي شريتي. بيزنس مزيان خاص الربح والكاش يكبرو بجوج.",

    "numbers.title": "الأرقام ديالي",
    "numbers.subtitle": "دخل الأرقام ديال كل شهر بـ {currency}. كيتسجلو بوحدهم.",
    "numbers.addMonth": "+ زيد شهر",
    "numbers.deleteMonth": "مسح {month}",
    "numbers.renameMonth": "بدل الشهر",
    "numbers.swipe": "سحب للجنب باش تشوف كاع الشهور",
    "numbers.saved": "تسجل فهاد الجهاز · {time}",
    "numbers.saveFailed": "ما قدرناش نسجلو فهاد البراوزر. صدر JSON باش ما تضيعش الأرقام.", // added
    "numbers.invalid": "{field}، {month}: دخل رقم 0 ولا كثر.",
    "numbers.duplicate": "هاد الشهر ديجا كاين.",
    "numbers.field": "الخانة", // added (corner header, visually hidden)
    "numbers.cellLabel": "{field}، {month}", // added

    "cur.MAD": "الدرهم (DH)", // added
    "cur.USD": "الدولار ($)", // added
    "cur.EUR": "الأورو (€)", // added

    "btn.example": "جرب بأرقام مثال",
    "btn.start": "بدا بالأرقام ديالي",
    "btn.import": "استورد",
    "btn.export": "صدر",
    "btn.exportJson": "JSON (نسخة احتياطية)",
    "btn.exportCsv": "CSV (إكسيل، Google Sheets)",
    "btn.clear": "مسح كلشي",
    "btn.cancel": "لا، رجع",
    "btn.undo": "رجعها",
    "btn.delete": "مسح",
    "btn.replace": "بدل الأرقام",
    "btn.close": "سد", // added

    "empty.title": "عرف واش البيزنس ديالك رابح بصح",
    "empty.intro": "شهر واحد كيكذب بسبب الستوك. شوف 3، 6 و12 شهر.",
    "empty.step1.t": "دخل الأرقام ديال كل شهر",
    "empty.step1.d": "الشيفر دافير والمصاريف من البيلون، والفلوس اللي دخلات وخرجات.",
    "empty.step2.t": "شوف المارج طبقة بطبقة",
    "empty.step2.d": "منين كيمشي كل درهم: البرودوي، الأدز، الليفريزون…",
    "empty.step3.t": "قارن كل 3 شهور",
    "empty.step3.d": "شوف شمن طبقة تنقصات وفين خاصك تقلب.",

    "confirm.clear.t": "تمسح كاع الأرقام؟",
    "confirm.clear.b": "غادي يتمسحو كاع الشهور من هاد الجهاز. ما يمكنش ترجعهم إلا إلا صدرتي نسخة.",
    "confirm.clear.export": "صدر JSON قبل",
    "confirm.clear.ok": "مسح كلشي",
    "confirm.delete.t": "تمسح {month}؟",
    "confirm.delete.b": "غادي تمسح كاع الأرقام ديال هاد الشهر.",
    "confirm.import.t": "تبدل الأرقام اللي عندك؟",
    "confirm.import.b": "الملف غادي ياخد بلاصة الأرقام اللي كاينين دابا.",
    "confirm.example.b": "أرقام المثال غادي ياخدو بلاصة الأرقام اللي كاينين دابا.", // added

    "toast.cleared": "تمسحو كاع الأرقام.",
    "toast.deleted": "تمسح {month}.",
    "toast.example": "تزادو 12 شهر ديال المثال.",
    "toast.imported": "دخلو {n} شهور من الفيشي (تبدلو الأرقام القدام).",
    "toast.importedOne": "دخل شهر واحد من الفيشي (تبدلو الأرقام القدام).",
    "toast.exported": "تصدر الملف.",
    "toast.importError": "ما قدرناش نقراو الملف: {reason}",
    "err.format": "ماشي JSON ولا CSV ديال هامش.",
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
    version: "v1",

    "print.generated": "تقرير تصاوب نهار {date}", // added
    "print.currency": "العملة: {currency}", // added

    "quarter.label": "الربع {q} - {year}",
    months: ["يناير", "فبراير", "مارس", "أبريل", "ماي", "يونيو", "يوليوز", "غشت", "شتنبر", "أكتوبر", "نونبر", "دجنبر"],
  },

  en: {
    "app.name": "Hamesh",
    "app.promise": "See your margin layer by layer, and whether your cash grows with your sales.",
    "header.lang": "Language",
    "header.currency": "Currency",
    "nav.label": "Sections",
    "nav.overview": "Overview",
    "nav.diagnosis": "Diagnosis",
    "nav.waterfall": "Waterfall",
    "nav.quarters": "Quarters",
    "nav.cash": "Cash flow",
    "nav.numbers": "My numbers",
    skip: "Skip to my numbers",

    "group.pl": "P&L (profit & costs)",
    "group.cash": "Cash (money that really moved)",
    "group.cod": "COD funnel (optional)",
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

    "overview.title": "Overview",
    "overview.last3": "Last 3 months",
    "overview.last6": "Last 6 months",
    "overview.last12": "Last 12 months",
    "overview.revenue": "Revenue",
    "overview.netMargin": "Net margin",
    "overview.cash": "Cash flow",
    "overview.coverage": "{n}/{total} months with data",
    "overview.partial": "Only {n} of {total} months with data",
    "overview.noData": "Not enough data yet",

    "diag.title": "What changed: {curr} vs {prev}",
    "diag.needTwo": "Add at least 2 quarters (6 months) to compare.",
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
    "q.title": "Quarter comparison",
    "q.subtitle": "Every 3 months, sit down and check which layer shrank.",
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

    "cash.title": "Cash flow vs P&L",
    "cash.profit": "Profit on paper",
    "cash.net": "Cash that moved",
    "cash.revGrowth": "Revenue growth",
    "cash.cashGrowth": "Cash flow change",
    "cash.fromTo": "from {from} to {to}",
    "cash.collection": "Collection rate",
    "cash.low": "low",
    "cash.explain": "The P&L tells you what you earned on paper. Cash flow tells you what actually reached your pocket. They can differ: money can still be at the delivery company, or locked in stock you bought. A healthy business grows both together.",

    "numbers.title": "My numbers",
    "numbers.subtitle": "Enter each month's numbers in {currency}. They save automatically.",
    "numbers.addMonth": "+ Add month",
    "numbers.deleteMonth": "Delete {month}",
    "numbers.renameMonth": "Change month",
    "numbers.swipe": "Swipe sideways to see all months",
    "numbers.saved": "Saved on this device at {time}",
    "numbers.saveFailed": "Couldn't save in this browser. Export JSON so you don't lose your numbers.",
    "numbers.invalid": "{field}, {month}: enter a number 0 or more.",
    "numbers.duplicate": "This month already exists.",
    "numbers.field": "Field",
    "numbers.cellLabel": "{field}, {month}",

    "cur.MAD": "dirhams (DH)",
    "cur.USD": "dollars ($)",
    "cur.EUR": "euros (€)",

    "btn.example": "Load example data",
    "btn.start": "Start with my numbers",
    "btn.import": "Import",
    "btn.export": "Export",
    "btn.exportJson": "JSON (backup)",
    "btn.exportCsv": "CSV (Excel, Google Sheets)",
    "btn.clear": "Clear all",
    "btn.cancel": "Cancel",
    "btn.undo": "Undo",
    "btn.delete": "Delete",
    "btn.replace": "Replace numbers",
    "btn.close": "Close",

    "empty.title": "Find out if your shop really makes money",
    "empty.intro": "One month lies because of stock. Look at 3, 6 and 12 months.",
    "empty.step1.t": "Enter each month's numbers",
    "empty.step1.d": "Revenue and costs from your P&L, plus the money that came in and went out.",
    "empty.step2.t": "See your margin layer by layer",
    "empty.step2.d": "Where each unit goes: product, ads, shipping…",
    "empty.step3.t": "Compare every 3 months",
    "empty.step3.d": "See which layer shrank and where to look.",

    "confirm.clear.t": "Clear all your numbers?",
    "confirm.clear.b": "All months will be deleted from this device. You can't get them back unless you exported a copy.",
    "confirm.clear.export": "Export JSON first",
    "confirm.clear.ok": "Clear all",
    "confirm.delete.t": "Delete {month}?",
    "confirm.delete.b": "All numbers for this month will be deleted.",
    "confirm.import.t": "Replace your current numbers?",
    "confirm.import.b": "The file will replace the numbers you have now.",
    "confirm.example.b": "The example will replace the numbers you have now.",

    "toast.cleared": "All numbers cleared.",
    "toast.deleted": "{month} deleted.",
    "toast.example": "12 example months loaded.",
    "toast.imported": "{n} months imported (replaced your previous numbers).",
    "toast.importedOne": "1 month imported (replaced your previous numbers).",
    "toast.exported": "File exported.",
    "toast.importError": "Couldn't read the file: {reason}",
    "err.format": "Not a Hamesh JSON or CSV file.",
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
    version: "v1",

    "print.generated": "Report generated {date}",
    "print.currency": "Currency: {currency}",

    "quarter.label": "Q{q} {year}",
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  },
};

let current = "ar";

/** Set the active language ("ar" | "en"). */
export function setLang(lang) {
  current = STRINGS[lang] ? lang : "ar";
}

/** Active language. */
export function getLang() {
  return current;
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
  if (lang === "ar") s = isolateLatin(s);
  return s.replace(/\u0001(\d+)\u0002/g, (m, i) => {
    const k = keys[Number(i)];
    return k in vars ? String(vars[k]) : `{${k}}`;
  });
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
