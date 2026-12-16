import { NextResponse } from "next/server";
import { actorOf, guard } from "@/lib/auth";
import {
  createGuestAttendance,
  validateGuestAttendanceInput,
} from "@/lib/attendance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Only a manager can record an outside worker's attendance. */
export async function POST(request: Request) {
  const access = await guard();
  if (!access.ok) return access.response;
  if (access.session.role !== "owner") {
    return NextResponse.json({ error: "برای این کار دسترسی ندارید." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = validateGuestAttendanceInput(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });

  try {
    const result = await createGuestAttendance(parsed.value, actorOf(access.session));
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ record: result.value }, { status: 201 });
  } catch (error) {
    console.error("createGuestAttendance failed", error);
    return NextResponse.json({ error: "ثبت تردد مهمان ناموفق بود." }, { status: 500 });
  }
}
