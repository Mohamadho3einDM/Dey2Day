/**
 * What a panel user is allowed to do.
 *
 * The owner sees every part of the panel. A staff user sees only the parts
 * listed in their own permission set. Both the pages and the API routes read
 * this list, so a hidden link is also a blocked request.
 */
export const PERMISSIONS = [
  "products",
  "categories",
  "customers",
  "invoices",
  "orders",
  "payments",
  "cards",
  "expenses",
  "warehouse",
  "reports",
  "settings",
  "feedback",
  "cookito",
  "journal",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const PERMISSION_LABELS: Record<Permission, string> = {
  products: "محصولات",
  categories: "دسته‌بندی‌ها",
  customers: "مشتریان",
  invoices: "فاکتورهای فروش",
  orders: "گزارش تحویل",
  payments: "دریافت و پرداخت",
  cards: "کارت‌های مبدأ",
  expenses: "هزینه‌ها",
  warehouse: "انبار",
  reports: "گزارش‌ها",
  settings: "تنظیمات سایت",
  feedback: "انتقادات و پیشنهادات",
  cookito: "ثبت‌های کوکیتو",
  journal: "ژورنال",
};

/** Who is signed in. A saved row on a record points back to this. */
export interface Actor {
  /** Empty for the panel password that is not tied to a user row. */
  id: string;
  name: string;
}

export function isPermission(value: unknown): value is Permission {
  return typeof value === "string" && (PERMISSIONS as readonly string[]).includes(value);
}

/** Keeps only known permissions, without duplicates. */
export function cleanPermissions(values: unknown): Permission[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<Permission>();
  for (const value of values) {
    if (isPermission(value)) seen.add(value);
  }
  return PERMISSIONS.filter((permission) => seen.has(permission));
}
