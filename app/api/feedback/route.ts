import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { cleanFeedbackInput, createFeedback, recentFeedbackCount } from "@/lib/feedback";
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

/** Public: a visitor leaves a comment, complaint or suggestion. */
export async function POST(request: Request) {
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: t("fa", "feedback.messageRequired") },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: t("fa", "feedback.messageRequired") },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }

  const locale = resolveLocale((body as Record<string, unknown>).locale);

  const input = cleanFeedbackInput(body as Record<string, unknown>);
  if (!input) {
    return NextResponse.json(
      { error: t(locale, "feedback.messageRequired") },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }

  const hash = ipHash(request);
  if (hash) {
    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const recent = await recentFeedbackCount(hash, since);
    if (recent >= 5) {
      return NextResponse.json(
        { error: t(locale, "feedback.rateLimited") },
        { status: 429, headers: { "cache-control": "no-store" } },
      );
    }
  }

  await createFeedback(input, hash);
  return NextResponse.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}
