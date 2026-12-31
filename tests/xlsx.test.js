// The Excel file: written in any language, read back the same, and bad files refused.
import { test, describe, afterEach } from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { writeXlsx, readXlsx, isXlsx } from "../src/xlsx.js";
import { importRows, importCSV } from "../src/storage.js";
import { FIELD_KEYS, emptyMonth } from "../src/calc.js";
import { LANGUAGES, setLang, isArabic, t, columnTitles, columnLabels } from "../src/i18n.js";
import { sampleMonths } from "../src/sample.js";

const labels = columnLabels(FIELD_KEYS);
const write = (months) => writeXlsx({
  sheet: t("app.name"), rtl: isArabic(), header: columnTitles(FIELD_KEYS),
  rows: months.map((m) => ({ month: m.id, values: FIELD_KEYS.map((k) => m[k]) })),
});
const read = async (bytes) => importRows(await readXlsx(bytes), labels);
afterEach(() => setLang("ar"));

test("every column title belongs to one field only, in every language", () => {
  for (const lang of Object.keys(LANGUAGES)) {
    setLang(lang);
    assert.deepEqual(columnTitles(FIELD_KEYS).map((h) => labels.get(h.toLowerCase())), ["month", ...FIELD_KEYS], lang);
  }
});

describe("round trip", () => {
  for (const lang of Object.keys(LANGUAGES)) {
    test(`written in ${lang}, read whatever the language`, async () => {
      setLang(lang);
      const ms = sampleMonths();
      ms[3].tax = null;
      ms[5].revenue = null;
      ms[6].ads = 0;
      ms[7].ads = 12500.55;
      const bytes = write(ms);
      assert.ok(isXlsx(bytes));
      setLang("en");
      assert.deepEqual(await read(bytes), ms);
    });
  }
  test("extreme months and values", async () => {
    const ms = ["0001-01", "1899-12", "1901-01", "2000-02", "2026-12", "9999-12"].map((id, i) => ({ ...emptyMonth(id), revenue: [0, 0.01, 1e21, 1e-7, 999999999, 123456789.125][i] }));
    assert.deepEqual(await read(write(ms)), ms);
  });
  test("the header only", async () => assert.deepEqual(await read(write([])), []));
});

/** A sheet as other programs write it: compressed, prefixed tags, attributes in another order. */
function foreign(sheet, { strings = "", book = '<workbook><sheets><sheet name="a" sheetId="1" r:id="rId7"/></sheets></workbook>', name = "worksheets/sheet3.xml" } = {}) {
  const files = {
    "xl/workbook.xml": book,
    "xl/_rels/workbook.xml.rels": `<Relationships><Relationship Target="${name}" Id="rId7"/></Relationships>`,
    "xl/sharedStrings.xml": strings,
    [`xl/${name}`]: sheet,
  };
  const local = [];
  const central = [];
  let offset = 0;
  for (const [path, text] of Object.entries(files)) {
    const n = Buffer.from(path);
    const raw = Buffer.from(text);
    const data = deflateRawSync(raw);
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0);
    h.writeUInt16LE(8, 8);
    h.writeUInt16LE(n.length, 26);
    h.writeUInt16LE(4, 28); // an extra field, as Excel writes
    local.push(h, n, Buffer.alloc(4), data);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt16LE(8, 10);
    c.writeUInt32LE(data.length, 20);
    c.writeUInt32LE(raw.length, 24);
    c.writeUInt16LE(n.length, 28);
    c.writeUInt32LE(offset, 42);
    central.push(c, n);
    offset += 34 + n.length + data.length;
  }
  const dir = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(4, 10);
  end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...local, dir, end]));
}
const strings = "<sst><si><t>Mois</t></si><si><r><t>Publi</t></r><r><t>cité</t></r></si><si><t xml:space=\"preserve\"> 2026-05 </t></si></sst>";
const HEAD = '<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>';

describe("files changed in Excel or another program", () => {
  test("dates, text months, formulas, numbers typed as text, empty cells and rows", async () => {
    const sheet = `<worksheet><cols><col min="1"/></cols><sheetData>${HEAD}
      <row r="2"><c r="A2" s="3"><v>46204</v></c><c s="1" r="B2"><f>1000*2</f><v>2000</v></c></row>
      <row r="3"/><row r="4"><c r="A4"/><c r="B4" s="1"/></row>
      <row r="7"><c r="A7" t="s"><v>2</v></c><c r="B7" t="inlineStr"><is><t>3 000,50</t></is></c><c r="D7"><v>9</v></c></row></sheetData></worksheet>`;
    const ms = await read(foreign(sheet, { strings }));
    assert.deepEqual(ms.map((m) => [m.id, m.ads, m.revenue]), [["2026-05", 3000.5, null], ["2026-07", 2000, null]]);
  });
  test("a prefix on every tag, and dates counted from 1904", async () => {
    const x = (s) => s.replace(/<(\/?)(\w)/g, "<$1x:$2");
    const book = '<x:workbook><x:workbookPr date1904="1"/><x:sheets><x:sheet name="a" r:id="rId7"/></x:sheets></x:workbook>';
    const ms = await read(foreign(x(`<worksheet><sheetData>${HEAD}<row r="2"><c r="A2"><v>44742</v></c><c r="B2"><v>5</v></c></row></sheetData></worksheet>`), { strings: x(strings), book }));
    assert.deepEqual(ms.map((m) => [m.id, m.ads]), [["2026-07", 5]]);
  });
  test("a wrong number names its line in the sheet", async () => {
    for (const cell of ['<c r="B9"><v>-5</v></c>', '<c r="B9" t="str"><v>abc</v></c>', '<c r="B9" t="e"><v>#REF!</v></c>']) {
      const bytes = foreign(`<worksheet><sheetData>${HEAD}<row r="9"><c r="A9"><v>46204</v></c>${cell}</row></sheetData></worksheet>`, { strings });
      await assert.rejects(read(bytes), (e) => e.code === "badCell" && e.details.line === 9 && e.details.column === "ads");
    }
  });
});

test("damaged, foreign and oversized files are refused", async () => {
  const good = write(sampleMonths());
  await assert.rejects(readXlsx(good.slice(0, 900)));
  await assert.rejects(readXlsx(new Uint8Array([0x50, 0x4b, 3, 4])));
  await assert.rejects(read(foreign("<worksheet><sheetData><row r=\"1\"><c r=\"A1\" t=\"str\"><v>Name</v></c></row></sheetData></worksheet>")), { code: "badHeader" });
  await assert.rejects(readXlsx(foreign("a".repeat(21 * 1024 * 1024))), /too large/);
});

test("the Excel file saved as CSV is read too, unless its titles were damaged", () => {
  setLang("fr");
  const csv = `${columnTitles(FIELD_KEYS).join(";")}\r\n2026-05;12000,5;3000\r\n`;
  assert.equal(importCSV(csv, labels)[0].revenue, 12000.5);
  assert.throws(() => importCSV("Mois;Co\ufffdt des produits\n2026-05;5\n", labels), { code: "badHeader" });
});
