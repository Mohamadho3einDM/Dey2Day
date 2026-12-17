import { NextResponse } from "next/server";
import { guard as guardAccess } from "@/lib/auth";
import {
  deleteJournalPost,
  getJournalPostById,
  updateJournalPost,
} from "@/lib/journal";
import { validateJournalInput } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

async function guard() {
  const access = await guardAccess("journal");
  return access.ok ? null : access.response;
}

export async function GET(_request: Request, { params }: Params) {
  const denied = await guard();
  if (denied) return denied;

  const { id } = await params;
  const post = await getJournalPostById(id);
  if (!post) return NextResponse.json({ error: "پست پیدا نشد." }, { status: 404 });
  return NextResponse.json({ post });
}

export async function PATCH(request: Request, { params }: Params) {
  const denied = await guard();
  if (denied) return denied;

  const { id } = await params;
  const body = await request.json().catch(() => null);
  const parsed = validateJournalInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const post = await updateJournalPost(id, parsed.value);
    if (!post) return NextResponse.json({ error: "پست پیدا نشد." }, { status: 404 });
    return NextResponse.json({ post });
  } catch (error) {
    console.error("updateJournalPost failed", error);
    return NextResponse.json({ error: "ویرایش ژورنال ناموفق بود." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const denied = await guard();
  if (denied) return denied;

  const { id } = await params;
  const removed = await deleteJournalPost(id);
  if (!removed) return NextResponse.json({ error: "پست پیدا نشد." }, { status: 404 });
  return NextResponse.json({ ok: true });
}