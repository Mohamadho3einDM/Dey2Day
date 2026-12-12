import Link from "next/link";
import { CategoryManager } from "@/components/admin/category-manager";
import { requirePage } from "@/lib/admin-access";
import { listCategories } from "@/lib/categories";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requirePage("categories");
  const categories = await listCategories();

  return (
    <div className="mx-auto max-w-3xl">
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

      <p className="mt-4 text-[0.65rem] tracking-[0.24em] text-plum/70">ADMIN — CHAPTERS</p>
      <h1 className="mt-2 text-[1.65rem] leading-tight text-plum-deep md:text-[2rem]">
        دسته‌بندی محصولات
      </h1>
      <p className="mt-2 text-sm leading-7 text-ink-soft">
        دسته‌های آرشیو را بسازید، فعال یا غیرفعال کنید و دسته‌های خالی را حذف کنید. محصولات هر
        دسته را همچنان از داشبورد می‌توانید ویرایش، فعال یا غیرفعال و حذف کنید.
      </p>

      <CategoryManager categories={categories} />
    </div>
  );
}
