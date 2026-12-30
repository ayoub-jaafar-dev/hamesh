// Security regression tests: import error previews, CSV formula injection, prototype
// pollution, HTML escaping, CSP meta tag and workflow hardening.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { importJSON, importCSV, exportCSV, normalizeState, preview, PREVIEW_MAX, ImportError, MAX_MONTHS } from "../src/storage.js";
import { STRINGS, t, tHtml, esc, setLang } from "../src/i18n.js";
import { sampleMonths } from "../src/sample.js";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");

function catchErr(fn) {
  try {
    fn();
  } catch (e) {
    return e;
  }
  assert.fail("expected a throw");
}

describe("import error details are short strings", () => {
  test("preview never throws and truncates", () => {
    assert.equal(preview("2026-13"), "2026-13");
    assert.equal(preview({ toString: 1 }), '{"toString":1}');
    assert.equal(preview(undefined), "undefined");
    assert.equal(preview(12), "12");
    const big = preview("A".repeat(10000));
    assert.equal(big.length, PREVIEW_MAX + 1);
    const cyclic = {};
    cyclic.self = cyclic;
    assert.equal(preview(cyclic), "?");
  });

  test("an object month id gives a string value the UI can format", () => {
    const e = catchErr(() => importJSON('{"months":[{"id":{"toString":1}}]}'));
    assert.ok(e instanceof ImportError);
    assert.equal(e.code, "badMonth");
    assert.equal(typeof e.details.value, "string");
    assert.doesNotThrow(() => t("err.month", { value: e.details.value }));
  });

  test("an unclosed CSV quote does not echo the whole file", () => {
    const e = catchErr(() => importCSV(`month,revenue\n2026-01,"${"A".repeat(200000)}`));
    assert.equal(e.code, "badCell");
    assert.ok(e.details.value.length <= PREVIEW_MAX + 1);
  });

  test("a long bad CSV month id is truncated", () => {
    const e = catchErr(() => importCSV(`month,revenue\n${"x".repeat(5000)},1`));
    assert.equal(e.code, "badMonth");
    assert.ok(e.details.value.length <= PREVIEW_MAX + 1);
  });
});

describe("CSV export cannot carry spreadsheet formulas", () => {
  const FORMULA = /(^|,)"?[=+\-@\t\r]/m;

  test("unnormalized input is normalized first", () => {
    const csv = exportCSV([
      { id: '=HYPERLINK("http://x")', revenue: 5 },
      { id: "2026-01", revenue: -5, ads: "=1+1", tax: "@SUM(A1)", tools: "+1" },
      { id: "@cmd", revenue: 1 },
    ]);
    const lines = csv.trim().split("\n");
    assert.equal(lines.length, 2); // header + the one valid month
    assert.ok(!FORMULA.test(lines.slice(1).join("\n")), csv);
    assert.match(lines[1], /^2026-01,,/); // -5 dropped to empty, not exported
  });

  test("sample export has only ids, plain numbers and empty cells", () => {
    const body = exportCSV(sampleMonths()).trim().split("\n").slice(1);
    for (const line of body) assert.match(line, /^\d{4}-\d{2}(,(\d+(\.\d+)?)?)+$/);
  });

  test("non-array input exports just the header", () => {
    assert.equal(exportCSV(null).trim().split("\n").length, 1);
    assert.equal(exportCSV({ length: 3 }).trim().split("\n").length, 1);
  });
});

describe("no prototype pollution from imports", () => {
  test("JSON __proto__ / constructor keys", () => {
    const text = JSON.stringify({
      __proto__: { polluted: 1 },
      constructor: { prototype: { polluted: 1 } },
      months: [{ id: "2026-01", revenue: 1, __proto__: { polluted: 1 }, constructor: { prototype: { polluted: 1 } } }],
    }).replace('"months"', '"__proto__":{"polluted":1},"months"');
    const st = importJSON(text);
    assert.equal({}.polluted, undefined);
    assert.deepEqual(Object.keys(st.months[0]).sort(), ["ads", "cashIn", "cashOut", "confirmed", "delivered", "expenses", "id", "orders", "productCost", "revenue", "shipping", "tax", "tools"]);
    assert.equal(Object.getPrototypeOf(st.months[0]), Object.prototype);
  });

  test("CSV header named __proto__", () => {
    const months = importCSV("month,__proto__,constructor,revenue\n2026-01,5,6,7\n");
    assert.equal({}.polluted, undefined);
    assert.equal(months[0].revenue, 7);
    assert.equal(Object.getPrototypeOf(months[0]), Object.prototype);
  });

  test("normalizeState keeps only known top-level keys", () => {
    const st = normalizeState({ months: [], evil: "<img>", lang: "<x>", currency: "<y>" });
    assert.deepEqual(Object.keys(st).sort(), ["currency", "lang", "months", "version"]);
    assert.equal(st.lang, "ar");
    assert.equal(st.currency, "MAD");
  });
});

