"use client";

import { useState } from "react";
import {
  MAX_SITE_CONTACTS,
  MAX_SITE_EMAILS,
  parseContacts,
  parseEmails,
  serializeContacts,
  serializeEmails,
  type SiteContact,
} from "@/lib/site-settings";

interface ContactsFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/** Editable contact people: name, phone and WhatsApp link per row. */
export function ContactsField({ value, onChange }: ContactsFieldProps) {
  const [contacts, setContacts] = useState<SiteContact[]>(() => parseContacts(value));

  const commit = (next: SiteContact[]) => {
    setContacts(next);
    onChange(serializeContacts(next));
  };

  const update = (index: number, patch: Partial<SiteContact>) => {
    commit(contacts.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const remove = (index: number) => commit(contacts.filter((_, i) => i !== index));

  const add = () => {
    if (contacts.length >= MAX_SITE_CONTACTS) return;
    commit([...contacts, { name: "", phone: "", whatsapp: "" }]);
  };

  return (
    <div className="space-y-3">
      {contacts.map((contact, index) => (
        <div key={index} className="rounded-2xl border border-plum/10 bg-cream/60 p-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[0.72rem] font-semibold text-plum-deep">نفر {index + 1}</p>
            <button
              type="button"
              onClick={() => remove(index)}
              className="text-[0.7rem] font-medium text-red-600 transition hover:text-red-700"
            >
              حذف این نفر
            </button>
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <input
              value={contact.name}
              onChange={(event) => update(index, { name: event.target.value })}
              maxLength={60}
              placeholder="نام؛ مثلاً خانم حسینی"
              className="input"
              aria-label={`نام نفر ${index + 1}`}
            />
            <input
              value={contact.phone}
              onChange={(event) => update(index, { phone: event.target.value })}
              maxLength={40}
              placeholder="شماره تماس؛ مثلاً ۰۹۱۲…"
              className="input"
              dir="ltr"
              inputMode="tel"
              aria-label={`شماره تماس نفر ${index + 1}`}
            />
          </div>
          <input
            value={contact.whatsapp}
            onChange={(event) => update(index, { whatsapp: event.target.value })}
            maxLength={300}
            placeholder="لینک واتساپ (خالی = ساخت خودکار از شماره)"
            className="input mt-2"
            dir="ltr"
            aria-label={`لینک واتساپ نفر ${index + 1}`}
          />
        </div>
      ))}

      {contacts.length < MAX_SITE_CONTACTS ? (
        <button
          type="button"
          onClick={add}
          className="rounded-full border border-plum/25 px-4 py-2 text-[0.78rem] font-semibold text-plum-deep transition hover:bg-plum hover:text-white"
        >
          + افزودن نفر
        </button>
      ) : (
        <p className="text-[0.7rem] leading-5 text-ink-soft">
          حداکثر {MAX_SITE_CONTACTS} نفر نمایش داده می‌شود.
        </p>
      )}
    </div>
  );
}

interface EmailsFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/** Editable site mailboxes: one address per row. */
export function EmailsField({ value, onChange }: EmailsFieldProps) {
  const [emails, setEmails] = useState<string[]>(() => parseEmails(value));

  const commit = (next: string[]) => {
    setEmails(next);
    onChange(serializeEmails(next));
  };

  const update = (index: number, next: string) => {
    commit(emails.map((email, i) => (i === index ? next : email)));
  };

  const remove = (index: number) => commit(emails.filter((_, i) => i !== index));

  const add = () => {
    if (emails.length >= MAX_SITE_EMAILS) return;
    commit([...emails, ""]);
  };

  return (
    <div className="space-y-3">
      {emails.map((email, index) => (
        <div key={index} className="flex items-center gap-2">
          <input
            value={email}
            onChange={(event) => update(index, event.target.value)}
            maxLength={160}
            placeholder="info@deytoday.ir"
            className="input flex-1"
            dir="ltr"
            inputMode="email"
            aria-label={`ایمیل ${index + 1}`}
          />
          <button
            type="button"
            onClick={() => remove(index)}
            className="shrink-0 text-[0.7rem] font-medium text-red-600 transition hover:text-red-700"
          >
            حذف
          </button>
        </div>
      ))}

      {emails.length < MAX_SITE_EMAILS ? (
        <button
          type="button"
          onClick={add}
          className="rounded-full border border-plum/25 px-4 py-2 text-[0.78rem] font-semibold text-plum-deep transition hover:bg-plum hover:text-white"
        >
          + افزودن ایمیل
        </button>
      ) : (
        <p className="text-[0.7rem] leading-5 text-ink-soft">
          حداکثر {MAX_SITE_EMAILS} ایمیل نمایش داده می‌شود.
        </p>
      )}
    </div>
  );
}
