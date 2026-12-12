import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ExportColumn } from "./export-columns";

/**
 * Minimal RTL PDF writer for Persian tables.
 *
 * Persian letters take different shapes by their neighbours, and a reader
 * shows a word right-to-left. So text is first shaped: each letter becomes
 * its isolated, initial, medial or final presentation form, words become
 * visual order, then the embedded Vazirmatn font draws them. Glyph widths
 * come from the font itself, so every line is also measured before it is
 * placed. Numbers stay in Latin digits; Persian digits are converted to
 * Latin first so amounts read left-to-right.
 * A ZWNJ (نیم‌فاصله) is a visual break, not a deleted character: it keeps
 * its gap and stops the joining, or «می‌خواهم» would join into «میخواهم».
 */

type Font = {
  buffer: Buffer;
  unitsPerEm: number;
  advances: Float64Array;
  glyphOf: (codePoint: number) => number;
};

function u16(buf: Buffer, offset: number): number {
  return buf.readUInt16BE(offset);
}

function u32(buf: Buffer, offset: number): number {
  return buf.readUInt32BE(offset);
}

function loadFont(buffer: Buffer): Font {
  const numTables = u16(buffer, 4);
  const tables: Record<string, { offset: number; length: number }> = {};
  for (let i = 0; i < numTables; i += 1) {
    const offset = 12 + i * 16;
    const tag = buffer.toString("ascii", offset, offset + 4);
    tables[tag] = { offset: u32(buffer, offset + 8), length: u32(buffer, offset + 12) };
  }

  const unitsPerEm = u16(buffer, tables.head.offset + 18);
  const numGlyphs = u16(buffer, tables.maxp.offset + 4);
  const numHMetrics = u16(buffer, tables.hhea.offset + 34);
  const advances = new Float64Array(numGlyphs);
  for (let i = 0; i < numGlyphs; i += 1) {
    const metric = Math.min(i, numHMetrics - 1);
    advances[i] = u16(buffer, tables.hmtx.offset + metric * 4);
  }
  const defaultAdvance = numHMetrics > 0 ? advances[numHMetrics - 1] : unitsPerEm / 2;

  const cmapOffset = tables.cmap.offset;
  const subCount = u16(buffer, cmapOffset + 2);
  const subtables: number[] = [];
  for (let i = 0; i < subCount; i += 1) {
    const entry = cmapOffset + 4 + i * 8;
    subtables.push(cmapOffset + u32(buffer, entry + 4));
  }

  const glyph12 = (offset: number, cp: number): number => {
    const groups = u32(buffer, offset + 12);
    let lo = 0;
    let hi = groups - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      const group = offset + 16 + mid * 12;
      const start = u32(buffer, group);
      const end = u32(buffer, group + 4);
      if (cp < start) hi = mid - 1;
      else if (cp > end) lo = mid + 1;
      else return u32(buffer, group + 8) + (cp - start);
    }
    return 0;
  };

  const glyph4 = (offset: number, cp: number): number => {
    const segCount = u16(buffer, offset + 6) / 2;
    const endOffset = offset + 14;
    const startOffset = endOffset + 2 * segCount + 2;
    const idDeltaOffset = startOffset + 2 * segCount;
    const idRangeOffset = idDeltaOffset + 2 * segCount;
    for (let i = 0; i < segCount; i += 1) {
      const end = u16(buffer, endOffset + 2 * i);
      const start = u16(buffer, startOffset + 2 * i);
      if (cp < start || cp > end) continue;
      const range = u16(buffer, idRangeOffset + 2 * i);
      if (!range) {
        const delta = u16(buffer, idDeltaOffset + 2 * i);
        return (cp + delta) & 0xffff;
      }
      const delta = (() => { const v = u16(buffer, idDeltaOffset + 2 * i); return v >= 0x8000 ? v - 0x10000 : v; })();
      const glyphIndex = idRangeOffset + 2 * i + range + 2 * (cp - start);
      const glyphId = u16(buffer, glyphIndex);
      return glyphId ? (glyphId + delta) & 0xffff : 0;
    }
    return 0;
  };

  const glyphOf = (cp: number): number => {
    for (const offset of subtables) {
      if (u16(buffer, offset) === 12) {
        const glyph = glyph12(offset, cp);
        if (glyph) return glyph;
      }
    }
    for (const offset of subtables) {
      if (u16(buffer, offset) === 4) {
        const glyph = glyph4(offset, cp);
        if (glyph) return glyph;
      }
    }
    return 0;
  };

  return { buffer, unitsPerEm, advances, glyphOf };
}

