import Link from "next/link";
import { getLocale } from "@/lib/locale";
import { localePath, t } from "@/lib/i18n";

export default async function NotFound() {
  const locale = await getLocale();

  return (
    <main className="wrap flex min-h-[60vh] flex-col items-center justify-center gap-6 py-20 text-center">
      <p className="font-display text-6xl text-plum/30">404</p>
      <h1 className="text-2xl font-semibold text-plum-deep">
        {t(locale, "notFound.title")}
      </h1>
      <p className="max-w-md text-sm leading-7 text-ink-soft">
        {t(locale, "notFound.desc")}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link href={localePath(locale, "/catalog")} className="btn btn-primary">
          {t(locale, "notFound.ctaCatalog")}
        </Link>
        <Link href={localePath(locale, "/")} className="btn btn-ghost">
          {t(locale, "notFound.ctaHome")}
        </Link>
      </div>
    </main>
  );
}
