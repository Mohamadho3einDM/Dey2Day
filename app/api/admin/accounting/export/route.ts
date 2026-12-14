import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { buildPdfTable } from "@/lib/accounting/export-pdf";
import type { Permission } from "@/lib/permissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ExportBody {
  kind?: string;
  title?: string;
  columns?: { key: string; label: string; width?: number }[];
  rows?: Record<string, unknown>[];
}

const MAX_ROWS = 5000;
const MAX_COLUMNS = 40;

/**
 * Makes a Persian PDF table on the server.
 * The client sends only the rows and columns it shows; the font file and
 * the PDF writer stay on the server, so the browser bundle stays small.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as ExportBody | null;
  if (!body || !Array.isArray(body.columns) || !Array.isArray(body.rows)) {
    return NextResponse.json({ error: "داده‌های ارسالی معتبر نیست." }, { status: 400 });
  }

  const permission: Permission =
    body.kind === "invoices" ? "invoices" : body.kind === "cards" ? "cards" : "expenses";
  const access = await guard(permission);
  if (!access.ok) return access.response;

  const columns = body.columns.slice(0, MAX_COLUMNS).map((column) => ({
    key: String(column.key).slice(0, 60),
    label: String(column.label).slice(0, 80),
    width: typeof column.width === "number" && column.width > 0 ? column.width : 1,
    text: (row: unknown) => {
      const value = (row as Record<string, unknown>)[String(column.key)];
      return typeof value === "string" ? value : value == null ? "" : String(value);
    },
    raw: (row: unknown) => {
      const value = (row as Record<string, unknown>)[String(column.key)];
      return typeof value === "number" ? value : value == null ? "" : String(value);
    },
  }));

  if (!columns.length) {
    return NextResponse.json({ error: "حداقل یک ستون انتخاب کنید." }, { status: 400 });
  }

  const rows = body.rows.slice(0, MAX_ROWS).map((row) =>
    Object.fromEntries(
      columns.map((column) => {
        const value = row[column.key];
        return [column.key, typeof value === "string" ? value : value == null ? "" : String(value)];
      }),
    ),
  );

  const title = String(body.title ?? "").slice(0, 120) || "خروجی";
  const pdf = await buildPdfTable({ title, columns: columns as never, rows });

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="export.pdf"`,
      "cache-control": "no-store",
    },
  });
}
