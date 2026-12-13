import { NextResponse } from "next/server";
import { guard, getBackupPasswordHash, setBackupPassword } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The owner-set panic password. Only a session from the single panel
 * password (owner with no user row) may set it, so a staff owner account
 * can never change the owner's way back in.
 */
export async function GET() {
  const access = await guard();
  if (!access.ok) return access.response;
  if (access.session.role !== "owner") {
    return NextResponse.json({ error: "برای این کار دسترسی ندارید." }, { status: 403 });
  }
  const stored = await getBackupPasswordHash();
  return NextResponse.json({ configured: Boolean(stored) });
}

export async function POST(request: Request) {
  const access = await guard();
  if (!access.ok) return access.response;
  if (access.session.role !== "owner" || access.session.userId !== null) {
    return NextResponse.json(
      { error: "رمز زاپاس را فقط مدیر کل (با ورود گذرواژهٔ پنل) می‌تواند تعیین کند." },
      { status: 403 },
    );
  }

  const body = (await request.json().catch(() => null)) as { password?: unknown } | null;
  const password = typeof body?.password === "string" ? body.password : "";
  if (password.length < 8) {
    return NextResponse.json(
      { error: "رمز زاپاس باید دست‌کم ۸ کاراکتر باشد." },
      { status: 400 },
    );
  }
  if (password.length > 200) {
    return NextResponse.json({ error: "رمز زاپاس بیش از حد بلند است." }, { status: 400 });
  }

  await setBackupPassword(password);
  return NextResponse.json({ ok: true });
}
