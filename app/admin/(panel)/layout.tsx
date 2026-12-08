import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/admin-nav";
import { LogoutButton } from "@/components/admin/logout-button";
import { isAuthenticated } from "@/lib/auth";

export const metadata: Metadata = {
  title: "پنل مدیریت",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  if (!(await isAuthenticated())) redirect("/admin/login");

  return (
    <div dir="rtl" lang="fa" className="flex min-h-dvh bg-[#f7f2ed]">
      <aside className="sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col border-l border-plum/10 bg-white/60 p-6 backdrop-blur lg:flex">
        <Link href="/" className="flex items-center gap-3">
          <img
            src="/brand/dey-logo-256.webp"
            alt="لوگوی قنادی دی"
            width={40}
            height={40}
            className="h-10 w-10 rounded-xl object-cover ring-1 ring-plum/10"
          />
          <span className="leading-none">
            <span className="block font-display text-lg tracking-tight text-plum-deep">
              Dey<span className="text-lilac">2</span>day
            </span>
            <span className="mt-1 block text-[0.55rem] tracking-[0.24em] text-ink-soft/70">
              ADMIN CONSOLE
            </span>
          </span>
        </Link>

        <div className="mt-9 flex-1">
          <p className="px-3.5 text-[0.62rem] tracking-[0.22em] text-ink-soft/50">MANAGE</p>
          <div className="mt-3">
            <AdminNav />
          </div>
        </div>

        <div className="border-t border-plum/10 pt-4">
          <div className="mb-3 rounded-2xl bg-lilac-soft/60 p-3.5">
            <p className="text-[0.72rem] font-semibold text-plum-deep">آرشیو دی</p>
            <p className="mt-1 text-[0.68rem] leading-5 text-ink-soft">
              هر تغییر بلافاصله در سایت عمومی دیده می‌شود.
            </p>
          </div>
          <LogoutButton />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-plum/10 bg-cream/85 px-5 py-3 backdrop-blur lg:hidden">
          <Link href="/admin" className="font-display text-lg text-plum-deep">
            Dey<span className="text-lilac">2</span>day
          </Link>
          <div className="flex items-center gap-3">
            <AdminNav compact />
            <LogoutButton compact />
          </div>
        </header>

        <main className="min-w-0 flex-1 px-5 py-7 md:px-8 md:py-10">{children}</main>
      </div>
    </div>
  );
}
