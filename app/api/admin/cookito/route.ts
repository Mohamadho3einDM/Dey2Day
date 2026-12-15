import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { deleteCookieEntry, listCookieEntries, setCookieEntryRead } from "@/lib/cookito";

/** «کوکیتو» draw entries. Managers (owner) and staff with the cookito permission may read them. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** List newest first. */
export async function GET() {
  const access = await guard("cookito");
  if (!access.ok) return access.response;
  const entries = await listCookieEntries(1000);
  return NextResponse.json({ entries }, { headers: { "cache-control": "no-store" } });
}

/** Mark one entry read/unread, or delete it when action=delete. */
export async function PATCH(request: Request) {
  const access = await guard("cookito");
  if (!access.ok) return access.response;

  let body: { id?: string; isRead?: boolean; action?: string } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "درخواست درست نیست." },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }
  const id = typeof body.id === "string" ? body.id : "";
  if (!id) {
    return NextResponse.json(
      { error: "ثبت پیدا نشد." },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }

  const changed =
    body.action === "delete"
      ? await deleteCookieEntry(id)
      : await setCookieEntryRead(id, body.isRead !== false);
  if (!changed) {
    return NextResponse.json(
      { error: "ثبت پیدا نشد." },
      { status: 404, headers: { "cache-control": "no-store" } },
    );
  }
  return NextResponse.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}
