"use client";

import { useState } from "react";
import {
  MAX_FAQ_ITEMS,
  parseFaqItems,
  serializeFaqItems,
  type FaqItem,
} from "@/lib/site-settings";

interface FaqItemsFieldProps {
  value: string;
  onChange: (value: string) => void;
}

/** Editable «سوالات متداول» list: one question and one answer per row. */
export function FaqItemsField({ value, onChange }: FaqItemsFieldProps) {
  const [items, setItems] = useState<FaqItem[]>(() => parseFaqItems(value));

  const commit = (next: FaqItem[]) => {
    setItems(next);
    onChange(serializeFaqItems(next));
  };

  const update = (index: number, patch: Partial<FaqItem>) => {
    commit(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const remove = (index: number) => commit(items.filter((_, i) => i !== index));

  const add = () => {
    if (items.length >= MAX_FAQ_ITEMS) return;
    commit([...items, { q: "", a: "" }]);
  };

  return (
    <div className="space-y-3">
      {items.map((item, index) => (
        <div
          key={index}
          className="rounded-2xl border border-plum/10 bg-cream/60 p-3"
        >
          <div className="flex items-center justify-between gap-3">
            <p className="text-[0.72rem] font-semibold text-plum-deep">
              سؤال {index + 1}
            </p>
            <button
              type="button"
              onClick={() => remove(index)}
              className="text-[0.7rem] font-medium text-red-600 transition hover:text-red-700"
            >
              حذف این سؤال
            </button>
          </div>
          <input
            value={item.q}
            onChange={(event) => update(index, { q: event.target.value })}
            maxLength={200}
            placeholder="متن سؤال…"
            className="input mt-2"
            aria-label={`سؤال ${index + 1}`}
          />
          <textarea
            value={item.a}
            onChange={(event) => update(index, { a: event.target.value })}
            maxLength={600}
            placeholder="متن جواب…"
            rows={3}
            className="textarea mt-2"
            aria-label={`جواب سؤال ${index + 1}`}
          />
        </div>
      ))}

      {items.length < MAX_FAQ_ITEMS ? (
        <button
          type="button"
          onClick={add}
          className="rounded-full border border-plum/25 px-4 py-2 text-[0.78rem] font-semibold text-plum-deep transition hover:bg-plum hover:text-white"
        >
          + افزودن سؤال
        </button>
      ) : (
        <p className="text-[0.7rem] leading-5 text-ink-soft">
          حداکثر {MAX_FAQ_ITEMS} سؤال نمایش داده می‌شود.
        </p>
      )}
    </div>
  );
}
