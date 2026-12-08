"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  {
    href: "/admin",
    label: "داشبورد",
    exact: true,
    icon: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.6" />
        <rect x="14" y="3" width="7" height="7" rx="1.6" />
        <rect x="3" y="14" width="7" height="7" rx="1.6" />
        <rect x="14" y="14" width="7" height="7" rx="1.6" />
      </>
    ),
  },
  {
    href: "/admin/products/new",
    label: "محصول جدید",
    exact: false,
    icon: (
      <>
        <path d="M12 5v14" />
        <path d="M5 12h14" />
      </>
    ),
  },
  {
    href: "/admin/categories",
    label: "دسته‌بندی‌ها",
    exact: false,
    icon: (
      <>
        <path d="M4 7h16" />
        <path d="M4 12h10" />
        <path d="M4 17h7" />
        <circle cx="18" cy="12" r="1.4" />
        <circle cx="15" cy="17" r="1.4" />
      </>
    ),
  },
  {
    href: "/admin/settings",
    label: "تنظیمات سایت",
    exact: false,
    icon: (
      <>
        <circle cx="12" cy="12" r="3.2" />
        <path d="M12 2.6v3M12 18.4v3M21.4 12h-3M5.6 12h-3M18.6 5.4l-2.1 2.1M7.5 16.5l-2.1 2.1M18.6 18.6l-2.1-2.1M7.5 7.5 5.4 5.4" />
      </>
    ),
  },
  {
    href: "/",
    label: "مشاهدهٔ آرشیو",
    exact: false,
    external: true,
    icon: (
      <>
        <path d="M14 3h7v7" />
        <path d="M21 3 10 14" />
        <path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5" />
      </>
    ),
  },
];

export function AdminNav({ compact = false }: { compact?: boolean }) {
  const pathname = usePathname();

  return (
    <nav
      className={compact ? "flex items-center gap-1.5" : "flex flex-col gap-1.5"}
      aria-label="ناوبری پنل مدیریت"
    >
      {LINKS.map((link) => {
        const active = link.exact
          ? pathname === link.href
          : pathname.startsWith(link.href) && link.href !== "/";

        return (
          <Link
            key={link.href}
            href={link.href}
            className={`group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[0.86rem] font-medium transition ${
              active
                ? "bg-plum text-white shadow-[0_12px_24px_-18px_rgba(128,0,128,0.9)]"
                : "text-ink-soft hover:bg-white hover:text-plum"
            }`}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className={active ? "text-white" : "text-plum/60"}
            >
              {link.icon}
            </svg>
            <span className={compact ? "hidden sm:inline" : ""}>{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
