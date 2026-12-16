import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { deleteAttendance, listAttendance, selfUserIdOf } from "@/lib/attendance";
import { todayIso } from "@/lib/accounting/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Own attendance for everyone; all records for managers. */
export async function GET() {
  const access = await guard();
  if (!access.ok) return access.response;

  const session = access.session;
  const isOwner = session.role === "owner";
  const today = todayIso();
  const [own, all] = await Promise.all([
    listAttendance({ userId: selfUserIdOf(session), limit: 60 }),
    isOwner ? listAttendance({ limit: 300 }) : Promise.resolve([]),
  ]);

  const todayRow = own.find((row) => row.workDate === today) ?? null;

  return NextResponse.json(
    {
      isOwner,
      userName: session.name,
      today,
      now: new Date().toISOString(),
      todayRow,
      own,
      all,
    },
    { headers: { "cache-control": "no-store" } },
  );
}

/** Managers may remove a wrong record so it can be entered again. */
export async function DELETE(request: Request) {
  const access = await guard();
  if (!access.ok) return access.response;
  if (access.session.role !== "owner") {
    return NextResponse.json({ error: "برای این کار دسترسی ندارید." }, { status: 403 });
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "شناسهٔ رکورد لازم است." }, { status: 400 });

  try {
    const result = await deleteAttendance(id);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("deleteAttendance failed", error);
    return NextResponse.json({ error: "حذف رکورد تردد ناموفق بود." }, { status: 500 });
  }
}
