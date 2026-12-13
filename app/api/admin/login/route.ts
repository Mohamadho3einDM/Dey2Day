import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  checkPassword,
  createSessionToken,
  createPendingToken,
  sessionCookieOptions,
  PENDING_MAX_AGE,
  type Session,
} from "@/lib/auth";
import { issueLoginCode } from "@/lib/login-otp";
import { PENDING_COOKIE } from "@/lib/login-otp";
import { getEmailSettings } from "@/lib/email-settings";
import { PERMISSIONS } from "@/lib/permissions";
import { verifyUserPassword } from "@/lib/users";

export const runtime = "nodejs";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 8;
const attempts = new Map<string, { count: number; resetAt: number }>();

function clientKey(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local"
  );
}

function pendingCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PENDING_MAX_AGE,
  };
}

export async function POST(request: Request) {
  const key = clientKey(request);
  const now = Date.now();
  const record = attempts.get(key);

  if (record && record.resetAt > now && record.count >= MAX_ATTEMPTS) {
    return NextResponse.json(
      { error: "تلاش‌های ناموفق زیاد بود. چند دقیقه بعد دوباره امتحان کنید." },
      { status: 429 },
    );
  }

  const body = (await request.json().catch(() => null)) as
    | { username?: unknown; password?: unknown }
    | null;
  const password = typeof body?.password === "string" ? body.password : "";
  const username = typeof body?.username === "string" ? body.username.trim() : "";

  let session: Session | null = null;

  if (username) {
    const user = await verifyUserPassword(username, password);
    if (user) {
      session = {
        userId: user.id,
        name: user.name,
        role: user.role,
        permissions: user.role === "owner" ? [...PERMISSIONS] : user.permissions,
      };
      // The second step mails this user's own address.
      (session as Session & { email?: string }).email = user.email;
    }
  } else if (await checkPassword(password)) {
    session = { userId: null, name: "مدیر", role: "owner", permissions: [...PERMISSIONS] };
  }

  if (!session) {
    const fresh = record && record.resetAt > now ? record : { count: 0, resetAt: now + WINDOW_MS };
    fresh.count += 1;
    attempts.set(key, fresh);
    return NextResponse.json({ error: "گذرواژه یا نام کاربری نادرست است." }, { status: 401 });
  }

  attempts.delete(key);
  let email = (session as Session & { email?: string }).email ?? "";
  if (!email && session.userId === null) {
    // The single panel password has no user row and no email field.
    // Its codes go to the owner mailbox from settings, then environment.
    email = (await getEmailSettings()).ownerEmail.trim();
  }
  const issued = await issueLoginCode({ userId: session.userId, email });

  if (!issued.ok) {
    // No code reached the mailbox (no address, no mail setup, or the
    // provider is down). Issue a ticket with an empty OTP so the backup
    // password step can still finish; no session token is created here
    // and OTP verification always fails for this empty row.
    const response = NextResponse.json(
      { step: "backup", needsCode: true, error: issued.error },
      { status: 502 },
    );
    response.cookies.set(
      PENDING_COOKIE,
      await createPendingToken(session, "backup"),
      pendingCookieOptions(),
    );
    return response;
  }

  const response = NextResponse.json({ step: "code", needsCode: true });
  response.cookies.set(
    PENDING_COOKIE,
    await createPendingToken(session, issued.otpId),
    pendingCookieOptions(),
  );
  return response;
}