/** Width of a shaped string in PDF points at the given size. */
function textWidth(font: Font, shaped: string, size: number): number {
  let width = 0;
  for (const ch of shaped) {
    const glyph = font.glyphOf(ch.codePointAt(0)!);
    width += (glyph ? font.advances[glyph] : font.unitsPerEm / 2) * (size / font.unitsPerEm);
  }
  return width;
}

// Presentation forms: [isolated, final, initial, medial]
const FORMS: Record<string, [number, number, number, number]> = {
  "ا": [0x0627, 0xFE8E, 0xFE8D, 0xFE8E], "آ": [0x0622, 0xFE82, 0xFE81, 0xFE82],
  "أ": [0x0623, 0xFE84, 0xFE83, 0xFE84], "إ": [0x0625, 0xFE88, 0xFE87, 0xFE88],
  "ب": [0x0628, 0xFE90, 0xFE91, 0xFE92], "پ": [0x067E, 0xFB58, 0xFB59, 0xFB56],
  "ت": [0x062A, 0xFE94, 0xFE95, 0xFE96], "ث": [0x062B, 0xFE98, 0xFE99, 0xFE9A],
  "ج": [0x062C, 0xFE9E, 0xFE9F, 0xFEA0], "چ": [0x0686, 0xFB7C, 0xFB7D, 0xFB7B],
  "ح": [0x062D, 0xFEA2, 0xFEA3, 0xFEA4], "خ": [0x062E, 0xFEA6, 0xFEA7, 0xFEA8],
  "د": [0x062F, 0xFEA9, 0xFEAA, 0xFEA9], "ذ": [0x0630, 0xFEAB, 0xFEAC, 0xFEAB],
  "ر": [0x0631, 0xFEAD, 0xFEAE, 0xFEAD], "ز": [0x0632, 0xFEAF, 0xFEB0, 0xFEAF],
  "ژ": [0x0698, 0xFBAC, 0xFBAD, 0xFBAC], "س": [0x0633, 0xFEB2, 0xFEB3, 0xFEB4],
  "ش": [0x0634, 0xFEB6, 0xFEB7, 0xFEB8], "ص": [0x0635, 0xFEBA, 0xFEBB, 0xFEBC],
  "ض": [0x0636, 0xFEBE, 0xFEBF, 0xFEC0], "ط": [0x0637, 0xFEC2, 0xFEC3, 0xFEC4],
  "ظ": [0x0638, 0xFEC6, 0xFEC7, 0xFEC8], "ع": [0x0639, 0xFECA, 0xFECB, 0xFECC],
  "غ": [0x063A, 0xFECE, 0xFECF, 0xFED0], "ف": [0x0641, 0xFED2, 0xFED3, 0xFED4],
  "ق": [0x0642, 0xFED6, 0xFED7, 0xFED8], "ک": [0x06A9, 0xFB8E, 0xFB8F, 0xFB90],
  "گ": [0x06AF, 0xFB93, 0xFB94, 0xFB92], "ل": [0x0644, 0xFEDA, 0xFEDB, 0xFEDC],
  "م": [0x0645, 0xFEE2, 0xFEE3, 0xFEE4], "ن": [0x0646, 0xFEE6, 0xFEE7, 0xFEE8],
  "ه": [0x0647, 0xFEEA, 0xFEEB, 0xFEEC], "و": [0x0648, 0xFEED, 0xFEEE, 0xFEED],
  "ی": [0x06CC, 0xFBF9, 0xFBFA, 0xFBFB], "ؤ": [0x0624, 0xFE86, 0xFE85, 0xFE86],
  "ة": [0x0629, 0xFE94, 0xFE93, 0xFE94], "ى": [0x0649, 0xFEF0, 0xFEF1, 0xFEF0],
  "ء": [0x0621, 0x0621, 0x0621, 0x0621],
};