describe("HTML escaping", () => {
  test("esc covers & < > \" '", () => {
    assert.equal(esc(`<img src=x onerror="a('b')">&`), "&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;");
  });

  test("tHtml escapes the template and keeps entities intact when isolating Latin in Arabic", () => {
    STRINGS.ar["test.tmp"] = `قال "CPA" و 'ROAS' <b> & {x}`;
    try {
      const html = tHtml("test.tmp", { x: "<bdi>1</bdi>" }, "ar");
      assert.ok(!html.includes("<b>"));
      assert.ok(html.includes('&quot;<bdi lang="en">CPA</bdi>&quot;'), html);
      assert.ok(html.includes('&#39;<bdi lang="en">ROAS</bdi>&#39;'), html);
      assert.ok(html.includes("&lt;") && html.includes("&gt;") && html.includes("&amp;"));
      assert.ok(!/&<bdi|&#<bdi|<\/bdi>#|<\/bdi>;/.test(html), html);
      assert.ok(html.includes('<bdi lang="en">CPA</bdi>'));
      assert.ok(html.endsWith("<bdi>1</bdi>"));
    } finally {
      delete STRINGS.ar["test.tmp"];
    }
  });

  test("t() inserts vars as plain text (callers put it in textContent or esc it)", () => {
    setLang("en");
    assert.ok(t("err.month", { value: "<img>" }).includes("<img>"));
    setLang("ar");
  });
});

describe("import size limit", () => {
  const ids = (n) => Array.from({ length: n }, (_, i) => `${String(1000 + Math.floor(i / 12)).padStart(4, "0")}-${String((i % 12) + 1).padStart(2, "0")}`);
  test("JSON and CSV accept MAX_MONTHS months and reject one more", () => {
    const json = (n) => JSON.stringify({ months: ids(n).map((id) => ({ id, revenue: 1 })) });
    const csv = (n) => `month,revenue\n${ids(n).map((id) => `${id},1`).join("\n")}`;
    assert.equal(importJSON(json(MAX_MONTHS)).months.length, MAX_MONTHS);
    assert.equal(importCSV(csv(MAX_MONTHS)).length, MAX_MONTHS);
    assert.equal(catchErr(() => importJSON(json(MAX_MONTHS + 1))).code, "tooLarge");
    assert.equal(catchErr(() => importCSV(csv(MAX_MONTHS + 1))).code, "tooLarge");
  });
});

describe("page and CI hardening", () => {
  test("the presentation page (same origin as the app) has a strict CSP and no inline script", () => {
    const html = read("docs/presentation/index.html");
    assert.match(html, /http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self';/);
    for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) assert.equal(m[1].trim(), "");
  });

  test("index.html has the CSP and referrer meta right after viewport", () => {
    const html = read("index.html");
    const csp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'none'">`;
    const viewport = '<meta name="viewport" content="width=device-width, initial-scale=1">';
    const i = html.indexOf(viewport);
    assert.ok(i > 0);
    const after = html.slice(i + viewport.length).trimStart();
    assert.ok(after.startsWith(csp), "CSP must follow the viewport meta");
    assert.ok(after.slice(csp.length).trimStart().startsWith('<meta name="referrer" content="no-referrer">'));
  });

  test("index.html has no inline scripts, inline handlers or external resources", () => {
    const html = read("index.html");
    for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) assert.equal(m[1].trim(), "", "inline script");
    assert.ok(!/\son[a-z]+\s*=/i.test(html), "inline event handler");
    assert.ok(!/(src|href)="(https?:)?\/\/(?!github\.com\/ayoub-jaafar-dev\/hamesh")/.test(html), "external resource");
  });

  test("no eval-like code in src", () => {
    for (const f of ["app.js", "calc.js", "format.js", "i18n.js", "sample.js", "storage.js", "theme.js", "ui/feedback.js", "ui/grid.js", "ui/month.js", "ui/report.js"]) {
      const src = read(`src/${f}`);
      assert.ok(!/\beval\s*\(|new Function\s*\(|setTimeout\s*\(\s*["'`]|javascript:/.test(src), f);
    }
  });

  test("workflow: Node 22, no default permissions, actions pinned to SHAs, no persisted credentials", () => {
    const yml = read(".github/workflows/pages.yml");
    assert.match(yml, /node-version: 22/);
    assert.match(yml, /^permissions: \{\}$/m);
    const uses = [...yml.matchAll(/uses:\s*(\S+)/g)].map((m) => m[1]);
    assert.ok(uses.length >= 5);
    for (const u of uses) assert.match(u, /^[\w.-]+\/[\w.-]+@[0-9a-f]{40}$/, u);
    const checkouts = yml.match(/actions\/checkout@/g).length;
    assert.equal((yml.match(/persist-credentials: false/g) || []).length, checkouts);
  });
});
