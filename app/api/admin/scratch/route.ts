import { NextResponse } from "next/server";
import { guard, actorOf } from "@/lib/auth";
import {
  clearScratchNotes,
  createScratchNote,
  deleteScratchNote,
  listScratchNotes,
} from "@/lib/scratch";
import { deleteUploadFile } from "@/lib/uploads";

/**
 * «چک‌نویس» notes. Reminder pad for managers only - owner role, always.
 * Nothing here writes to invoices, payments, expenses or cards.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "cache-control": "no-store" } as const;

async function requireOwner() {
  const access = await guard();
  if (!access.ok) return { access, error: access.response };
  if (access.session.role !== "owner") {
    return {
      access,
      error: NextResponse.json(
        { error: "چک‌نویس فقط برای مدیران سایت است." },
        { status: 403, headers: NO_STORE },
      ),
    };
  }
  return { access, error: null };
}

/** List newest first. */
export async function GET() {
  const { error } = await requireOwner();
  if (error) return error;
  const notes = await listScratchNotes(500);
  return NextResponse.json({ notes }, { headers: NO_STORE });
}

/** Save one quick note (text, image names, voice name). */
export async function POST(request: Request) {
  const { access, error } = await requireOwner();
  if (error) return error;

  let body: { text?: string; images?: string[]; audioName?: string } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "درخواست درست نیست." }, { status: 400, headers: NO_STORE });
  }

  const note = await createScratchNote(
    {
      text: typeof body.text === "string" ? body.text : "",
      images: Array.isArray(body.images) ? body.images : [],
      audioName: typeof body.audioName === "string" ? body.audioName : "",
    },
    actorOf(access.session).name,
  );
  if (!note) {
    return NextResponse.json(
      { error: "یادداشت خالی است؛ متن، عکس یا پیام صوتی بنویسید." },
      { status: 400, headers: NO_STORE },
    );
  }
  return NextResponse.json({ note }, { status: 201, headers: NO_STORE });
}

/** Delete one note (action=delete) or clear the whole pad (action=clear). */
export async function PATCH(request: Request) {
  const { error } = await requireOwner();
  if (error) return error;

  let body: { id?: string; action?: string } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "درخواست درست نیست." }, { status: 400, headers: NO_STORE });
  }

  if (body.action === "clear") {
    const { notes, files } = await clearScratchNotes();
    for (const name of files) await deleteUploadFile(name);
    return NextResponse.json({ ok: true, deleted: notes }, { headers: NO_STORE });
  }

  const id = typeof body.id === "string" ? body.id : "";
  if (!id) {
    return NextResponse.json({ error: "یادداشت پیدا نشد." }, { status: 400, headers: NO_STORE });
  }
  const note = await deleteScratchNote(id);
  if (!note) {
    return NextResponse.json({ error: "یادداشت پیدا نشد." }, { status: 404, headers: NO_STORE });
  }
  for (const name of note.images) await deleteUploadFile(name);
  if (note.audioName) await deleteUploadFile(note.audioName);
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
