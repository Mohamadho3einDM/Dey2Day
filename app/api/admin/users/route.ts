import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { createUser, listUsers, parseUserInput, type UserInput } from "@/lib/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Only the owner manages users. */
async function guardOwner() {
  const access = await guard();
  if (!access.ok) return access.response;
  if (access.session.role !== "owner") {
    return NextResponse.json({ error: "برای این کار دسترسی ندارید." }, { status: 403 });
  }
  return null;
}

export async function GET() {
  const denied = await guardOwner();
  if (denied) return denied;

  return NextResponse.json(
    { users: await listUsers() },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const denied = await guardOwner();
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const parsed = parseUserInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const input = parsed.value as UserInput;
  try {
    const result = await createUser(input);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ user: result.user }, { status: 201 });
  } catch (error) {
    console.error("createUser failed", error);
    return NextResponse.json({ error: "ساخت کاربر ناموفق بود." }, { status: 500 });
  }
}
