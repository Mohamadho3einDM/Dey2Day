import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isAuthenticated } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "ورود مدیر",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  if (await isAuthenticated()) redirect("/admin");

  return (
    <main dir="rtl" lang="fa" className="grid min-h-dvh lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-plum-night p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-lilac/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-80 w-80 rounded-full bg-mint/15 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <img
            src="/brand/dey-logo-512.webp"
            alt="لوگوی قنادی دی"
            width={56}
            height={56}
            className="h-14 w-14 rounded-2xl object-cover ring-1 ring-cream/20"
          />
          <div>
            <span className="font-display text-2xl tracking-tight text-cream">
              Dey<span className="text-lilac">2</span>day
            </span>
            <p className="mt-1 text-[0.65rem] tracking-[0.3em] text-cream/40">ARCHIVE CONSOLE</p>
          </div>
        </div>

        <div className="relative max-w-md">
          <p className="font-display text-5xl leading-[1.15] text-cream">
            Every recipe
            <br />
            <span className="italic text-lilac">keeps a story.</span>
          </p>
          <p className="mt-6 text-sm leading-8 text-cream/55">
            پنل مدیریت آرشیو دی. دستورهای جدید را ثبت کنید، تاریخ پخت و مواد اولیه را وارد
            کنید و محصول را بین ویترین فعال یا قفسهٔ آرشیو جابه‌جا کنید.
          </p>
        </div>

        <p className="relative text-[0.7rem] tracking-[0.15em] text-cream/35">
          BAKED SLOWLY IN TEHRAN — EST. 1398
        </p>
      </section>

      <section className="relative flex items-center justify-center px-6 py-16">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-lilac-soft/50 via-cream to-cream lg:hidden" />
        <div className="relative w-full max-w-sm">
          <Link href="/" className="flex items-center gap-2.5 lg:hidden">
            <img
              src="/brand/dey-logo-256.webp"
              alt="لوگوی قنادی دی"
              width={40}
              height={40}
              className="h-10 w-10 rounded-xl object-cover ring-1 ring-plum/10"
            />
            <span className="font-display text-xl text-plum-deep">
              Dey<span className="text-lilac">2</span>day
            </span>
          </Link>

          <p className="eyebrow mt-8 lg:mt-0">Admin Access</p>
          <h1 className="mt-4 text-[1.8rem] leading-tight text-plum-deep">
            ورود به پنل مدیریت
          </h1>
          <p className="mt-3 text-sm leading-7 text-ink-soft">
            نام کاربری و گذرواژهٔ خود را وارد کنید. بعد یک کد تأیید به ایمیل‌تان فرستاده می‌شود.
            مدیر می‌تواند با گذرواژهٔ پنل هم وارد شود.
          </p>

          <LoginForm />

          <div className="mt-8 flex items-center justify-between text-xs text-ink-soft">
            <Link href="/" className="transition hover:text-plum">
              ← بازگشت به سایت
            </Link>
            <span className="text-ink-soft/50">نشست ۱۲ ساعته</span>
          </div>
        </div>
      </section>
    </main>
  );
}
