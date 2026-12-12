import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  checkPassword,
  createSessionToken,
  sessionCookieOptions,
  type Session,
} from "@/lib/auth";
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
    // A named panel user: the password is checked against their own hash.
    const user = await verifyUserPassword(username, password);
    if (user) {
      session = {
        userId: user.id,
        name: user.name,
        role: user.role,
        permissions: user.role === "owner" ? [...PERMISSIONS] : user.permissions,
      };
    }
  } else if (await checkPassword(password)) {
    // The single panel password still signs in as the owner.
    session = { userId: null, name: "مدیر", role: "owner", permissions: [...PERMISSIONS] };
  }

  if (!session) {
    const fresh = record && record.resetAt > now ? record : { count: 0, resetAt: now + WINDOW_MS };
    fresh.count += 1;
    attempts.set(key, fresh);
    return NextResponse.json({ error: "گذرواژه یا نام کاربری نادرست است." }, { status: 401 });
  }

  attempts.delete(key);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, await createSessionToken(session), sessionCookieOptions);
  return response;
}
