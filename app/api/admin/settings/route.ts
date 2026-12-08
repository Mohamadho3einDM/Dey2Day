import { NextResponse } from "next/server";
import { isAuthenticated } from "@/lib/auth";
import { getSettings, saveSettings } from "@/lib/settings";
import { validateSettings } from "@/lib/site-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function guard() {
  if (await isAuthenticated()) return null;
  return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 });
}

export async function GET() {
  const denied = await guard();
  if (denied) return denied;

  return NextResponse.json(
    { settings: await getSettings() },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function PUT(request: Request) {
  const denied = await guard();
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const parsed = validateSettings(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    await saveSettings(parsed.value);
    return NextResponse.json(
      { settings: parsed.value },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    console.error("saveSettings failed", error);
    return NextResponse.json({ error: "ذخیرهٔ تنظیمات ناموفق بود." }, { status: 500 });
  }
}