// Letters that never join to the letter after them.
const NO_JOIN_AFTER = new Set(["ا", "آ", "أ", "إ", "د", "ذ", "ر", "ز", "ژ", "و", "ؤ", "ة", "ى", "ء"]);

/** Shapes one logical Persian string into visual-order presentation forms. */
function shapeArabic(input: string): string {
  const chars = [...input.replace(/‌/g, " ")];
  const isArabic = (ch: string) => Boolean(FORMS[ch]) || /[\u0600-\u06FF]/.test(ch);
  const isLatinStart = (ch: string) => /[A-Za-z0-9]/.test(ch);
  const isLatinJoiner = (ch: string) => ".,:/%-·\u066C\u066B".includes(ch);

  type Token = { kind: "arabic" | "latin" | "other"; text: string };
  const tokens: Token[] = [];
  for (let i = 0; i < chars.length; ) {
    const ch = chars[i];
    if (isArabic(ch)) {
      let j = i;
      while (j < chars.length && isArabic(chars[j])) j += 1;
      const run = chars.slice(i, j);
      const shapedRun = run.map((c, k) => {
        const forms = FORMS[c];
        if (!forms) return c;
        const prev = run[k - 1];
        const next = run[k + 1];
        const joinsPrev = Boolean(prev && FORMS[prev] && !NO_JOIN_AFTER.has(prev));
        const joinsNext = Boolean(next && FORMS[next]);
        let cp: number;
        if (joinsPrev && joinsNext) cp = forms[3];
        else if (joinsPrev) cp = forms[1];
        else if (joinsNext) cp = forms[2];
        else cp = forms[0];
        return String.fromCodePoint(cp);
      });
      tokens.push({ kind: "arabic", text: shapedRun.reverse().join("") });
      i = j;
    } else if (isLatinStart(ch)) {
      let j = i + 1;
      while (j < chars.length) {
        if (isLatinStart(chars[j])) { j += 1; continue; }
        if (isLatinJoiner(chars[j]) && j + 1 < chars.length && isLatinStart(chars[j + 1])) { j += 1; continue; }
        break;
      }
      tokens.push({ kind: "latin", text: chars.slice(i, j).join("") });
      i = j;
    } else {
      const swap: Record<string, string> = { "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{" };
      tokens.push({ kind: "other", text: swap[ch] ?? ch });
      i += 1;
    }
  }
  return tokens.reverse().map((t) => t.text).join("");
}

