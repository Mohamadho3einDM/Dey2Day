import Link from "next/link";
import Image from "next/image";
import { Reveal } from "@/components/reveal";
import { type Locale } from "@/lib/i18n";
import { t, localePath } from "@/lib/i18n";
import { formatDate } from "@/lib/format";
import type { JournalPost } from "@/lib/journal";

interface LatestJournalProps {
  locale: Locale;
  posts: JournalPost[];
}

export function LatestJournal({ locale, posts }: LatestJournalProps) {
  if (posts.length === 0) return null;

  return (
    <section className="wrap py-14 md:py-20">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow">{t(locale, "journal.eyebrow")}</p>
            <h2 className="mt-4 text-[1.8rem] leading-tight text-plum-deep md:text-[2.2rem]">
              {t(locale, "journal.title")}
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-8 text-ink-soft">
              {t(locale, "journal.intro")}
            </p>
          </div>
          <Link
            href={localePath(locale, "/journal")}
            className="group inline-flex items-center gap-2 text-sm font-medium text-plum"
          >
            {t(locale, "journal.viewAll")}
            <span className="grid h-8 w-8 place-items-center rounded-full border border-plum/20 transition group-hover:bg-plum group-hover:text-white">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 12H5" />
                <path d="m11 6-6 6 6 6" />
              </svg>
            </span>
          </Link>
        </div>
      </Reveal>

      <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post, index) => (
          <Reveal key={post.slug} delay={index * 90}>
            <Link
              href={localePath(locale, `/journal/${post.slug}`)}
              className="group block overflow-hidden rounded-[26px] border border-plum/10 bg-white/70 shadow-[0_20px_45px_-38px_rgba(74,18,70,0.5)] transition hover:-translate-y-1"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-lilac-soft">
                <Image
                  src={post.cover}
                  alt={post.title[locale]}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition duration-700 group-hover:scale-[1.04]"
                />
              </div>
              <div className="p-5">
                <p className="text-xs text-ink-soft/70">
                  {formatDate(post.publishedAt, locale)}
                </p>
                <h3 className="mt-2 text-lg font-semibold text-plum-deep group-hover:text-plum">
                  {post.title[locale]}
                </h3>
                <p className="mt-2 line-clamp-3 text-sm leading-7 text-ink-soft">
                  {post.excerpt[locale]}
                </p>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
