"use client";

import { useEffect, useRef, useState } from "react";
import { t, type Locale } from "@/lib/i18n";

/**
 * «انتقادات و پیشنهادات» box on the public site. The button sits at the
 * bottom of the screen on the opposite side from the WhatsApp button.
 * Only the message text is required; name and phone stay optional.
 */
export function FeedbackWidget({ locale }: { locale: Locale }) {
  const [open, setOpen] = useState(false);
  const [faqOpen, setFaqOpen] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const faqPanelRef = useRef<HTMLDivElement | null>(null);
  const firstFieldRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open && !faqOpen) return;
    if (open) firstFieldRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setFaqOpen(false);
      }
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (panelRef.current && target && !panelRef.current.contains(target)) setOpen(false);
      if (faqPanelRef.current && target && !faqPanelRef.current.contains(target)) setFaqOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open, faqOpen]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!message.trim()) {
      setError(t(locale, "feedback.messageRequired"));
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ firstName, lastName, phone, message, locale }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? t(locale, "feedback.failed"));
        return;
      }
      setSent(true);
      setFirstName("");
      setLastName("");
      setPhone("");
      setMessage("");
    } catch {
      setError(t(locale, "feedback.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pointer-events-none fixed bottom-4 z-40 start-4 print:hidden" dir={locale === "en" ? "ltr" : "rtl"}>
      <div className="flex flex-col items-start gap-2">
        {faqOpen && (
          <div
            ref={faqPanelRef}
            role="dialog"
            aria-label={t(locale, "faq.title")}
            className="pointer-events-auto mb-1 max-h-[min(70vh,480px)] w-[min(92vw,340px)] overflow-y-auto rounded-3xl border border-plum/15 bg-white p-4 shadow-[0_24px_60px_-24px_rgba(74,18,70,0.65)]"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-[0.95rem] font-semibold text-plum-deep">{t(locale, "faq.title")}</p>
              <button
                type="button"
                onClick={() => setFaqOpen(false)}
                aria-label={t(locale, "feedback.close")}
                className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-ink-soft transition hover:bg-plum/8 hover:text-plum-deep"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M5 5l14 14M19 5L5 19" />
                </svg>
              </button>
            </div>
            <dl className="mt-3 space-y-4">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n}>
                  <dt className="text-[0.82rem] font-semibold leading-6 text-plum-deep">
                    {t(locale, `faq.q${n}` as never)}
                  </dt>
                  <dd className="mt-1 text-[0.78rem] leading-6 text-ink-soft">
                    {t(locale, `faq.a${n}` as never)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            setFaqOpen((value) => !value);
            if (!faqOpen) setOpen(false);
          }}
          aria-expanded={faqOpen}
          aria-label={t(locale, "faq.title")}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-[0.78rem] font-semibold text-plum-deep shadow-[0_14px_30px_-14px_rgba(74,18,70,0.6)] ring-1 ring-plum/15 transition hover:bg-plum hover:text-white"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
            <circle cx="12" cy="12" r="10" />
            <path d="M12 17h.01" />
          </svg>
          {t(locale, "faq.button")}
        </button>
      </div>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="false"
          aria-label={t(locale, "feedback.title")}
          className="pointer-events-auto mb-3 w-[min(92vw,340px)] rounded-3xl border border-plum/15 bg-white p-4 shadow-[0_24px_60px_-24px_rgba(74,18,70,0.65)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[0.95rem] font-semibold text-plum-deep">{t(locale, "feedback.title")}</p>
              <p className="mt-1 text-[0.72rem] leading-5 text-ink-soft">{t(locale, "feedback.hint")}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t(locale, "feedback.close")}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-ink-soft transition hover:bg-plum/8 hover:text-plum-deep"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M5 5l14 14M19 5L5 19" />
              </svg>
            </button>
          </div>

          {sent ? (
            <div className="mt-4 rounded-2xl border border-goose/30 bg-mint/40 px-4 py-3 text-[0.8rem] leading-6 text-plum-deep">
              {t(locale, "feedback.thanks")}
            </div>
          ) : (
            <form onSubmit={submit} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="fb-first" className="mb-1 block text-[0.7rem] font-medium text-ink-soft">
                    {t(locale, "feedback.firstName")} <span className="text-ink-soft/60">({t(locale, "feedback.optional")})</span>
                  </label>
                  <input
                    id="fb-first"
                    ref={firstFieldRef}
                    value={firstName}
                    onChange={(event) => setFirstName(event.target.value)}
                    maxLength={80}
                    className="w-full rounded-xl border border-plum/15 bg-cream/60 px-3 py-2 text-[0.8rem] text-ink outline-none transition focus:border-plum/40 focus:bg-white"
                  />
                </div>
                <div>
                  <label htmlFor="fb-last" className="mb-1 block text-[0.7rem] font-medium text-ink-soft">
                    {t(locale, "feedback.lastName")} <span className="text-ink-soft/60">({t(locale, "feedback.optional")})</span>
                  </label>
                  <input
                    id="fb-last"
                    value={lastName}
                    onChange={(event) => setLastName(event.target.value)}
                    maxLength={80}
                    className="w-full rounded-xl border border-plum/15 bg-cream/60 px-3 py-2 text-[0.8rem] text-ink outline-none transition focus:border-plum/40 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="fb-phone" className="mb-1 block text-[0.7rem] font-medium text-ink-soft">
                  {t(locale, "feedback.phone")} <span className="text-ink-soft/60">({t(locale, "feedback.optional")})</span>
                </label>
                <input
                  id="fb-phone"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  maxLength={32}
                  dir="ltr"
                  inputMode="tel"
                  autoComplete="tel"
                  className="w-full rounded-xl border border-plum/15 bg-cream/60 px-3 py-2 text-right text-[0.8rem] text-ink outline-none transition focus:border-plum/40 focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="fb-message" className="mb-1 block text-[0.7rem] font-medium text-ink-soft">
                  {t(locale, "feedback.message")} *
                </label>
                <textarea
                  id="fb-message"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  maxLength={2000}
                  rows={4}
                  required
                  placeholder={t(locale, "feedback.messagePlaceholder")}
                  className="w-full resize-none rounded-xl border border-plum/15 bg-cream/60 px-3 py-2 text-[0.8rem] leading-6 text-ink outline-none transition focus:border-plum/40 focus:bg-white"
                />
              </div>

              {error && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[0.74rem] leading-5 text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-full bg-plum px-4 py-2.5 text-[0.8rem] font-semibold text-cream shadow-[0_12px_24px_-14px_rgba(74,18,70,0.8)] transition hover:bg-plum-deep disabled:opacity-60"
              >
                {busy ? t(locale, "feedback.sending") : t(locale, "feedback.send")}
              </button>
            </form>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          setOpen((value) => !value);
          setSent(false);
          setError(null);
          if (!open) setFaqOpen(false);
        }}
        aria-expanded={open}
        aria-label={t(locale, "feedback.title")}
        className="pointer-events-auto mt-2 inline-flex items-center gap-2 rounded-full bg-white px-4 py-3 text-[0.82rem] font-semibold text-plum-deep shadow-[0_16px_34px_-16px_rgba(74,18,70,0.65)] ring-1 ring-plum/15 transition hover:bg-plum hover:text-white"
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z" />
        </svg>
        {t(locale, "feedback.button")}
      </button>
    </div>
  );
}
