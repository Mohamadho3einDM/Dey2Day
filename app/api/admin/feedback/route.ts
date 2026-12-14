import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { deleteFeedback, listFeedback, setFeedbackRead } from "@/lib/feedback";

/** Messages from the public «انتقادات و پیشنهادات» box. Managers (owner) and staff with the feedback permission may read them. */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** List newest first. */
export async function GET() {
  const access = await guard("feedback");
  if (!access.ok) return access.response;
  const messages = await listFeedback(500);
  return NextResponse.json({ messages }, { headers: { "cache-control": "no-store" } });
}

/** Mark one message read/unread, or delete it when action=delete. */
export async function PATCH(request: Request) {
  const access = await guard("feedback");
  if (!access.ok) return access.response;

  let body: { id?: string; isRead?: boolean; action?: string } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: "درخواست درست نیست." },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }
  const id = typeof body.id === "string" ? body.id : "";
  if (!id) {
    return NextResponse.json(
      { error: "پیام پیدا نشد." },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }

  const changed =
    body.action === "delete"
      ? await deleteFeedback(id)
      : await setFeedbackRead(id, body.isRead !== false);
  if (!changed) {
    return NextResponse.json(
      { error: "پیام پیدا نشد." },
      { status: 404, headers: { "cache-control": "no-store" } },
    );
  }
  return NextResponse.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}
