import { NextResponse } from "next/server";
import { guard as guardAccess } from "@/lib/auth";
import { createJournalPost, listJournalPosts } from "@/lib/journal";
import { validateJournalInput } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function guard() {
  const access = await guardAccess("journal");
  return access.ok ? null : access.response;
}

export async function GET() {
  const denied = await guard();
  if (denied) return denied;

  const posts = await listJournalPosts();
  return NextResponse.json({ posts }, { headers: { "cache-control": "no-store" } });
}

export async function POST(request: Request) {
  const denied = await guard();
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const parsed = validateJournalInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const post = await createJournalPost(parsed.value);
    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    console.error("createJournalPost failed", error);
    return NextResponse.json({ error: "ذخیرهٔ ژورنال ناموفق بود." }, { status: 500 });
  }
}