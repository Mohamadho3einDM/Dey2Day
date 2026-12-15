import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import {
  cleanCookieEntryInput,
  createCookieEntry,
  currentDrawId,
  getCookitoConfig,
  phoneAlreadyEntered,
  recentCookieCount,
} from "@/lib/cookito";
import { resolveLocale, t } from "@/lib/i18n";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function ipHash(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const realIp = request.headers.get("x-real-ip")?.trim() ?? "";
  const raw = forwarded || realIp;
  if (!raw) return "";
  return createHash("sha256").update(raw).digest("hex").slice(0, 64);
}

/** Public: a visitor submits their custom cookie for the draw. */
export async function POST(request: Request) {
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: t("fa", "cookito.apiInvalid") },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: t("fa", "cookito.apiInvalid") },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }

  const locale = resolveLocale((body as Record<string, unknown>).locale);

  const cookitoConfig = await getCookitoConfig();
  const input = cleanCookieEntryInput(body as Record<string, unknown>, cookitoConfig);
  if (!input) {
    return NextResponse.json(
      { error: t(locale, "cookito.apiInvalid") },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }

  const drawId = await currentDrawId();
  if (await phoneAlreadyEntered(input.phone, drawId)) {
    return NextResponse.json(
      { error: t(locale, "cookito.apiDuplicate") },
      { status: 409, headers: { "cache-control": "no-store" } },
    );
  }

  const hash = ipHash(request);
  if (hash) {
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const recent = await recentCookieCount(hash, since);
    if (recent >= 5) {
      return NextResponse.json(
        { error: t(locale, "cookito.apiRateLimited") },
        { status: 429, headers: { "cache-control": "no-store" } },
      );
    }
  }

  await createCookieEntry(input, hash, drawId, cookitoConfig);
  return NextResponse.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}
