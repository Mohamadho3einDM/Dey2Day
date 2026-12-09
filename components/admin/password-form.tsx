"use client";

import { useState } from "react";

/** Lets the owner change the admin panel password from the settings page. */
export function PasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setDone(false);

    try {
      const response = await fetch("/api/admin/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string }
        | null;

      if (!response.ok) {
        setError(data?.error ?? "تغییر رمز ناموفق بود.");
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setDone(true);
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6">
      <div className="border-b border-plum/8 pb-4">
        <h2 className="text-sm font-semibold text-plum-deep">رمز پنل ادمین</h2>
        <p className="mt-1 text-[0.72rem] leading-6 text-ink-soft">
          برای تغییر رمز، رمز فعلی را وارد کنید. رمز تازه باید دست‌کم ۸ کاراکتر باشد.
        </p>
      </div>

      <form onSubmit={submit} className="mt-5 grid gap-5 sm:grid-cols-2">
        <div className="field sm:col-span-2">
          <label htmlFor="current-password" className="label">
            رمز فعلی
          </label>
          <input
            id="current-password"
            type="password"
            dir="ltr"
            autoComplete="current-password"
            className="input"
            value={currentPassword}
            onChange={(event) => {
              setCurrentPassword(event.target.value);
              setDone(false);
            }}
          />
        </div>

        <div className="field">
          <label htmlFor="new-password" className="label">
            رمز تازه
          </label>
          <input
            id="new-password"
            type="password"
            dir="ltr"
            autoComplete="new-password"
            className="input"
            value={newPassword}
            onChange={(event) => {
              setNewPassword(event.target.value);
              setDone(false);
            }}
          />
        </div>

        <div className="field">
          <label htmlFor="confirm-password" className="label">
            تکرار رمز تازه
          </label>
          <input
            id="confirm-password"
            type="password"
            dir="ltr"
            autoComplete="new-password"
            className="input"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              setDone(false);
            }}
          />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[0.8rem] leading-6 text-red-700 sm:col-span-2"
          >
            {error}
          </p>
        )}

        {done && (
          <p
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[0.8rem] leading-6 text-emerald-800 sm:col-span-2"
          >
            رمز تغییر کرد. از این به بعد با رمز تازه وارد شوید.
          </p>
        )}

        <button
          type="submit"
          className="btn btn-primary btn-sm justify-self-start sm:col-span-2"
          disabled={saving}
        >
          {saving ? "در حال ذخیره…" : "ذخیرهٔ رمز تازه"}
        </button>
      </form>
    </section>
  );
}
