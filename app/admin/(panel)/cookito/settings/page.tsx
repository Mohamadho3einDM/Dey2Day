import type { Metadata } from "next";
import Link from "next/link";
import { CookitoSettingsForm } from "@/components/admin/cookito-settings-form";
import { requireCookitoPage } from "@/lib/admin-access";
import { getCookitoConfig } from "@/lib/cookito";

export const metadata: Metadata = {
  title: "تنظیمات کوکیتو",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function CookitoSettingsPage() {
  await requireCookitoPage();
  const config = await getCookitoConfig();

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">COOKITO — SETTINGS</p>
          <h1 className="mt-3 text-[1.7rem] leading-tight text-plum-deep md:text-[2rem]">
            تنظیمات کوکیتو
          </h1>
          <p className="mt-2 text-sm leading-7 text-ink-soft">
            حداکثر تعداد تاپینگ مشتری و فهرست تاپینگ‌های صفحهٔ «کوکی خودتو بساز» را از همین‌جا تغییر دهید؛
            تغییر، بلافاصله روی سایت اعمال می‌شود.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/cookito" className="btn btn-ghost btn-sm">
            ثبت‌های کوکیتو
          </Link>
          <Link href="/cookito" target="_blank" className="btn btn-ghost btn-sm">
            مشاهدهٔ صفحهٔ کوکیتو
          </Link>
        </div>
      </div>

      <div className="mt-8 pb-24">
        <CookitoSettingsForm initial={config} />
      </div>
    </div>
  );
}