/** Latin digits keep numbers readable; Persian digits become Latin. */
function normalizeDigits(text: string): string {
  return text
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

interface LoadedFonts {
  regular: Font;
  bold: Font;
}

let fontsPromise: Promise<LoadedFonts> | null = null;

function loadFonts(): Promise<LoadedFonts> {
  if (!fontsPromise) {
    const dir = join(process.cwd(), "public", "fonts");
    fontsPromise = Promise.all([
      readFile(join(dir, "Vazirmatn-Regular.ttf")),
      readFile(join(dir, "Vazirmatn-Bold.ttf")),
    ]).then(([regular, bold]) => ({ regular: loadFont(regular), bold: loadFont(bold) }));
  }
  return fontsPromise;
}

function textOp(
  font: Font,
  fontName: string,
  logical: string,
  rightEdge: number,
  y: number,
  size: number,
): string {
  const shaped = shapeArabic(normalizeDigits(logical));
  const glyphs = [...shaped].map((ch) => font.glyphOf(ch.codePointAt(0)!));
  const width = glyphs.reduce((sum, glyph) => sum + ((glyph ? font.advances[glyph] : font.unitsPerEm / 2) * (size / font.unitsPerEm)), 0);
  const x = Math.max(0, rightEdge - width);
  const hex = glyphs.map((glyph) => glyph.toString(16).padStart(4, "0")).join("");
  return `BT /${fontName} ${size} Tf ${x.toFixed(1)} ${y.toFixed(1)} Td <${hex}> Tj ET\n`;
}

/** Greedy word wrap on the logical text, measured with the real font. */
function wrapLines(font: Font, logical: string, size: number, maxWidth: number): string[] {
  const words = logical.split(/\s+/).filter(Boolean);
  if (!words.length) return [""];
  const lines: string[] = [];
  let line = words[0];
  for (const word of words.slice(1)) {
    const candidate = `${line} ${word}`;
    if (textWidth(font, shapeArabic(normalizeDigits(candidate)), size) <= maxWidth) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
  }
  lines.push(line);
  return lines;
}

export interface PdfTableOptions {
  title: string;
  subtitle?: string;
  columns: ExportColumn<unknown>[];
  rows: Record<string, string>[];
}

/** Builds an A4 landscape PDF table with Persian text, right-aligned. */
export async function buildPdfTable(options: PdfTableOptions): Promise<Buffer> {
  const { title, subtitle, columns, rows } = options;
  const fonts = await loadFonts();

  const pageW = 841.89;
  const pageH = 595.28;
  const margin = 36;
  const usable = pageW - margin * 2;
  const totalWidth = columns.reduce((sum, c) => sum + c.width, 0) || 1;
  const colW = columns.map((c) => (c.width / totalWidth) * usable);
  const rightEdges: number[] = [];
  {
    let x = pageW - margin;
    for (const w of colW) {
      rightEdges.push(x);
      x -= w;
    }
  }

  const headerH = 30;
  const lineH = 12.5;
  const bodySize = 8.5;
  const bottom = margin;

  const pages: string[] = [];
  let content = "";
  let y = pageH - margin;

  content += textOp(fonts.bold, "F2", title, pageW - margin, y - 16, 15);
  y -= 32;
  if (subtitle) {
    content += textOp(fonts.regular, "F1", subtitle, pageW - margin, y - 12, 9.5);
    y -= 18;
  }
  y -= 6;

  const drawHeader = () => {
    const hy = y - headerH;
    content += `q 0.45 0.07 0.27 rg ${margin} ${hy.toFixed(1)} ${usable.toFixed(1)} ${headerH} re f Q\n`;
    columns.forEach((column, i) => {
      content += textOp(fonts.bold, "F2", column.label, rightEdges[i] - 7, hy + 10, 9);
    });
    y = hy;
  };

  drawHeader();

  rows.forEach((row, rowIndex) => {
    const cells = columns.map((column, i) => ({
      i,
      lines: wrapLines(fonts.regular, String(row[column.key] ?? ""), bodySize, colW[i] - 14),
    }));
    const maxLines = Math.max(1, ...cells.map((c) => c.lines.length));
    const rowH = Math.max(19, maxLines * lineH + 6);
    if (y - rowH < bottom + 14) {
      pages.push(content);
      content = "";
      y = pageH - margin;
      drawHeader();
    }
    if (rowIndex % 2 === 1) {
      content += `q 0.97 0.95 0.98 rg ${margin} ${(y - rowH).toFixed(1)} ${usable.toFixed(1)} ${rowH.toFixed(1)} re f Q\n`;
    }
    for (const cell of cells) {
      cell.lines.forEach((line, li) => {
        content += textOp(
          fonts.regular,
          "F1",
          line,
          rightEdges[cell.i] - 7,
          y - 14 - li * lineH,
          bodySize,
        );
      });
    }
    y -= rowH;
  });

  if (rows.length === 0) {
    content += textOp(fonts.regular, "F1", "داده‌ای برای نمایش وجود ندارد.", pageW - margin, y - 20, 11);
  }
  pages.push(content);
  const pageCount = pages.length;

  const objects: { id: number; body: Buffer }[] = [];
  let nextId = 1;
  const add = (body: Buffer | string = ""): number => {
    const id = nextId;
    nextId += 1;
    objects.push({
      id,
      body: typeof body === "string" ? Buffer.from(body, "latin1") : body,
    });
    return id;
  };
  const set = (id: number, body: Buffer | string) => {
    objects[id - 1].body =
      typeof body === "string" ? Buffer.from(body, "latin1") : body;
  };
  const stream = (data: Buffer, dict: string) =>
    Buffer.concat([
      Buffer.from(`<< ${dict} /Length ${data.length} >>\nstream\n`, "latin1"),
      data,
      Buffer.from("\nendstream", "latin1"),
    ]);

  const fontRegularId = add();
  const fontBoldId = add();
  const fontFileRegularId = add();
  const fontFileBoldId = add();
  const fontDescRegularId = add();
  const fontDescBoldId = add();
  const pageIds: number[] = [];
  const contentIds: number[] = [];
  for (const page of pages) {
    contentIds.push(add(stream(Buffer.from(page, "latin1"), "")));
    pageIds.push(add());
  }
  const pagesId = add();

  const descDict = (fileId: number, name: string) =>
    `<< /Type /FontDescriptor /FontName /${name} /Flags 4 /FontBBox [0 -200 1000 900] ` +
    `/Ascent 900 /Descent -250 /CapHeight 700 /StemV 80 /FontFile2 ${fileId} 0 R >>`;

  const toUnicodeStream = (numGlyphs: number): Buffer => {
    const lines: string[] = [
      "/CIDInit /ProcSet findresource begin",
      "12 dict begin",
      "begincmap",
      "/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def",
      "/CMapName /Adobe-Identity-UCS def",
      "/CMapType 2 def",
      "1 begincodespacerange",
      "<0000> <FFFF>",
      "endcodespacerange",
    ];
    const chunk = 100;
    for (let start = 0; start < numGlyphs; start += chunk) {
      const end = Math.min(numGlyphs, start + chunk);
      lines.push(`${end - start} beginbfchar`);
      for (let i = start; i < end; i += 1) {
        lines.push(`<${i.toString(16).padStart(4, "0")}> <${i.toString(16).padStart(4, "0")}>`);
      }
      lines.push("endbfchar");
    }
    lines.push("endcmap", "CMapName currentdict /CMap defineresource pop", "end", "end");
    return Buffer.from(lines.join("\n"), "latin1");
  };

  const toUnicodeRegularId = add();
  const toUnicodeBoldId = add();
  set(toUnicodeRegularId, stream(toUnicodeStream(fonts.regular.advances.length), ""));
  set(toUnicodeBoldId, stream(toUnicodeStream(fonts.bold.advances.length), ""));

  const widthsOf = (font: Font): number[] =>
    Array.from({ length: font.advances.length }, (_, i) =>
      Math.round((font.advances[i] / font.unitsPerEm) * 1000),
    );

  const fontDict = (descId: number, name: string, font: Font, toUnicodeId: number) => {
    const widths = widthsOf(font);
    const w = widths.map((width, i) => `${i} [${width}]`).join(" ");
    return `<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${descId} 0 R /CIDToGIDMap /Identity /DW 1000 /W [${w}] >>] /ToUnicode ${toUnicodeId} 0 R >>`;
  };

  set(fontFileRegularId, stream(fonts.regular.buffer, `/Length1 ${fonts.regular.buffer.length}`));
  set(fontFileBoldId, stream(fonts.bold.buffer, `/Length1 ${fonts.bold.buffer.length}`));
  set(fontDescRegularId, descDict(fontFileRegularId, "Vazirmatn"));
  set(fontDescBoldId, descDict(fontFileBoldId, "Vazirmatn-Bold"));
  set(fontRegularId, fontDict(fontDescRegularId, "Vazirmatn", fonts.regular, toUnicodeRegularId));
  set(fontBoldId, fontDict(fontDescBoldId, "Vazirmatn-Bold", fonts.bold, toUnicodeBoldId));

  pageIds.forEach((pid, i) => {
    set(
      pid,
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${pageW} ${pageH}] ` +
        `/Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> ` +
        `/Contents ${contentIds[i]} 0 R >>`,
    );
  });
  set(
    pagesId,
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageCount} >>`,
  );

  const catalogId = add(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);

  const chunks: Buffer[] = [Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n", "latin1")];
  const offsets: number[] = [];
  let pos = chunks[0].length;
  for (const obj of objects) {
    const header = Buffer.from(`${obj.id} 0 obj\n`, "latin1");
    const footer = Buffer.from("\nendobj\n", "latin1");
    offsets[obj.id] = pos;
    chunks.push(header, obj.body, footer);
    pos += header.length + obj.body.length + footer.length;
  }
  const xrefPos = pos;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  chunks.push(Buffer.from(xref, "latin1"));

  return Buffer.concat(chunks);
}
