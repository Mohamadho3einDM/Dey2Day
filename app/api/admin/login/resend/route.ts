import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  createPendingToken,
  readPendingToken,
  PENDING_MAX_AGE,
} from "@/lib/auth";
import { issueLoginCode, PENDING_COOKIE } from "@/lib/login-otp";
import { getEmailSettings } from "@/lib/email-settings";
import { getUserById } from "@/lib/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const store = await cookies();
  const pending = await readPendingToken(store.get(PENDING_COOKIE)?.value);
  if (!pending) {
    return NextResponse.json(
      { error: "نشست ورود منقضی شده است. از اول وارد شوید." },
      { status: 401 },
    );
  }

  let email = "";
  if (pending.session.userId) {
    const user = await getUserById(pending.session.userId);
    email = user?.email ?? "";
  } else {
    // The panel-password owner has no user row; codes go to the owner mailbox.
    email = (await getEmailSettings()).ownerEmail.trim();
  }

  const issued = await issueLoginCode({ userId: pending.session.userId, email });
  if (!issued.ok) {
    return NextResponse.json({ error: issued.error }, { status: issued.status });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(PENDING_COOKIE, await createPendingToken(pending.session, issued.otpId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PENDING_MAX_AGE,
  });
  return response;
}
