import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  checkBackupPassword,
  createSessionToken,
  readPendingToken,
  sessionCookieOptions,
} from "@/lib/auth";
import { PENDING_COOKIE, verifyLoginCode } from "@/lib/login-otp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function clearPending(response: NextResponse) {
  response.cookies.set(PENDING_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function POST(request: Request) {
  const store = await cookies();
  const pending = await readPendingToken(store.get(PENDING_COOKIE)?.value);
  if (!pending) {
    return NextResponse.json(
      { error: "نشست ورود منقضی شده است. از اول وارد شوید." },
      { status: 401 },
    );
  }

  const body = (await request.json().catch(() => null)) as
    | { code?: unknown; backupPassword?: unknown }
    | null;
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  const backupPassword = typeof body?.backupPassword === "string" ? body.backupPassword : "";

  // Backup path: the owner-set panic password, checked against its hash.
  if (backupPassword) {
    if (!(await checkBackupPassword(backupPassword))) {
      return NextResponse.json({ error: "رمز زاپاس درست نیست." }, { status: 401 });
    }
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, await createSessionToken(pending.session), sessionCookieOptions);
    clearPending(response);
    return response;
  }

  if (pending.otpId === "backup") {
    return NextResponse.json(
      { error: "ایمیل ارسال نشده است. رمز زاپاس را بزنید." },
      { status: 400 },
    );
  }

  const result = await verifyLoginCode({
    otpId: pending.otpId,
    userId: pending.session.userId,
    code,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, await createSessionToken(pending.session), sessionCookieOptions);
  clearPending(response);
  return response;
}
