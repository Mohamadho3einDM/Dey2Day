import type { Metadata } from "next";
import Link from "next/link";
import { PasswordForm } from "@/components/admin/password-form";
import { SettingsForm } from "@/components/admin/settings-form";
import { requirePage } from "@/lib/admin-access";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "تنظیمات سایت",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requirePage("settings");
  const settings = await getSettings();

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">ADMIN — SITE CONTENT</p>
          <h1 className="mt-3 text-[1.7rem] leading-tight text-plum-deep md:text-[2rem]">
            تنظیمات سایت
          </h1>
          <p className="mt-2 text-sm leading-7 text-ink-soft">
            اطلاعات برند، متن‌های صفحهٔ اصلی و راه‌های تماس را از همین‌جا تغییر دهید.
          </p>
        </div>
        <Link href="/" target="_blank" className="btn btn-ghost btn-sm">
          مشاهدهٔ سایت
        </Link>
      </div>

      <div className="mt-8 pb-24">
        <SettingsForm initial={settings} />

        <div className="mt-10">
          <PasswordForm />
        </div>
      </div>
    </div>
  );
}
