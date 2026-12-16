import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { checkInSelf, checkOutSelf } from "@/lib/attendance";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The signed-in user records their own check-in or check-out. */
export async function POST(request: Request) {
  const access = await guard();
  if (!access.ok) return access.response;

  const body = (await request.json().catch(() => null)) as { action?: unknown } | null;
  const action = body?.action;

  if (action !== "in" && action !== "out") {
    return NextResponse.json({ error: "نوع ثبت را مشخص کنید." }, { status: 400 });
  }

  try {
    const result =
      action === "in" ? await checkInSelf(access.session) : await checkOutSelf(access.session);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ record: result.value }, { status: 201 });
  } catch (error) {
    console.error("self attendance failed", error);
    return NextResponse.json({ error: "ثبت تردد ناموفق بود." }, { status: 500 });
  }
}
