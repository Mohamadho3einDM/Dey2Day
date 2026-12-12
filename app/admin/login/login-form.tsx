"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        setError(data?.error ?? "ورود ناموفق بود.");
        setLoading(false);
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-8 space-y-4">
      <div className="field">
        <label htmlFor="admin-username" className="label">
          نام کاربری
        </label>
        <input
          id="admin-username"
          type="text"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          className="input"
          dir="ltr"
          placeholder="maryam"
          autoComplete="username"
        />
        <p className="text-[0.66rem] leading-5 text-ink-soft/70">
          برای ورود با گذرواژهٔ مدیر، این فیلد را خالی بگذارید.
        </p>
      </div>

      <div className="field">
        <label htmlFor="admin-password" className="label">
          گذرواژه
        </label>
        <div className="relative">
          <input
            id="admin-password"
            type={visible ? "text" : "password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="input pe-12"
            placeholder="••••••••"
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            className="absolute end-3 top-1/2 -translate-y-1/2 text-ink-soft/60 transition hover:text-plum"
            aria-label={visible ? "پنهان‌کردن گذرواژه" : "نمایش گذرواژه"}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              {visible ? (
                <>
                  <path d="M3 3l18 18" />
                  <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                  <path d="M9.9 5.2A10.6 10.6 0 0 1 12 5c5 0 9 4.5 10 7-.4 1-1.2 2.2-2.3 3.4" />
                  <path d="M6.1 6.6C3.9 8.2 2.5 10.3 2 12c1 2.5 5 7 10 7 1.6 0 3.1-.4 4.4-1.1" />
                </>
              ) : (
                <>
                  <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                  <circle cx="12" cy="12" r="3" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[0.8rem] leading-6 text-red-700"
        >
          {error}
        </p>
      )}

      <button type="submit" className="btn btn-primary w-full" disabled={loading}>
        {loading ? "در حال بررسی…" : "ورود به پنل"}
      </button>
    </form>
  );
}
