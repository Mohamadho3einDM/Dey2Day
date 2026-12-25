"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Permission } from "@/lib/permissions";

interface NavLink {
  href: string;
  label: string;
  exact: boolean;
  /** Shown in the narrow mobile header as well. */
  primary?: boolean;
  /** Hidden from a user who may not use this part. */
  permission?: Permission;
  /** Only the owner sees it. */
  ownerOnly?: boolean;
  icon: React.ReactNode;
}

interface NavGroup {
  title: string;
  links: NavLink[];
}

interface AdminNavProps {
  compact?: boolean;
  allowed: Permission[];
  isOwner: boolean;
}

const GROUPS: NavGroup[] = [
  {
    title: "MANAGE",
    links: [
      {
        href: "/admin",
        label: "داشبورد",
        exact: true,
        primary: true,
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
        permission: "products",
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
        permission: "categories",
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
        href: "/admin/journal",
        label: "ژورنال",
        exact: false,
        permission: "journal",
        icon: (
          <>
            <path d="M4 5h16v14H4z" />
            <path d="M8 9h8M8 13h6" />
          </>
        ),
      },
    ],
  },
  {
    title: "ACCOUNTING",
    links: [
      {
        href: "/admin/accounting",
        label: "حسابداری",
        exact: true,
        primary: true,
        icon: (
          <>
            <rect x="4" y="3" width="16" height="18" rx="2.4" />
            <path d="M8 8h8M8 12h8M8 16h5" />
          </>
        ),
      },
      {
        href: "/admin/accounting/invoices",
        label: "فاکتورها",
        exact: false,
        primary: true,
        permission: "invoices",
        icon: (
          <>
            <path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z" />
            <path d="M9 8h6M9 12h6" />
          </>
        ),
      },
      {
        href: "/admin/accounting/invoice-template",
        label: "قالب فاکتور چاپی",
        exact: false,
        permission: "invoices",
        icon: (
          <>
            <path d="M6 3h12v18l-3-2-3 2-3-2-3 2Z" />
            <path d="M9 8h6M9 12h3" />
            <circle cx="15.5" cy="14" r="1.4" />
          </>
        ),
      },
      {
        href: "/admin/accounting/customers",
        label: "مشتریان",
        exact: false,
        permission: "customers",
        icon: (
          <>
            <circle cx="12" cy="8" r="3.2" />
            <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
          </>
        ),
      },
      {
        href: "/admin/accounting/orders",
        label: "سفارش‌ها",
        exact: false,
        permission: "orders",
        icon: (
          <>
            <path d="M4 20V9l8-5 8 5v11" />
            <path d="M9 20v-6h6v6" />
          </>
        ),
      },
      {
        href: "/admin/delivery",
        label: "گزارش تحویل",
        exact: false,
        permission: "orders",
        icon: (
          <>
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M16 2v4M8 2v4M3 10h18" />
            <path d="M9 15l2 2 4-4" />
          </>
        ),
      },
      {
        href: "/admin/accounting/payments",
        label: "دریافت و پرداخت",
        exact: false,
        permission: "payments",
        icon: (
          <>
            <rect x="3" y="6" width="18" height="12" rx="2" />
            <path d="M3 10h18" />
          </>
        ),
      },
      {
        href: "/admin/accounting/cards",
        label: "کارت‌های مبدأ",
        exact: false,
        permission: "cards",
        icon: (
          <>
            <rect x="3" y="5" width="18" height="14" rx="2.4" />
            <path d="M3 10h18" />
            <path d="M7 15h4" />
          </>
        ),
      },
      {
        href: "/admin/accounting/expenses",
        label: "هزینه‌ها",
        exact: false,
        permission: "expenses",
        icon: (
          <>
            <path d="M4 18 20 6" />
            <path d="M14 6h6v6" />
          </>
        ),
      },
      {
        href: "/admin/accounting/warehouse",
        label: "انبار",
        exact: false,
        permission: "warehouse",
        icon: (
          <>
            <path d="M3 9.5 12 4l9 5.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" />
            <path d="M8 21v-7h8v7" />
            <path d="M8 10h8" />
          </>
        ),
      },
      {
        href: "/admin/accounting/reports",
        label: "گزارش‌ها",
        exact: false,
        permission: "reports",
        icon: (
          <>
            <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
          </>
        ),
      },
    ],
  },
    {
    title: "SYSTEM",
    links: [
      {
        href: "/admin/attendance",
        label: "گزارش کنترل تردد",
        exact: false,
        ownerOnly: true,
        icon: (
          <>
            <circle cx="12" cy="12" r="8.4" />
            <path d="M12 7.5V12l3 2" />
          </>
        ),
      },
      {
        href: "/admin/scratch",
        label: "چک‌نویس",
        exact: false,
        icon: (
          <>
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </>
        ),
      },
      {
        href: "/admin/cookito",
        label: "ثبت‌های کوکیتو",
        exact: false,
        permission: "cookito",
        icon: (
          <>
            <circle cx="12" cy="12" r="8.4" />
            <circle cx="9" cy="10" r="1.1" fill="currentColor" stroke="none" />
            <circle cx="14.6" cy="11.4" r="1.1" fill="currentColor" stroke="none" />
            <circle cx="10.6" cy="14.8" r="1.1" fill="currentColor" stroke="none" />
            <circle cx="15" cy="15.4" r="1.1" fill="currentColor" stroke="none" />
          </>
        ),
      },
      {
        href: "/admin/cookito/settings",
        label: "تنظیمات کوکیتو",
        exact: true,
        permission: "cookito",
        icon: (
          <>
            <circle cx="12" cy="12" r="3.2" />
            <path d="M12 2.6v3M12 18.4v3M21.4 12h-3M5.6 12h-3M18.6 5.4l-2.1 2.1M7.5 16.5l-2.1 2.1M18.6 18.6l-2.1-2.1M7.5 7.5 5.4 5.4" />
          </>
        ),
      },
      {
        href: "/admin/feedback",
        label: "انتقادات و پیشنهادات",
        exact: false,
        permission: "feedback",
        icon: (
          <>
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
          </>
        ),
      },
      {
        href: "/admin/users",
        label: "کاربران و دسترسی",
        exact: false,
        ownerOnly: true,
        icon: (
          <>
            <circle cx="9" cy="8" r="3" />
            <path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
            <path d="M16 5.2a3 3 0 0 1 0 5.6" />
            <path d="M18.5 20c0-2-.6-3.5-1.8-4.6" />
          </>
        ),
      },
    ],
  },
  {
    title: "SITE",
    links: [
      {
        href: "/admin/settings",
        label: "تنظیمات سایت",
        exact: false,
        permission: "settings",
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
        icon: (
          <>
            <path d="M14 3h7v7" />
            <path d="M21 3 10 14" />
            <path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5" />
          </>
        ),
      },
    ],
  },
];

