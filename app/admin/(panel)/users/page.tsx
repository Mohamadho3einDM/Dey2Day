import { UsersManager } from "@/components/admin/users-manager";
import { requireOwnerPage } from "@/lib/admin-access";
import { listUsers } from "@/lib/users";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const session = await requireOwnerPage();
  const users = await listUsers();

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">ADMIN — TEAM</p>
      <h1 className="mt-3 text-[1.6rem] leading-tight text-plum-deep">کاربران و سطح دسترسی</h1>
      <p className="mt-2 text-sm leading-6 text-ink-soft">
        برای هر کاربر نام، نام کاربری و گذرواژه بگذارید و بخش‌هایی که می‌تواند ببیند را انتخاب
        کنید. نام هر کاربر روی رکوردهایی که ثبت می‌کند ذخیره می‌شود.
      </p>

      <div className="mt-6">
        <UsersManager users={users} currentUserId={session.userId ?? ""} />
      </div>
    </div>
  );
}
