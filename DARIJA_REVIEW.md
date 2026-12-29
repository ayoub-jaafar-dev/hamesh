# Darija strings — review sheet

Every user-facing string in `src/i18n.js` (199 keys), in the order they appear in the file.

How to review: read the **Darija** column. If a sentence sounds unnatural, wrong or too formal, write
your correction in the **Notes** column (or open an issue). Do not change anything inside `{curly braces}`:
those are placeholders the app fills in (numbers, month names, field names).

`wf.hundredMAD` and `wf.dirham` exist only in Darija (used to say "100 درهم" in the waterfall reading).

| # | Key | Darija | English | Notes |
|---|---|---|---|---|
| 1 | `app.name` | هامش | Hamesh | |
| 2 | `app.promise` | شوف المارج ديالك طبقة بطبقة، وواش الكاش فلو كيكبر مع المبيعات. | See your margin layer by layer, and whether your cash grows with your sales. | |
| 3 | `header.lang` | اللغة | Language | |
| 4 | `header.currency` | العملة | Currency | |
| 5 | `nav.label` | الأقسام | Sections | |
| 6 | `nav.overview` | الملخص | Overview | |
| 7 | `nav.diagnosis` | التشخيص | Diagnosis | |
| 8 | `nav.waterfall` | المارج | Waterfall | |
| 9 | `nav.quarters` | الأرباع | Quarters | |
| 10 | `nav.cash` | الكاش فلو | Cash flow | |
| 11 | `nav.numbers` | الأرقام ديالي | My numbers | |
| 12 | `skip` | دوز للأرقام ديالي | Skip to my numbers | |
| 13 | `group.pl` | البيلون (الأرباح والمصاريف) | P&L (profit & costs) | |
| 14 | `group.cash` | الكاش (الفلوس اللي تحركات بصح) | Cash (money that really moved) | |
| 15 | `group.cod` | الكوموندات COD (اختياري) | COD funnel (optional) | |
| 16 | `group.count` | {n} خانات | {n} fields | |
| 17 | `field.revenue` | شيفر دافير | Revenue | |
| 18 | `help.revenue` | المبيعات ديال الكوموندات اللي توصلات بصح فهاد الشهر. ما تحسبش الكوموندات اللي رجعو ولا اللي باقا فالطريق. | Sales from orders actually delivered this month. Don't count returned or still-in-transit orders. | |
| 19 | `field.productCost` | ثمن البرودوي | Product cost | |
| 20 | `help.productCost` | شحال كلفوك البرودويات اللي تباعو فهاد الشهر (ثمن الشرا + الجلب والديوانة). ماشي كاع السلعة اللي شريتي. | What the products you sold this month cost you (purchase + import and customs). Not all the stock you bought. | |
| 21 | `field.ads` | الأدز | Ad spend | |
| 22 | `help.ads` | كاع اللي خلصتي على الإشهار: فيسبوك/إنستا، تيك توك، غوغل، أنفلوانسرز. | Everything spent on ads: Meta, TikTok, Google, influencers. | |
| 23 | `field.shipping` | الليفريزون والروتور | Shipping & returns | |
| 24 | `help.shipping` | مصاريف الليفريزون + فري ديال COD + شحال خسرتي فالكوموندات اللي رجعو. | Delivery fees + COD fees + what returned orders cost you. | |
| 25 | `field.tools` | الأدوات والأبونمونات | Tools & subscriptions | |
| 26 | `help.tools` | شوبيفاي/يوكان، الأبليكاسيونات، الدومين، الكونفيرماسيون، أي أبونمون شهري. | Shopify/YouCan, apps, domain, confirmation service, any monthly subscription. | |
| 27 | `field.expenses` | مصاريف أخرى | Other expenses | |
| 28 | `help.expenses` | الخلصة، الكرا، الفريلانسرز، التصاور، والمصاريف الأخرى ديال البيزنس. | Salaries, rent, freelancers, photos, other business costs. | |
| 29 | `field.tax` | الضرائب | Taxes | |
| 30 | `help.tax` | الضرائب اللي خلصتي فهاد الشهر. إلا ما عرفتيش شنو تحط، سول محاسب. | Taxes you paid this month. If unsure what to enter, ask an accountant. | |
| 31 | `field.cashIn` | الفلوس اللي دخلات | Cash in | |
| 32 | `help.cashIn` | الفلوس اللي وصلاتك بصح: تحويلات شركة الليفريزون، الكاش فاليد، الكارط. | Money that really reached you: delivery-company payouts, cash in hand, card payments. | |
| 33 | `field.cashOut` | الفلوس اللي خرجات | Cash out | |
| 34 | `help.cashOut` | كاع الفلوس اللي خرجو: شرا السلعة، الأدز، الخلصة، الليفريزون… كلشي. | All money that left: stock purchases, ads, salaries, shipping… everything. | |
| 35 | `field.orders` | الكوموندات | Orders placed | |
| 36 | `help.orders` | كاع الكوموندات اللي جاوك فهاد الشهر، قبل الكونفيرماسيون. | All orders received this month, before confirmation. | |
| 37 | `field.confirmed` | الكوموندات المكونفيرميين | Orders confirmed | |
| 38 | `help.confirmed` | الكوموندات اللي الكليان كونفيرماهم فالتيليفون. | Orders the customer confirmed by phone. | |
| 39 | `field.delivered` | الكوموندات اللي توصلات | Orders delivered | |
| 40 | `help.delivered` | الكوموندات اللي الكليان خداهم وخلص. | Orders the customer received and paid for. | |
| 41 | `help.button` | شنو خاصني نحط فـ {field}؟ | What to enter in {field} | |
| 42 | `layer.revenue` | شيفر دافير | Revenue | |
| 43 | `layer.gross` | المارج الخام (مور البرودوي) | Gross margin (after product cost) | |
| 44 | `layer.afterAds` | مور الأدز | After ads | |
| 45 | `layer.afterShipping` | مور الليفريزون | After shipping | |
| 46 | `layer.afterTools` | مور الأدوات | After tools | |
| 47 | `layer.operating` | ربح النشاط | Operating profit | |
| 48 | `layer.net` | الربح الصافي | Net profit | |
| 49 | `wf.removed` | − {line} {value} | − {line} {value} | |
| 50 | `wf.loss` | خسارة | loss | |
| 51 | `wf.ofRevenue` | من الشيفر دافير | of revenue | |
| 52 | `wf.reading` | على كل {hundred} كتبيع، كيبقاو ليك {net}. أكبر حاجة كتاكل المارج هي {line} ({pct}). | Out of every {hundred} you sell, {net} stay with you. The biggest cut is {line} ({pct}). | |
| 53 | `wf.readingLoss` | على كل {hundred} كتبيع، كتخسر {net}. أكبر حاجة كتاكل المارج هي {line} ({pct}). | Out of every {hundred} you sell, you lose {net}. The biggest cut is {line} ({pct}). | |
| 54 | `wf.noRevenue` | زيد الشيفر دافير ديال هاد الربع باش يبان ليك المارج طبقة بطبقة. | Add revenue for this quarter to see the waterfall. | |
| 55 | `wf.hundredMAD` | 100 درهم | — | |
| 56 | `wf.dirham` | درهم | — | |
| 57 | `wf.rowLabel` | {layer}: {amount}، {pct} من الشيفر دافير | {layer}: {amount}, {pct} of revenue | |
| 58 | `wf.tableCaption` | المارج طبقة بطبقة ديال {quarter} | Waterfall figures for {quarter} | |
| 59 | `wf.amount` | المبلغ | Amount | |
| 60 | `wf.share` | % من الشيفر دافير | % of revenue | |
| 61 | `overview.title` | الملخص | Overview | |
| 62 | `overview.last3` | آخر 3 شهور | Last 3 months | |
| 63 | `overview.last6` | آخر 6 شهور | Last 6 months | |
| 64 | `overview.last12` | آخر 12 شهر | Last 12 months | |
| 65 | `overview.revenue` | شيفر دافير | Revenue | |
| 66 | `overview.netMargin` | الربح الصافي | Net margin | |
| 67 | `overview.cash` | الكاش فلو | Cash flow | |
| 68 | `overview.coverage` | {n}/{total} شهور فيهم أرقام | {n}/{total} months with data | |
| 69 | `overview.partial` | غير {n} من {total} شهور فيهم أرقام | Only {n} of {total} months with data | |
| 70 | `overview.noData` | مازال ما كاينش أرقام كافيين | Not enough data yet | |
| 71 | `diag.title` | شنو تبدل: {curr} مقارنة مع {prev} | What changed: {curr} vs {prev} | |
| 72 | `diag.needTwo` | زيد على الأقل جوج أرباع (6 شهور) باش نقارنو. | Add at least 2 quarters (6 months) to compare. | |
| 73 | `diag.critical` | عاجل | Urgent | |
| 74 | `diag.warning` | رد البال | Watch | |
| 75 | `diag.info` | معلومة | Note | |
| 76 | `diag.investigate` | فين تقلب: | Investigate here: | |
| 77 | `diag.seeWaterfall` | شوف فالمارج طبقة بطبقة | See in waterfall | |
| 78 | `diag.seeTable` | شوف فالجدول | See in table | |
| 79 | `diag.costUp` | {line} طلع من {from} حتى {to} من الشيفر دافير ({delta}). | {line} rose from {from} to {to} of revenue ({delta}). | |
| 80 | `diag.marginDown` | الربح الصافي نزل من {from} حتى {to} ({delta}). | Net margin fell from {from} to {to} ({delta}). | |
| 81 | `diag.cashNegative` | الكاش فلو ديال هاد الربع ناقص: {value}. خرجو فلوس كثر من اللي دخلو. | Cash flow this quarter is negative: {value}. More money went out than came in. | |
| 82 | `diag.cashLagging` | الشيفر دافير تبدل بـ {revenueGrowth} والكاش فلو تبدل بـ {cashGrowth}. الفلوس ما تابعاش المبيعات. | Revenue changed by {revenueGrowth} while cash flow changed by {cashGrowth}. Cash isn't keeping up with sales. | |
| 83 | `diag.lowCollection` | غير {value} من الشيفر دافير اللي وصلك كاش. | Only {value} of your revenue reached you as cash. | |
| 84 | `diag.deliveryDown` | نسبة الكوموندات اللي توصلات نزلات من {from} حتى {to}. | Delivery rate dropped from {from} to {to}. | |
| 85 | `diag.noRevenue` | الشيفر دافير ديال هاد الربع 0، داكشي علاش ما نقدروش نحسبو المارج. المصاريف ديالو: {costs}. | Revenue this quarter is 0, so margins can't be computed. Costs this quarter: {costs}. | |
| 86 | `diag.healthy` | ما بان حتى مشكل كبير بين هاد الربع واللي قبلو. كمل تراقب كل 3 شهور. | No big problem between this quarter and the last. Keep checking every 3 months. | |
| 87 | `diag.cashLaggingAmount` | الشيفر دافير تبدل بـ {revenueGrowth}، والكاش فلو مشى من {from} لـ {to}{unit}. الفلوس ما تابعاش المبيعات. | Revenue changed by {revenueGrowth} while cash flow went from {from} to {to}{unit}. Cash isn't keeping up with sales. | |
| 88 | `diag.partialSkip` | {quarter} باقي ما كملش ({n} من {total} شهور فيهم أرقام)، داكشي علاش كنقارنو آخر جوج أرباع كاملين. | {quarter} is not complete yet ({n} of {total} months with data), so this compares the last two complete quarters. | |
| 89 | `diag.partialAvg` | {quarter} باقي ما كملش ({n} من {total} شهور فيهم أرقام)، داكشي علاش الشيفر دافير والكاش كيتقارنو بالمعدل ديال الشهر. النتيجة تقدر تبدل حتى يكمل الربع. | {quarter} is not complete yet ({n} of {total} months with data), so revenue and cash are compared as monthly averages. Results may change until the quarter is complete. | |
| 90 | `unit.perMonth` |  فالشهر |  per month | |
| 91 | `hint.productCost` | شوف ثمن الفورنيسور واش طلع، مصاريف الجلب والديوانة، والسلعة اللي تخسرات ولا ضاعت. | Check supplier prices, import and customs (landing cost), and damaged or lost stock. | |
| 92 | `hint.ads` | شوف الـ CPA (شحال كتخلص على كل كوموند)، واش الكريياتيف عياو، والـ ROAS ديال كل كومبانيا. | Check CPA (cost per order), tired creatives, and ROAS per campaign. | |
| 93 | `hint.shipping` | شوف نسبة الروتور، الثمن ديال كل كوليا، وواش شركة الليفريزون بدلات التعريفة. | Check the return rate, price per parcel, and whether the delivery company changed rates. | |
| 94 | `hint.tools` | راجع الأبونمونات: شي أبليكاسيون ما بقيتيش خدام بيها؟ شي حاجة كتخلصها جوج مرات؟ | Review subscriptions: apps you no longer use? Anything paid twice? | |
| 95 | `hint.expenses` | شوف الخلصة، الكرا والفريلانسرز: واش المصاريف كبرو قبل ما تكبر المبيعات؟ | Check salaries, rent and freelancers: did costs grow before sales did? | |
| 96 | `hint.tax` | هضر مع محاسب باش تفهم علاش تبدلات الضرائب وتكون مقاد مع القانون. | Talk to an accountant to understand why taxes changed and stay compliant. | |
| 97 | `hint.marginDown` | شوف المارج طبقة بطبقة ومقارنة الأرباع: شمن مصروف كبر كثر، وبدا منو. | Look at the waterfall and the quarter table: find the cost that grew most and start there. | |
| 98 | `hint.cashNegative` | شوف شرا السلعة (شريتي ستوك كبير؟) والفلوس اللي باقا عند شركة الليفريزون ما خلصاتكش. | Check stock purchases (did you buy a lot of stock?) and money still held by the delivery company. | |
| 99 | `hint.cashLagging` | الفلوس تقدر تكون محبوسة فالستوك ولا عند شركة الليفريزون. قارن الكاش اللي دخل مع الكوموندات اللي توصلات. | Cash may be stuck in stock or at the delivery company. Compare cash in with delivered orders. | |
| 100 | `hint.lowCollection` | طلب من شركة الليفريزون الكشف ديال الحساب وقارنو مع الكوموندات اللي توصلات. | Ask the delivery company for your statement and match it to delivered orders. | |
| 101 | `hint.deliveryDown` | شوف الكونفيرماسيون (واش الكليان جديين؟)، المدن اللي فيها بزاف ديال الروتور، والوقت ديال الليفريزون. | Check confirmation quality, cities with many returns, and delivery times. | |
| 102 | `hint.noRevenue` | تأكد واش دخلتي الشيفر دافير ديال كل شهر (المبيعات ديال الكوموندات اللي توصلات). إلا كان بصح 0، شوف علاش المصاريف خدامة بلا مبيعات. | Check that each month's revenue (delivered orders) is entered. If it really is 0, find out why costs are running without sales. | |
| 103 | `wf.title` | المارج طبقة بطبقة | Margin, layer by layer | |
| 104 | `wf.subtitle` | منين كيمشي كل درهم من الشيفر دافير. | Where each unit of revenue goes. | |
| 105 | `wf.period` | الربع | Quarter | |
| 106 | `q.title` | مقارنة الأرباع | Quarter comparison | |
| 107 | `q.subtitle` | كل 3 شهور، گلس وشوف شمن طبقة اللي تنقصات. | Every 3 months, sit down and check which layer shrank. | |
| 108 | `q.margins` | المارجات (% من الشيفر دافير) | Margins (% of revenue) | |
| 109 | `q.costs` | المصاريف (% من الشيفر دافير) | Costs (% of revenue) | |
| 110 | `q.pts` | نقطة | pts | |
| 111 | `q.legend` | الأخضر = مزيان ليك، الحمر = خايب. فالمصاريف، إلا طلعو راه خايب. | Green = better for you, red = worse. For costs, going up is worse. | |
| 112 | `q.aria.better` | {dir} {delta} نقطة، أحسن | {dir} {delta} points, better | |
| 113 | `q.aria.worse` | {dir} {delta} نقطة، كفس | {dir} {delta} points, worse | |
| 114 | `q.aria.growthBetter` | {dir} {delta}، أحسن | {dir} {delta}, better | |
| 115 | `q.aria.growthWorse` | {dir} {delta}، كفس | {dir} {delta}, worse | |
| 116 | `q.aria.flat` | ما تبدل والو | no change | |
| 117 | `q.up` | طلع | up | |
| 118 | `q.down` | نزل | down | |
| 119 | `q.metric` | الطبقة | Layer | |
| 120 | `q.partial` | ناقص: {n} من {total} شهور | partial: {n}/{total} months | |
| 121 | `q.swipe` | سحب للجنب باش تشوف الأرباع الأخرى | Swipe sideways to see the other quarters | |
| 122 | `q.noRevenueTag` | الشيفر دافير ما مدخلش | revenue not entered | |
| 123 | `q.avgNote` | الربع الناقص كيتقارن بالمعدل ديال الشهر، ماشي بالمجموع. | A partial quarter is compared by its monthly average, not its total. | |
| 124 | `cash.title` | الكاش فلو مقابل البيلون | Cash flow vs P&L | |
| 125 | `cash.profit` | الربح فالورق | Profit on paper | |
| 126 | `cash.net` | الكاش اللي تحرك | Cash that moved | |
| 127 | `cash.revGrowth` | نمو الشيفر دافير | Revenue growth | |
| 128 | `cash.cashGrowth` | تبدل الكاش فلو | Cash flow change | |
| 129 | `cash.fromTo` | من {from} لـ {to} | from {from} to {to} | |
| 130 | `cash.collection` | نسبة التحصيل | Collection rate | |
| 131 | `cash.low` | ناقصة | low | |
| 132 | `cash.explain` | البيلون كيقول ليك شحال ربحتي فالحساب. الكاش فلو كيقول ليك شحال دخل لجيبك بصح. يقدرو يختالفو: الفلوس تقدر تكون باقا عند شركة الليفريزون، ولا محبوسة فالستوك اللي شريتي. بيزنس مزيان خاص الربح والكاش يكبرو بجوج. | The P&L tells you what you earned on paper. Cash flow tells you what actually reached your pocket. They can differ: money can still be at the delivery company, or locked in stock you bought. A healthy business grows both together. | |
| 133 | `numbers.title` | الأرقام ديالي | My numbers | |
| 134 | `numbers.subtitle` | دخل الأرقام ديال كل شهر بـ {currency}. كيتسجلو بوحدهم. | Enter each month's numbers in {currency}. They save automatically. | |
| 135 | `numbers.addMonth` | + زيد شهر | + Add month | |
| 136 | `numbers.deleteMonth` | مسح {month} | Delete {month} | |
| 137 | `numbers.renameMonth` | بدل الشهر | Change month | |
| 138 | `numbers.swipe` | سحب للجنب باش تشوف كاع الشهور | Swipe sideways to see all months | |
| 139 | `numbers.saved` | تسجل فهاد الجهاز · {time} | Saved on this device at {time} | |
| 140 | `numbers.saveFailed` | ما قدرناش نسجلو فهاد البراوزر. صدر JSON باش ما تضيعش الأرقام. | Couldn't save in this browser. Export JSON so you don't lose your numbers. | |
| 141 | `numbers.invalid` | {field}، {month}: دخل رقم 0 ولا كثر. | {field}, {month}: enter a number 0 or more. | |
| 142 | `numbers.duplicate` | هاد الشهر ديجا كاين. | This month already exists. | |
| 143 | `numbers.field` | الخانة | Field | |
| 144 | `numbers.cellLabel` | {field}، {month} | {field}, {month} | |
| 145 | `cur.MAD` | الدرهم (DH) | dirhams (DH) | |
| 146 | `cur.USD` | الدولار ($) | dollars ($) | |
| 147 | `cur.EUR` | الأورو (€) | euros (€) | |
| 148 | `btn.example` | جرب بأرقام مثال | Load example data | |
| 149 | `btn.start` | بدا بالأرقام ديالي | Start with my numbers | |
| 150 | `btn.import` | استورد | Import | |
| 151 | `btn.export` | صدر | Export | |
| 152 | `btn.exportJson` | JSON (نسخة احتياطية) | JSON (backup) | |
| 153 | `btn.exportCsv` | CSV (إكسيل، Google Sheets) | CSV (Excel, Google Sheets) | |
| 154 | `btn.clear` | مسح كلشي | Clear all | |
| 155 | `btn.cancel` | لا، رجع | Cancel | |
| 156 | `btn.undo` | رجعها | Undo | |
| 157 | `btn.delete` | مسح | Delete | |
| 158 | `btn.replace` | بدل الأرقام | Replace numbers | |
| 159 | `btn.close` | سد | Close | |
| 160 | `empty.title` | عرف واش البيزنس ديالك رابح بصح | Find out if your shop really makes money | |
| 161 | `empty.intro` | شهر واحد كيكذب بسبب الستوك. شوف 3، 6 و12 شهر. | One month lies because of stock. Look at 3, 6 and 12 months. | |
| 162 | `empty.step1.t` | دخل الأرقام ديال كل شهر | Enter each month's numbers | |
| 163 | `empty.step1.d` | الشيفر دافير والمصاريف من البيلون، والفلوس اللي دخلات وخرجات. | Revenue and costs from your P&L, plus the money that came in and went out. | |
| 164 | `empty.step2.t` | شوف المارج طبقة بطبقة | See your margin layer by layer | |
| 165 | `empty.step2.d` | منين كيمشي كل درهم: البرودوي، الأدز، الليفريزون… | Where each unit goes: product, ads, shipping… | |
| 166 | `empty.step3.t` | قارن كل 3 شهور | Compare every 3 months | |
| 167 | `empty.step3.d` | شوف شمن طبقة تنقصات وفين خاصك تقلب. | See which layer shrank and where to look. | |
| 168 | `confirm.clear.t` | تمسح كاع الأرقام؟ | Clear all your numbers? | |
| 169 | `confirm.clear.b` | غادي يتمسحو كاع الشهور من هاد الجهاز. ما يمكنش ترجعهم إلا إلا صدرتي نسخة. | All months will be deleted from this device. You can't get them back unless you exported a copy. | |
| 170 | `confirm.clear.export` | صدر JSON قبل | Export JSON first | |
| 171 | `confirm.clear.ok` | مسح كلشي | Clear all | |
| 172 | `confirm.delete.t` | تمسح {month}؟ | Delete {month}? | |
| 173 | `confirm.delete.b` | غادي تمسح كاع الأرقام ديال هاد الشهر. | All numbers for this month will be deleted. | |
| 174 | `confirm.import.t` | تبدل الأرقام اللي عندك؟ | Replace your current numbers? | |
| 175 | `confirm.import.b` | الملف غادي ياخد بلاصة الأرقام اللي كاينين دابا. | The file will replace the numbers you have now. | |
| 176 | `confirm.example.b` | أرقام المثال غادي ياخدو بلاصة الأرقام اللي كاينين دابا. | The example will replace the numbers you have now. | |
| 177 | `toast.cleared` | تمسحو كاع الأرقام. | All numbers cleared. | |
| 178 | `toast.deleted` | تمسح {month}. | {month} deleted. | |
| 179 | `toast.example` | تزادو 12 شهر ديال المثال. | 12 example months loaded. | |
| 180 | `toast.imported` | دخلو {n} شهور من الفيشي (تبدلو الأرقام القدام). | {n} months imported (replaced your previous numbers). | |
| 181 | `toast.importedOne` | دخل شهر واحد من الفيشي (تبدلو الأرقام القدام). | 1 month imported (replaced your previous numbers). | |
| 182 | `toast.exported` | تصدر الملف. | File exported. | |
| 183 | `toast.importError` | ما قدرناش نقراو الملف: {reason} | Couldn't read the file: {reason} | |
| 184 | `err.format` | ماشي JSON ولا CSV ديال هامش. | Not a Hamesh JSON or CSV file. | |
| 185 | `err.version` | نسخة ديال الملف ما معروفاش. | Unknown file version. | |
| 186 | `err.noMonths` | ما لقينا حتى شهر فالملف. | No months found in the file. | |
| 187 | `err.month` | «{value}» ماشي شهر صحيح (كتب YYYY-MM). | “{value}” is not a valid month (use YYYY-MM). | |
| 188 | `err.cell` | السطر {line}، {column}: «{value}» ماشي رقم 0 ولا كثر. | Line {line}, {column}: “{value}” is not a number 0 or more. | |
| 189 | `err.tooLarge` | الملف كبير بزاف (على الأكثر {max} شهر). | The file is too large (at most {max} months). | |
| 190 | `err.cellJson` | {month}، {column}: «{value}» ماشي رقم 0 ولا كثر. | {month}, {column}: “{value}” is not a number 0 or more. | |
| 191 | `privacy` | الأرقام ديالك ما كيخرجوش من هاد الجهاز. كيتسجلو غير فالبراوزر ديالك. | Your numbers never leave this device. They are stored only in your browser. | |
| 192 | `disclaimer` | هامش أداة باش تفهم الأرقام ديالك، ماشي استشارة محاسبة ولا ضرائب. للقرارات المهمة، سول محاسب. | Hamesh helps you read your numbers. It is not accounting or tax advice. For important decisions, ask an accountant. | |
| 193 | `opensource` | مجاني ومفتوح المصدر. | Free and open source. | |
| 194 | `opensource.link` | الكود فـ GitHub | Code on GitHub | |
| 195 | `version` | v1 | v1 | |
| 196 | `print.generated` | تقرير تصاوب نهار {date} | Report generated {date} | |
| 197 | `print.currency` | العملة: {currency} | Currency: {currency} | |
| 198 | `quarter.label` | الربع {q} - {year} | Q{q} {year} | |
| 199 | `months` | يناير,فبراير,مارس,أبريل,ماي,يونيو,يوليوز,غشت,شتنبر,أكتوبر,نونبر,دجنبر | January,February,March,April,May,June,July,August,September,October,November,December | |
