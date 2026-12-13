"use client";

import { useEffect, useState } from "react";

/** Lets the site owner set the panic («رمز زاپاس») password used when mail fails. */
export function BackupPasswordForm() {
  const [password, setPassword] = useState("");
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/backup-password")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setConfigured(Boolean(d?.configured)))
      .catch(() => setConfigured(null));
  }, []);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (password.length < 8) {
      setError("رمز زاپاس باید دست‌کم ۸ کاراکتر باشد.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/admin/backup-password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "ذخیرهٔ رمز زاپاس ناموفق بود.");
        return;
      }
      setPassword("");
      setConfigured(true);
      setNotice("رمز زاپاس ذخیره شد.");
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  };

  if (configured === null) return null;

  return (
    <form onSubmit={submit} className="mt-4 space-y-3">
      <div className="field">
        <label htmlFor="backup-password" className="label">
          رمز زاپاس (ورود وقتی ایمیل نمی‌رسد)
        </label>
        <input
          id="backup-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="input"
          placeholder={configured ? "رمز تازه بگذارید تا عوض شود" : "دست‌کم ۸ کاراکتر"}
          autoComplete="new-password"
        />
        <p className="text-[0.66rem] leading-5 text-ink-soft/70">
          {configured
            ? "رمز زاپاس تعیین شده است. با گذاشتن رمز تازه عوض می‌شود."
            : "هنوز رمز زاپاس تعیین نشده است. اگر ایمیل‌ها نرسند، ورود قفل می‌شود."}
        </p>
      </div>
      {(error || notice) && (
        <p
          role="alert"
          className={`rounded-xl border px-3.5 py-2.5 text-[0.78rem] leading-6 ${
            error ? "border-red-200 bg-red-50 text-red-700" : "border-goose/30 bg-mint/40 text-plum-deep"
          }`}
        >
          {error ?? notice}
        </p>
      )}
      <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
        {busy ? "در حال ذخیره…" : "ذخیرهٔ رمز زاپاس"}
      </button>
    </form>
  );
}
