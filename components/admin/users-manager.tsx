"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AdminUser } from "@/lib/users";
import { PERMISSIONS, PERMISSION_LABELS, type Permission } from "@/lib/permissions";

interface Draft {
  username: string;
  name: string;
  email: string;
  password: string;
  role: "owner" | "staff";
  permissions: Permission[];
  isActive: boolean;
}

const EMPTY: Draft = {
  username: "",
  name: "",
  email: "",
  password: "",
  role: "staff",
  permissions: ["customers", "invoices"],
  isActive: true,
};

export function UsersManager({ users, currentUserId }: { users: AdminUser[]; currentUserId: string }) {
  const router = useRouter();
  const [form, setForm] = useState<Draft>(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const reset = () => {
    setForm(EMPTY);
    setEditingId(null);
    setError(null);
    setNotice(null);
  };

  const startEdit = (user: AdminUser) => {
    setEditingId(user.id);
    setError(null);
    setNotice(null);
    setForm({
      username: user.username,
      name: user.name,
      email: user.email ?? "",
      password: "",
      role: user.role,
      permissions: user.permissions,
      isActive: user.isActive,
    });
  };

  const togglePermission = (permission: Permission) => {
    setForm((current) => ({
      ...current,
      permissions: current.permissions.includes(permission)
        ? current.permissions.filter((item) => item !== permission)
        : [...current.permissions, permission],
    }));
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (form.name.trim().length < 2) {
      setError("نام کاربر را وارد کنید.");
      return;
    }
    if (!/^[a-z0-9._-]{3,32}$/.test(form.username.trim())) {
      setError("نام کاربری باید ۳ تا ۳۲ کاراکتر باشد: حرف انگلیسی کوچک، رقم، نقطه، خط تیره.");
      return;
    }
    if (!editingId && form.password.length < 8) {
      setError("گذرواژه باید دست‌کم ۸ کاراکتر باشد.");
      return;
    }
    if (form.password && form.password.length < 8) {
      setError("گذرواژه باید دست‌کم ۸ کاراکتر باشد.");
      return;
    }

    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        username: form.username.trim().toLowerCase(),
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        role: form.role,
        permissions: form.role === "owner" ? [...PERMISSIONS] : form.permissions,
        isActive: form.isActive,
      };
      if (form.password) payload.password = form.password;

      const response = await fetch(
        editingId ? `/api/admin/users/${editingId}` : "/api/admin/users",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json().catch(() => null)) as
        | { error?: string; user?: AdminUser }
        | null;

      if (!response.ok) {
        setError(data?.error ?? "ذخیرهٔ کاربر ناموفق بود.");
        return;
      }

      setNotice(editingId ? "کاربر ویرایش شد." : "کاربر ساخته شد.");
      setForm(EMPTY);
      setEditingId(null);
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (user: AdminUser) => {
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "تغییر وضعیت ناموفق بود.");
        return;
      }
      setNotice(user.isActive ? "دسترسی کاربر بسته شد." : "دسترسی کاربر باز شد.");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-plum-deep">
            {editingId ? "ویرایش کاربر" : "کاربر تازه"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={reset}
              className="text-[0.72rem] text-ink-soft transition hover:text-plum"
            >
              انصراف از ویرایش
            </button>
          )}
        </div>

        <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="field">
            <label htmlFor="u-name" className="label">
              نام نمایشی
            </label>
            <input
              id="u-name"
              value={form.name}
              onChange={(event) => setForm((c) => ({ ...c, name: event.target.value }))}
              className="input"
              placeholder="مثلاً مریم"
              required
            />
            <p className="text-[0.66rem] text-ink-soft/70">این نام روی هر رکورد ثبت می‌شود.</p>
          </div>

          <div className="field">
            <label htmlFor="u-username" className="label">
              نام کاربری
            </label>
            <input
              id="u-username"
              value={form.username}
              onChange={(event) => setForm((c) => ({ ...c, username: event.target.value }))}
              className="input"
              dir="ltr"
              placeholder="maryam"
              autoComplete="off"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="u-email" className="label">
              ایمیل کاربر
            </label>
            <input
              id="u-email"
              type="email"
              value={form.email}
              onChange={(event) => setForm((c) => ({ ...c, email: event.target.value }))}
              className="input"
              dir="ltr"
              placeholder="maryam@example.com"
              autoComplete="off"
            />
            <p className="text-[0.66rem] leading-5 text-ink-soft/70">
              کد تأیید ورود به همین ایمیل فرستاده می‌شود.
            </p>
          </div>

          <div className="field">
            <label htmlFor="u-password" className="label">
              گذرواژه
            </label>
            <input
              id="u-password"
              type="password"
              value={form.password}
              onChange={(event) => setForm((c) => ({ ...c, password: event.target.value }))}
              className="input"
              placeholder={editingId ? "برای تغییر، رمز تازه را بنویسید" : "دست‌کم ۸ کاراکتر"}
              autoComplete="new-password"
            />
          </div>

          <div className="field">
            <label htmlFor="u-role" className="label">
              نقش
            </label>
            <select
              id="u-role"
              value={form.role}
              onChange={(event) =>
                setForm((c) => ({ ...c, role: event.target.value === "owner" ? "owner" : "staff" }))
              }
              className="select"
            >
              <option value="staff">کارمند — فقط بخش‌های انتخاب‌شده</option>
              <option value="owner">مدیر — همهٔ بخش‌ها</option>
            </select>
          </div>

          {form.role === "staff" && (
            <div className="sm:col-span-2">
              <span className="label">دسترسی‌ها</span>
              <div className="mt-1 grid gap-2 sm:grid-cols-3">
                {PERMISSIONS.map((permission) => {
                  const checked = form.permissions.includes(permission);
                  return (
                    <label
                      key={permission}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-[0.78rem] transition ${
                        checked
                          ? "border-plum/40 bg-lilac-soft/60 text-plum-deep"
                          : "border-plum/12 bg-white text-ink-soft"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePermission(permission)}
                        className="accent-plum"
                      />
                      {PERMISSION_LABELS[permission]}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <label className="flex items-center gap-2 text-[0.78rem] text-ink-soft sm:col-span-2">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(event) => setForm((c) => ({ ...c, isActive: event.target.checked }))}
              className="accent-plum"
            />
            این کاربر بتواند وارد پنل شود
          </label>

          <div className="flex items-center gap-2 sm:col-span-2">
            <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
              {busy ? "در حال ذخیره…" : editingId ? "ذخیرهٔ تغییرها" : "ساخت کاربر"}
            </button>
          </div>
        </form>

        {(error || notice) && (
          <p
            role="alert"
            className={`mt-4 rounded-xl border px-3.5 py-2.5 text-[0.78rem] leading-6 ${
              error
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-goose/30 bg-mint/40 text-plum-deep"
            }`}
          >
            {error ?? notice}
          </p>
        )}
      </section>

      <section className="overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
        <div className="border-b border-plum/8 px-5 py-4">
          <h2 className="text-sm font-semibold text-plum-deep">کاربران پنل</h2>
        </div>

        {users.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-ink-soft">هنوز کاربری ساخته نشده است.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse">
              <thead>
                <tr className="text-[0.68rem] text-ink-soft/70">
                  <th className="px-5 py-3 text-start font-medium">نام</th>
                  <th className="px-4 py-3 text-start font-medium">نام کاربری</th>
                  <th className="px-4 py-3 text-start font-medium">نقش</th>
                  <th className="px-4 py-3 text-start font-medium">دسترسی‌ها</th>
                  <th className="px-4 py-3 text-start font-medium">وضعیت</th>
                  <th className="px-5 py-3 text-end font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/6">
                {users.map((user) => (
                  <tr key={user.id} className="text-[0.8rem]">
                    <td className="px-5 py-3 text-ink">
                      {user.name}
                      {user.id === currentUserId && (
                        <span className="ms-2 text-[0.64rem] text-ink-soft/70">(شما)</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-ink-soft" dir="ltr">
                      {user.username}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[0.65rem] ${
                          user.role === "owner"
                            ? "bg-plum text-white"
                            : "bg-lilac-soft text-plum-deep"
                        }`}
                      >
                        {user.role === "owner" ? "مدیر" : "کارمند"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[0.72rem] leading-6 text-ink-soft">
                      {user.role === "owner"
                        ? "همهٔ بخش‌ها"
                        : user.permissions.length > 0
                          ? user.permissions.map((item) => PERMISSION_LABELS[item]).join("، ")
                          : "بدون دسترسی"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[0.65rem] ${
                          user.isActive ? "bg-mint text-goose" : "bg-plum/10 text-ink-soft"
                        }`}
                      >
                        {user.isActive ? "فعال" : "بسته"}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(user)}
                          className="rounded-lg px-2 py-1 text-[0.7rem] text-plum hover:bg-lilac-soft"
                        >
                          ویرایش
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleActive(user)}
                          disabled={busy}
                          className="rounded-lg px-2 py-1 text-[0.7rem] text-ink-soft hover:bg-cream"
                        >
                          {user.isActive ? "بستن دسترسی" : "بازکردن دسترسی"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
