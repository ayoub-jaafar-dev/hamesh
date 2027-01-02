// Hamesh — Excel files (.xlsx), without a library. Works in the browser and in Node.
// Why not CSV: Excel splits a CSV on "," or ";" and reads "12500.5" or "12500,5" depending on the
// computer's regional settings, so no CSV opens well for everyone. An .xlsx has no such guess.
//
// An .xlsx is a ZIP of XML files. Writing: one sheet, files stored uncompressed.
// Reading: the first sheet of a file saved by us, Excel, Google Sheets or LibreOffice.

const encoder = new TextEncoder();
const decoder = new TextDecoder();
/** Most XML accepted once unpacked, all files together: a tiny crafted ZIP can otherwise unpack to gigabytes. */
const MAX_UNPACKED = 20 * 1024 * 1024;

const DAY = 86400000;
const EPOCH = Date.UTC(1899, 11, 30); // day 0 of Excel dates (right from March 1900 on)

// ---------- Writing ----------
const xml = (s) => String(s)
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
  .replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** 0 → "A", 25 → "Z", 26 → "AA". */
function columnName(i) {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

// Cell styles, by index in styles.xml below.
const STYLE = { header: 1, month: 2, whole: 3, decimals: 4, thousandths: 5 };

/**
 * @param {{ sheet: string, rtl: boolean, header: string[], decimals?: number, rows: { month: string, values: (number|null)[] }[] }} table
 *   month: "YYYY-MM"; decimals: how many Excel shows, 2 or 3 (a CSV saved from Excel keeps only those)
 * @returns {Uint8Array}
 */
export function writeXlsx({ sheet, rtl, header, rows, decimals = 2 }) {
  const head = header.map((h, i) => `<c r="${columnName(i)}1" s="${STYLE.header}" t="s"><v>${i}</v></c>`).join("");
  const fraction = decimals === 3 ? STYLE.thousandths : STYLE.decimals;
  const body = rows.map((row, r) => {
    const line = r + 2;
    const [y, m] = row.month.split("-").map(Number);
    // A real date, so Excel sorts it and continues it. It has no dates before 1900: those stay text.
    const first = y > 1900
      ? `<c r="A${line}" s="${STYLE.month}"><v>${(Date.UTC(y, m - 1, 1) - EPOCH) / DAY}</v></c>`
      : `<c r="A${line}" t="inlineStr"><is><t>${xml(row.month)}</t></is></c>`;
    const rest = row.values.map((v, i) => (v === null ? "" : `<c r="${columnName(i + 1)}${line}" s="${Number.isInteger(v) ? STYLE.whole : fraction}"><v>${v}</v></c>`)).join("");
    return `<row r="${line}">${first}${rest}</row>`;
  }).join("");
  const widths = header.map((h, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.max(12, h.length + 3)}" customWidth="1"/>`).join("");
  const top = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const main = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  const rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const type = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  return zip({
    "[Content_Types].xml": `${top}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${type}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="${type}.sharedStrings+xml"/></Types>`,
    "_rels/.rels": `${top}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `${top}<workbook ${main} xmlns:r="${rel}"><sheets><sheet name="${xml(sheet)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `${top}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${rel}/styles" Target="styles.xml"/><Relationship Id="rId3" Type="${rel}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`,
    "xl/styles.xml": `${top}<styleSheet ${main}><numFmts count="2"><numFmt numFmtId="164" formatCode="yyyy\\-mm"/><numFmt numFmtId="165" formatCode="#,##0.000"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/><xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    "xl/sharedStrings.xml": `${top}<sst ${main} count="${header.length}" uniqueCount="${header.length}">${header.map((h) => `<si><t>${xml(h)}</t></si>`).join("")}</sst>`,
    "xl/worksheets/sheet1.xml": `${top}<worksheet ${main}><sheetViews><sheetView workbookViewId="0"${rtl ? ' rightToLeft="1"' : ""}><pane xSplit="1" ySplit="1" topLeftCell="B2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols>${widths}</cols><sheetData><row r="1">${head}</row>${body}</sheetData></worksheet>`,
  });
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1;
  return n;
});
const crc32 = (bytes) => (bytes.reduce((c, b) => CRC[(c ^ b) & 255] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;

/** A ZIP with every file stored as is. @param {Record<string, string>} files */
function zip(files) {
  const parts = [];
  const central = [];
  let offset = 0;
  const record = (size, write) => {
    const v = new DataView(new ArrayBuffer(size));
    write(v);
    return new Uint8Array(v.buffer);
  };
  for (const [path, text] of Object.entries(files)) {
    const name = encoder.encode(path);
    const data = encoder.encode(text);
    // The fields both headers share, from "version needed" to "extra length".
    const common = (v, at) => {
      v.setUint16(at, 20, true);
      v.setUint16(at + 2, 0x800, true); // names are UTF-8
      v.setUint16(at + 8, 0x21, true); // 1 January 1980: no date to leak
      v.setUint32(at + 10, crc32(data), true);
      v.setUint32(at + 14, data.length, true);
      v.setUint32(at + 18, data.length, true);
      v.setUint16(at + 22, name.length, true);
    };
    parts.push(record(30, (v) => { v.setUint32(0, 0x04034b50, true); common(v, 4); }), name, data);
    const at = offset;
    central.push(record(46, (v) => { v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); common(v, 6); v.setUint32(42, at, true); }), name);
    offset += 30 + name.length + data.length;
  }
  const count = Object.keys(files).length;
  const size = central.reduce((n, p) => n + p.length, 0);
  const end = record(22, (v) => {
    v.setUint32(0, 0x06054b50, true);
    v.setUint16(8, count, true);
    v.setUint16(10, count, true);
    v.setUint32(12, size, true);
    v.setUint32(16, offset, true);
  });
  const out = new Uint8Array(offset + size + 22);
  let at = 0;
  for (const p of [...parts, ...central, end]) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

// ---------- Reading ----------
/** True when the bytes start like a ZIP ("PK"), which every .xlsx does. */
export function isXlsx(bytes) {
  return bytes[0] === 0x50 && bytes[1] === 0x4b;
}

/** Path → function giving the file's text. Throws on a damaged ZIP. */
function unzip(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("not a zip");
  const files = new Map();
  const budget = { left: MAX_UNPACKED };
  let at = v.getUint32(end + 16, true);
  for (let i = v.getUint16(end + 10, true); i > 0; i--) {
    if (v.getUint32(at, true) !== 0x02014b50) throw new Error("bad zip");
    const method = v.getUint16(at + 10, true);
    const size = v.getUint32(at + 20, true);
    const nameLength = v.getUint16(at + 28, true);
    const local = v.getUint32(at + 42, true);
    files.set(decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength)), () => {
      const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      return unpack(bytes.subarray(start, start + size), method, budget);
    });
    at += 46 + nameLength + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  return files;
}

async function unpack(data, method, budget) {
  if (method === 0) return decoder.decode(data);
  if (method !== 8) throw new Error("unknown compression");
  const reader = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const text = new TextDecoder();
  let out = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return out + text.decode();
    budget.left -= value.length;
    if (budget.left < 0) {
      await reader.cancel();
      throw new Error("too large");
    }
    out += text.decode(value, { stream: true });
  }
}

/** Longest text accepted in one tag. Excel stops at 32767 characters, so no real file comes near. */
const MAX_TEXT = 1024 * 1024;

function unescapeXml(s) {
  if (s.length > MAX_TEXT) throw new Error("too large");
  return s.replace(/&(?:#x([\da-f]+)|#(\d+)|(amp|lt|gt|quot|apos));/gi, (m, hex, dec, name) =>
    name ? { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[name.toLowerCase()] : String.fromCodePoint(Math.min(parseInt(hex ?? dec, hex ? 16 : 10), 0x10ffff)));
}

// The patterns below never look past the next "<": a tag cannot contain one, and a search that goes on
// to the end of the file from every "<row" turns a tiny crafted file into hours of work.
const tags = (name) => [new RegExp(`<(?:\\w+:)?${name}(?=[\\s/>])([^<>]*)>`, "g"), new RegExp(`</(?:\\w+:)?${name}>`, "g")];
const ROW = tags("row");
const CELL = tags("c");
const ITEM = tags("si");

/** Each element as [attributes, content], in one pass. Throws when one is never closed: the file is damaged. */
function* elements(text, [open, close]) {
  open.lastIndex = 0;
  for (let start; (start = open.exec(text)); ) {
    const from = open.lastIndex;
    if (start[1].endsWith("/")) yield [start[1], ""];
    else {
      close.lastIndex = from;
      const end = close.exec(text);
      if (!end) throw new Error("unclosed tag");
      open.lastIndex = close.lastIndex;
      yield [start[1], text.slice(from, end.index)];
    }
  }
}

/** The text of a string item: its <t> parts joined, without phonetic hints (<rPh>). */
function itemText(s) {
  let out = "";
  let hint = false;
  for (const [, end, name, attrs, text] of s.matchAll(/<(\/?)(?:\w+:)?(rPh|t)(?=[\s/>])([^<>]*)>([^<]*)/g)) {
    if (name === "rPh") hint = !end && !attrs.endsWith("/");
    else if (!end && !hint && !attrs.endsWith("/")) out += unescapeXml(text);
  }
  return out;
}

/** An Excel date → "YYYY-MM". */
const monthOfSerial = (n) => new Date(EPOCH + Math.floor(n) * DAY).toISOString().slice(0, 7);

/**
 * The first sheet as rows of cells: numbers, text, or "" when empty. In the first column a number
 * is a date (Excel turns a typed "2026-07" into one), given back as "YYYY-MM".
 * @param {Uint8Array} bytes
 * @returns {Promise<{ cells: (string|number)[], line: number }[]>}
 * @throws {Error} when it is not a readable .xlsx
 */
export async function readXlsx(bytes) {
  const files = unzip(bytes);
  const text = async (path) => (files.has(path) ? files.get(path)() : "");
  const book = await text("xl/workbook.xml");
  const id = /<(?:\w+:)?sheet\s[^<>]*?r:id="([^"]+)"/.exec(book)?.[1];
  const link = [...(await text("xl/_rels/workbook.xml.rels")).matchAll(/<(?:\w+:)?Relationship\s[^<>]*>/g)].map((m) => m[0]).find((r) => r.includes(`Id="${id}"`));
  const target = /Target="([^"]+)"/.exec(link ?? "")?.[1] ?? "worksheets/sheet1.xml";
  const sheet = await text(target.startsWith("/") ? target.slice(1) : `xl/${target}`);
  if (!sheet) throw new Error("no sheet");
  const strings = Array.from(elements(await text("xl/sharedStrings.xml"), ITEM), ([, item]) => item && itemText(item));
  const shift = /date1904="(1|true)"/.test(book) ? 1462 : 0; // files from old Macs count from 1904

  // What the rows may take in memory. A few bytes of XML can ask for much more: a cell in column ZZZ
  // needs 18277 empty ones before it, and thousands of cells can point to the same long text.
  let left = MAX_UNPACKED;
  const rows = [];
  for (const [attrs, inner] of elements(sheet, ROW)) {
    const line = Number(/\br="(\d+)"/.exec(attrs)?.[1] ?? rows.length + 1);
    const cells = [];
    let next = 0;
    for (const [a, content] of elements(inner, CELL)) {
      const letters = /\br="([A-Z]{1,3})\d+"/.exec(a)?.[1];
      const col = letters ? [...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1 : next;
      next = Math.max(next, col + 1);
      if (content === "") continue;
      const kind = /\bt="(\w+)"/.exec(a)?.[1] ?? "n";
      const raw = unescapeXml(/<(?:\w+:)?v(?:\s[^<>]*)?>([^<]*)</.exec(content)?.[1] ?? "");
      let value = raw;
      if (kind === "s") value = strings[Number(raw)] ?? "";
      else if (kind === "inlineStr") value = itemText(content);
      else if (kind === "n" && raw !== "") value = Number(raw);
      if (col === 0 && typeof value === "number" && value >= 61 && value < 2958466) value = monthOfSerial(value + shift);
      if (value === "") continue;
      left -= Math.max(0, col + 1 - cells.length) * 8 + (value.length ?? 0);
      if (left < 0) throw new Error("too large");
      while (cells.length < col) cells.push("");
      cells[col] = value;
    }
    if (cells.some((c) => String(c).trim() !== "")) rows.push({ cells, line });
  }
  return rows;
}
