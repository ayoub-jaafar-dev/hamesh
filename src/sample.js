// Hamesh — example data: 12 months (2026-01 … 2026-12) of a Moroccan COD shop, in MAD.
//
// Story the numbers tell (verified in tests/sample.test.js):
//  - Revenue grows from ~62k to ~118k MAD/month.
//  - Q1–Q3: healthy, ads ~21%, shipping ~9%, delivery rate ~72–74%, cash flow positive.
//  - Q4: margin drops. Ads share rises > 3 pts (creatives fatigue / higher CPA), delivery
//    rate falls ~8 pts (more refusals → more return costs, so shipping rises too).
//  - November: a big stock purchase for the end-of-year season → negative cash-flow month,
//    and Q4 cash-flow net is negative while revenue keeps growing.
//
// Each row is written out explicitly (no randomness) so the example is stable.

const ROWS = [
  // id,      revenue, productCost, ads,   shipping, tools, expenses, tax,  cashIn, cashOut, orders, confirmed, delivered
  ["2026-01", 62000, 20300, 13000, 5600, 2400, 6000, 900, 57800, 50800, 445, 312, 226],
  ["2026-02", 66500, 21600, 13900, 5900, 2400, 6000, 950, 61600, 54100, 478, 335, 243],
  ["2026-03", 71000, 23100, 14700, 6300, 2500, 6200, 1000, 66300, 57900, 506, 356, 259],
  ["2026-04", 75500, 24500, 15700, 6700, 2500, 6200, 1100, 70100, 61500, 533, 376, 275],
  ["2026-05", 80000, 25900, 16700, 7100, 2600, 6500, 1150, 74600, 65300, 563, 396, 291],
  ["2026-06", 85000, 27400, 17800, 7600, 2600, 6500, 1200, 79200, 69400, 597, 419, 309],
  ["2026-07", 89500, 28800, 18700, 8000, 2700, 7000, 1300, 83300, 73500, 625, 440, 326],
  ["2026-08", 94000, 30200, 19700, 8400, 2700, 7000, 1350, 87700, 77200, 655, 461, 342],
  ["2026-09", 98500, 31700, 20700, 8900, 2800, 7200, 1400, 91700, 81000, 684, 482, 357],
  ["2026-10", 104000, 33600, 25000, 10900, 2800, 7200, 1450, 93600, 89900, 783, 551, 361],
  ["2026-11", 110000, 35500, 27000, 11800, 2900, 7500, 1500, 96800, 158000, 830, 584, 380],
  ["2026-12", 118000, 38200, 29200, 12600, 2900, 7800, 1600, 104900, 101500, 893, 627, 407],
];

const KEYS = ["revenue", "productCost", "ads", "shipping", "tools", "expenses", "tax", "cashIn", "cashOut", "orders", "confirmed", "delivered"];

/** @returns {import("./calc.js").Month[]} 12 fresh month objects (safe to mutate). */
export function sampleMonths() {
  return ROWS.map(([id, ...values]) => {
    const m = { id };
    KEYS.forEach((k, i) => (m[k] = values[i]));
    return m;
  });
}
