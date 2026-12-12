
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Font as FontKitFont } from "fontkit";
import type { ExportColumn } from "./export-columns";

/**
 * Minimal RTL PDF writer for Persian tables.
 *
 * Text is shaped with fontkit (HarfBuzz). fontkit turns the logical
 * Persian string into real glyph ids in visual order, with joining,
 * ZWNJ breaks, and Latin runs kept readable. That removes the old
 * hand-made shaping, which mis-joined words («خرید» became broken).
 * Numbers stay in Latin digits; Persian digits are converted to Latin
 * first so amounts read left-to-right.
 */
interface PdfFont {
  fontkit: FontKitFont;
  buffer: Buffer;
}
interface LoadedFonts {
  regular: PdfFont;
  bold: PdfFont;
}

let fontsPromise: Promise<LoadedFonts> | null = null;

const FONT_DIR = join(process.cwd(), "public", "fonts");
function resolveFontPath(name: string): string { return join(FONT_DIR, name); }

type CreateFont = (buffer: Buffer | Uint8Array) => FontKitFont;
let createFontPromise: Promise<CreateFont> | null = null;
function getCreateFont(): Promise<CreateFont> {
  if (!createFontPromise) {
    createFontPromise = import("fontkit").then((m) => m.create as CreateFont);
  }
  return createFontPromise;
}

async function loadFont(path: string): Promise<PdfFont> {
  const create = await getCreateFont();
  const buffer = await readFile(resolveFontPath(path));
  // Pass a plain Uint8Array. A Node Buffer carries a URL-like path in
  // some fields; fontkit treats the first argument as a path and calls
  // readFileSync with it, which fails during page-data collection.
  return { fontkit: create(new Uint8Array(buffer) as unknown as Buffer), buffer };
}

function loadFonts(): Promise<LoadedFonts> {
  if (!fontsPromise) {
    fontsPromise = Promise.all([
      loadFont("Vazirmatn-Regular.ttf"),
      loadFont("Vazirmatn-Bold.ttf"),
    ]).then(([regular, bold]) => ({ regular, bold }));
  }
  return fontsPromise;
}

/** Latin digits keep numbers readable; Persian digits become Latin. */
function normalizeDigits(text: string): string {
  return text
    .replace(/[۰-۹]/g, (d) => String(d.codePointAt(0)! - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.codePointAt(0)! - 0x0660));
}

/**
 * HarfBuzz returns visual order for the whole line. That is right for
 * Arabic words, but it also reverses each Latin or number run inside
 * the line («PDF» came out as FDP, a card number backwards). Reverse
 * every Latin/number run back so it reads left-to-right on the page.
 */
function fixLatinRuns(font: PdfFont, glyphs: number[]): number[] {
  const isLatin = (gid: number): boolean => {
    let text = "";
    try {
      text = font.fontkit.stringsForGlyph(gid).join("");
    } catch {
      return false;
    }
    return /^[A-Za-z0-9]$/.test(text) || ".,:/%-\u066C\u066B".includes(text);
  };
  const out = [...glyphs];
  let start = -1;
  for (let i = 0; i <= out.length; i += 1) {
    const latin = i < out.length && isLatin(out[i]);
    if (latin && start < 0) start = i;
    if (!latin && start >= 0) {
      const segment = out.slice(start, i).reverse();
      out.splice(start, i - start, ...segment);
      start = -1;
    }
  }
  return out;
}

/** Glyph ids and total width (in font units) for one logical string. */
function shape(font: PdfFont, logical: string): { glyphs: number[]; widthUnits: number } {
  const run = font.fontkit.layout(normalizeDigits(logical));
  const glyphs = fixLatinRuns(font, run.glyphs.map((g) => g.id));
  const widthUnits = glyphs.reduce(
    (sum, gid) => sum + (font.fontkit.getGlyph(gid)?.advanceWidth ?? 0),
    0,
  );
  return { glyphs, widthUnits };
}

/** Width of a logical string in PDF points at the given size. */
function textWidth(font: PdfFont, logical: string, size: number): number {
  const { widthUnits } = shape(font, logical);
  return (widthUnits / font.fontkit.unitsPerEm) * size;
}

function textOp(
  font: PdfFont,
  fontName: string,
  logical: string,
  rightEdge: number,
  y: number,
  size: number,
): string {
  const { glyphs, widthUnits } = shape(font, logical);
  const width = (widthUnits / font.fontkit.unitsPerEm) * size;
  const x = Math.max(0, rightEdge - width);
  const hex = glyphs.map((g) => g.toString(16).padStart(4, "0")).join("");
  return `BT /${fontName} ${size} Tf ${x.toFixed(2)} ${y.toFixed(2)} Td <${hex}> Tj ET\n`;
}

/** Greedy word wrap on the logical text, measured with the real shaping. */
function wrapLines(font: PdfFont, logical: string, size: number, maxWidth: number): string[] {
  const words = logical.split(/\s+/).filter(Boolean);
  if (!words.length) return [""];
  const lines: string[] = [];
  let line = words[0];
  for (const word of words.slice(1)) {
    const candidate = `${line} ${word}`;
    if (textWidth(font, candidate, size) <= maxWidth) {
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
  set(toUnicodeRegularId, stream(toUnicodeStream(fonts.regular.fontkit.numGlyphs), ""));
  set(toUnicodeBoldId, stream(toUnicodeStream(fonts.bold.fontkit.numGlyphs), ""));

  const widthOf = (font: PdfFont, gid: number): number =>
    Math.round(((font.fontkit.getGlyph(gid)?.advanceWidth ?? font.fontkit.unitsPerEm / 2) / font.fontkit.unitsPerEm) * 1000);

  const fontDict = (descId: number, name: string, font: PdfFont, toUnicodeId: number) => {
    const n = font.fontkit.numGlyphs;
    const segments: string[] = [];
    let start = 0;
    let prev = widthOf(font, 0);
    for (let i = 1; i <= n; i += 1) {
      const w = i < n ? widthOf(font, i) : -1;
      if (w !== prev) {
        segments.push(`${start} ${i - 1} ${prev}`);
        start = i;
        prev = w;
      }
    }
    const wArray = segments.join(" ");
    return `<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ${descId} 0 R /CIDToGIDMap /Identity /DW 1000 /W [${wArray}] >>] /ToUnicode ${toUnicodeId} 0 R >>`;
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
