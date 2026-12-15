import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import {
  deleteCookieEntry,
  getCookitoConfig,
  listCookieDraws,
  listCookieEntries,
  runCookieDraw,
  saveCookitoConfig,
  setCookieEntryRead,
} from "@/lib/cookito";
import { normalizeCookitoConfig } from "@/lib/cookito-config";

/** «کوکیتو» draw entries. Managers (owner) and staff with the cookito permission may read them. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** List newest first, with finished draws. */
export async function GET() {
  const access = await guard("cookito");
  if (!access.ok) return access.response;
  const [entries, draws, config] = await Promise.all([
    listCookieEntries(1000),
    listCookieDraws(20),
    getCookitoConfig(),
  ]);
  return NextResponse.json(
    { entries, draws, config },
    { headers: { "cache-control": "no-store" } },
  );
}

/** Saves the cookito builder settings: max toppings and the topping list. */
export async function PUT(request: Request) {
  const access = await guard("cookito");
  if (!access.ok) return access.response;

  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "درخواست درست نیست." },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }
  const parsed = normalizeCookitoConfig(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400, headers: { "cache-control": "no-store" } });
  }
  try {
    await saveCookitoConfig(parsed.value);
  } catch {
    return NextResponse.json(
      { error: "ذخیرهٔ تنظیمات کوکیتو ناموفق بود." },
      { status: 500, headers: { "cache-control": "no-store" } },
    );
  }
  return NextResponse.json(
    { ok: true, config: parsed.value },
    { headers: { "cache-control": "no-store" } },
  );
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

/** Picks one random winner, saves it, and resets the list for the next draw. */
export async function POST() {
  const access = await guard("cookito");
  if (!access.ok) return access.response;
  const result = await runCookieDraw();
  if (!result) {
    return NextResponse.json(
      { error: "ثبتی برای قرعه‌کشی نیست." },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }
  return NextResponse.json(
    { ok: true, draw: result },
    { headers: { "cache-control": "no-store" } },
  );
}
