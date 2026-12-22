"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  SETTINGS_GROUPS,
  type SettingsField,
  type SiteSettings,
} from "@/lib/site-settings";
import { FaqItemsField } from "./faq-items-field";
import { ContactsField, EmailsField } from "./contact-items-field";
import { HeroSlidesField } from "./hero-slides-field";
import { ImageField } from "./image-field";
import { PackItemsField } from "./pack-items-field";
import { SeasonPicker } from "./season-picker";
import { TestimonialsField } from "./testimonials-field";

interface SettingsFormProps {
  initial: SiteSettings;
}

export function SettingsForm({ initial }: SettingsFormProps) {
  const router = useRouter();
  const [values, setValues] = useState<SiteSettings>(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = (key: keyof SiteSettings, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setSaved(false);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await response.json().catch(() => null)) as
        | { settings?: SiteSettings; error?: string }
        | null;

      if (!response.ok) {
        setError(data?.error ?? "ذخیرهٔ تنظیمات ناموفق بود.");
        return;
      }

      if (data?.settings) setValues(data.settings);
      setSaved(true);
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      {SETTINGS_GROUPS.map((group) => (
        <section
          key={group.id}
          className="rounded-3xl border border-plum/10 bg-white/80 p-5 md:p-6"
        >
          <div className="border-b border-plum/8 pb-4">
            <h2 className="text-sm font-semibold text-plum-deep">{group.title}</h2>
            <p className="mt-1 text-[0.72rem] leading-6 text-ink-soft">{group.description}</p>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            {group.fields.map((field) => {
              if (
                field.kind === "season" ||
                field.kind === "hero-slides" ||
                field.kind === "image" ||
                field.kind === "packs" ||
                field.kind === "faq" ||
                field.kind === "contacts" ||
                field.kind === "emails" ||
                field.kind === "testimonials"
              ) {
                return (
                  <div key={field.key} className="field sm:col-span-2">
                    <label className="label">{field.label}</label>
                    {field.kind === "season" ? (
                      <SeasonPicker
                        value={values.seasonalTheme}
                        onChange={(value) => update("seasonalTheme", value)}
                      />
                    ) : field.kind === "hero-slides" ? (
                      <HeroSlidesField
                        value={values.heroSlides}
                        onChange={(value) => update("heroSlides", value)}
                      />
                    ) : field.kind === "image" ? (
                      <ImageField
                        value={values[field.key]}
                        onChange={(value) => update(field.key, value)}
                        fallback={initial[field.key]}
                      />
                    ) : field.kind === "faq" ? (
                      <FaqItemsField
                        value={values[field.key]}
                        onChange={(value) => update(field.key, value)}
                      />
                    ) : field.kind === "contacts" ? (
                      <ContactsField
                        value={values[field.key]}
                        onChange={(value) => update(field.key, value)}
                      />
                    ) : field.kind === "emails" ? (
                      <EmailsField
                        value={values[field.key]}
                        onChange={(value) => update(field.key, value)}
                      />
                    ) : field.kind === "testimonials" ? (
                      <TestimonialsField
                        value={values[field.key]}
                        onChange={(value) => update(field.key, value)}
                      />
                    ) : (
                      <PackItemsField
                        value={values[field.key]}
                        onChange={(value) => update(field.key, value)}
                      />
                    )}
                    {field.hint && (
                      <p className="text-[0.68rem] leading-5 text-ink-soft/80">
                        {field.hint}
                      </p>
                    )}
                  </div>
                );
              }

              return (
                <Field
                  key={field.key}
                  field={field}
                  value={values[field.key]}
                  onChange={(value) => update(field.key, value)}
                />
              );
            })}
          </div>
        </section>
      ))}

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[0.8rem] leading-6 text-red-700"
        >
          {error}
        </p>
      )}

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-plum/10 bg-cream/95 px-5 py-3 backdrop-blur lg:ps-[288px]">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4">
          <p className="text-[0.72rem] text-ink-soft" aria-live="polite">
            {saved ? "تغییرات ذخیره شد و در سایت اعمال شد." : "تغییرات بلافاصله روی سایت اعمال می‌شود."}
          </p>
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            {saving ? "در حال ذخیره…" : "ذخیرهٔ تغییرات"}
          </button>
        </div>
      </div>
    </form>
  );
}

function Field({
  field,
  value,
  onChange,
}: {
  field: SettingsField;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = `setting-${field.key}`;

  return (
    <div className={`field ${field.kind === "textarea" ? "sm:col-span-2" : ""}`}>
      <label htmlFor={id} className="label">
        {field.label}
      </label>

      {field.kind === "textarea" ? (
        <textarea
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="textarea"
          placeholder={field.placeholder}
          rows={field.key === "atelierStory" ? 6 : 3}
        />
      ) : (
        <input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="input"
          placeholder={field.placeholder}
          dir={field.ltr ? "ltr" : undefined}
          inputMode={field.key === "phone" ? "tel" : undefined}
        />
      )}

      {field.hint && <p className="text-[0.68rem] leading-5 text-ink-soft/80">{field.hint}</p>}
    </div>
  );
}
