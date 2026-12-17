import Link from "next/link";
import { DeleteJournalButton } from "@/components/admin/delete-journal-button";
import { requirePage } from "@/lib/admin-access";
import { listJournalPosts } from "@/lib/journal";
import { formatJalaliDate } from "@/lib/jalali";

export const dynamic = "force-dynamic";

export default async function AdminJournalPage() {
  await requirePage("journal");
  const posts = await listJournalPosts();

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs text-ink-soft transition hover:text-plum"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="m13 6 6 6-6 6" />
            </svg>
            بازگشت به داشبورد
          </Link>
          <p className="mt-4 text-[0.65rem] tracking-[0.24em] text-plum/70">ADMIN — JOURNAL</p>
          <h1 className="mt-2 text-[1.65rem] leading-tight text-plum-deep md:text-[2rem]">
            ژورنال
          </h1>
          <p className="mt-2 text-sm leading-7 text-ink-soft">
            پست‌های ژورنال را بسازید، ویرایش کنید یا حذف کنید.
          </p>
        </div>
        <Link href="/admin/journal/new" className="btn btn-primary btn-sm">
          پست جدید
        </Link>
      </div>

      <div className="mt-6 space-y-3">
        {posts.length === 0 && (
          <p className="text-sm text-ink-soft">هنوز پستی ثبت نشده است.</p>
        )}
        {posts.map((post) => (
          <div
            key={post.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-plum/10 bg-white/80 p-4"
          >
            <div>
              <p className="font-medium text-plum-deep">{post.title.fa}</p>
              <p className="mt-1 text-xs text-ink-soft/70">{formatJalaliDate(post.publishedAt)} — {post.slug}</p>
            </div>
            <div className="flex items-center gap-3">
              <Link href={`/admin/journal/${post.id}`} className="text-xs text-plum transition hover:text-plum-deep">
                ویرایش
              </Link>
              <DeleteJournalButton id={post.id} title={post.title.fa} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}