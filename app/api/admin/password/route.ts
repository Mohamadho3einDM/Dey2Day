import { NextResponse } from "next/server";
import { checkPassword, getSession } from "@/lib/auth";
import { savePassword } from "@/lib/admin-password";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIN_PASSWORD_LENGTH = 8;

interface Body {
  currentPassword?: unknown;
  newPassword?: unknown;
  confirmPassword?: unknown;
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "دسترسی غیرمجاز." }, { status: 401 });
  }
  if (session.role !== "owner") {
    return NextResponse.json({ error: "برای این کار دسترسی ندارید." }, { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as Body | null;
  const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";
  const confirmPassword = typeof body?.confirmPassword === "string" ? body.confirmPassword : "";

  if (!currentPassword || !newPassword || !confirmPassword) {
    return NextResponse.json({ error: "همهٔ فیلدها را پر کنید." }, { status: 400 });
  }
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return NextResponse.json(
      { error: `رمز تازه باید دست‌کم ${MIN_PASSWORD_LENGTH} کاراکتر باشد.` },
      { status: 400 },
    );
  }
  if (newPassword.length > 200) {
    return NextResponse.json({ error: "رمز تازه بیش از حد بلند است." }, { status: 400 });
  }
  if (newPassword !== confirmPassword) {
    return NextResponse.json({ error: "رمز تازه و تکرار آن یکسان نیستند." }, { status: 400 });
  }
  if (!(await checkPassword(currentPassword))) {
    return NextResponse.json({ error: "رمز فعلی درست نیست." }, { status: 400 });
  }
  if (currentPassword === newPassword) {
    return NextResponse.json({ error: "رمز تازه با رمز فعلی یکسان است." }, { status: 400 });
  }

  try {
    await savePassword(newPassword);
    return NextResponse.json({ ok: true }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.error("savePassword failed", error);
    return NextResponse.json({ error: "ذخیرهٔ رمز ناموفق بود." }, { status: 500 });
  }
}
