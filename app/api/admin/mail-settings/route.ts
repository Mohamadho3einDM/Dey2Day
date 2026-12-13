import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { getEmailSettings, saveEmailSettings, type EmailSettings } from "@/lib/email-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Only the site owner (panel-password account) edits mail settings. */
async function guardOwner() {
  const access = await guard();
  if (!access.ok) return access.response;
  if (access.session.role !== "owner" || access.session.userId !== null) {
    return NextResponse.json({ error: "برای این کار دسترسی ندارید." }, { status: 403 });
  }
  return null;
}

export async function GET() {
  const denied = await guardOwner();
  if (denied) return denied;
  const settings = await getEmailSettings();
  // Never echo the mailbox password back to the browser.
  return NextResponse.json(
    {
      host: settings.host,
      port: settings.port,
      user: settings.user,
      from: settings.from,
      ownerEmail: settings.ownerEmail,
      hasPassword: Boolean(settings.password),
      configured: Boolean(settings.user && settings.password),
    },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const denied = await guardOwner();
  if (denied) return denied;

  const body = (await request.json().catch(() => null)) as Partial<EmailSettings> | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "داده‌های ارسالی معتبر نیست." }, { status: 400 });
  }
  try {
    await saveEmailSettings(body);
  } catch (error) {
    console.error("saveEmailSettings failed", error);
    return NextResponse.json({ error: "ذخیرهٔ تنظیمات ایمیل ناموفق بود." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
