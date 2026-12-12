import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { parseUserInput, updateUser } from "@/lib/users";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const access = await guard();
  if (!access.ok) return access.response;
  if (access.session.role !== "owner") {
    return NextResponse.json({ error: "برای این کار دسترسی ندارید." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = parseUserInput(body, { partial: true });
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  const { id } = await params;
  try {
    const result = await updateUser(id, parsed.value);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ user: result.user });
  } catch (error) {
    console.error("updateUser failed", error);
    return NextResponse.json({ error: "ویرایش کاربر ناموفق بود." }, { status: 500 });
  }
}