function isActive(pathname: string, link: NavLink): boolean {
  if (link.href === "/") return false;
  if (link.exact) return pathname === link.href;
  // Longer links (settings) win over their parent on matching paths.
  if (link.href === "/admin/cookito" && pathname.startsWith("/admin/cookito/")) return false;
  return pathname === link.href || pathname.startsWith(`${link.href}/`);
}

export function AdminNav({ compact = false, allowed, isOwner }: AdminNavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const visible = (link: NavLink): boolean => {
    if (link.ownerOnly && !isOwner) return false;
    if (link.permission && !isOwner && !allowed.includes(link.permission)) return false;
    return true;
  };

  const groups = GROUPS.map((group) => ({
    title: group.title,
    links: group.links.filter(visible),
  })).filter((group) => group.links.length > 0);

  const list = (onNavigate?: () => void) => (
    <nav className="flex flex-col gap-5" aria-label="ناوبری پنل مدیریت">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="px-3.5 text-[0.6rem] tracking-[0.22em] text-ink-soft/50">{group.title}</p>
          <div className="mt-2 flex flex-col gap-1">
            {group.links.map((link) => {
              const active = isActive(pathname, link);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={onNavigate}
                  className={`group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[0.84rem] font-medium transition ${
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
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  if (compact) {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="grid h-9 w-9 place-items-center rounded-xl border border-plum/15 bg-white/70 text-plum-deep transition hover:bg-white lg:hidden"
          aria-label="باز کردن منوی پنل مدیریت"
          aria-expanded={open}
          aria-controls="admin-mobile-menu"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M4 7h16" />
            <path d="M4 12h16" />
            <path d="M4 17h16" />
          </svg>
        </button>

        {open && mounted && createPortal(
          <div
            id="admin-mobile-menu"
            className="fixed inset-0 z-[60] lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="منوی پنل مدیریت"
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute inset-0 bg-plum-deep/30 backdrop-blur-sm"
              aria-label="بستن منو"
            />
            <div className="absolute inset-y-0 end-0 flex w-[86vw] max-w-[300px] flex-col bg-[#fbf8f5] dark:bg-[#1a1324] shadow-[0_24px_60px_-20px_rgba(74,18,70,0.45)]">
              <div className="flex items-center justify-between border-b border-plum/10 px-4 py-3">
                <span className="font-display text-lg text-plum-deep">
                  Dey<span className="text-lilac">2</span>day
                </span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="grid h-9 w-9 place-items-center rounded-xl border border-plum/15 bg-white/70 text-plum-deep"
                  aria-label="بستن منو"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">{list(() => setOpen(false))}</div>
            </div>
          </div>,
          document.body,
        )}
      </>
    );
  }

  return list();
}
