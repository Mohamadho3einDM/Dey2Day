"use client";

import { useState } from "react";
import { ImageField } from "@/components/admin/image-field";
import {
  DEFAULT_INVOICE_TEMPLATE,
  INVOICE_BLOCK_LABELS,
  INVOICE_LAYER_TYPE_LABELS,
  INVOICE_TOKENS,
  MAX_INVOICE_LAYERS,
  defaultInvoiceLayer,
  defaultTemplateForType,
  type InvoiceBlockId,
  type InvoiceLayer,
  type InvoiceLayerType,
  type InvoiceTemplate,
} from "@/lib/accounting/invoice-template";
import type { InvoiceTemplateMap } from "@/lib/accounting/invoice-template-store";
import {
  DEFAULT_INVOICE_TYPE,
  INVOICE_TYPES,
  invoiceTaxEnabled,
  invoiceTypeDef,
  type InvoiceTypeId,
} from "@/lib/accounting/invoice-types";
import type { Invoice } from "@/lib/accounting/types";
import { InvoiceDocument } from "./invoice-document";
import { InvoicePrintStyles } from "./invoice-print-styles";

/** One made-up invoice for the live preview; it is never saved. */
function sampleInvoiceFor(typeId: InvoiceTypeId): Invoice {
  const subtotal = 1250000;
  const discount = 50000;
  const taxable = subtotal - discount;
  const tax = invoiceTaxEnabled(typeId, true) ? Math.round(taxable * 0.1) : 0;
  const total = taxable + tax;
  const paid = 500000;
  const details: Record<string, string> = {};
  for (const field of invoiceTypeDef(typeId).fields) {
    details[field.id] =
      field.group === "seller" ? "قنادی دی — نمونه" : `نمونه ${field.label}`;
  }
  return {
  id: "sample",
  number: 1042,
  type: typeId,
  details,
  customerId: null,
  customerName: "خانم رضایی",
  customerCode: "C-1001",
  customerPhone: "۰۹۱۲ ۰۰۰ ۰۰۰۰",
  issueDate: "2026-12-25",
  deliveryDate: "2026-12-26",
  deliveryTime: "18:00",
  note: "تحویل پنجشنبه، بسته‌بندی هدیه",
  subtotal,
  discount,
  tax,
  total,
  paid,
  balance: total - paid,
  previousBalance: 0,
  carryPrevious: false,
  status: "issued",
  createdByName: "مدیر",
  createdAt: "",
  updatedAt: "",
  items: [
    {
      id: "sample-1",
      invoiceId: "sample",
      productId: null,
      category: "کیک",
      title: "کیک بنفشهٔ دی",
      unit: "عدد",
      quantity: 2,
      layers: 2,
      flavor: "شکلات و فندق",
      weightGrams: 1500,
      unitPrice: 450000,
      discount: 0,
      lineTotal: 900000,
      sortOrder: 0,
    },
    {
      id: "sample-2",
      invoiceId: "sample",
      productId: null,
      category: "نان",
      title: "کروسان کره",
      unit: "عدد",
      quantity: 5,
      layers: 0,
      flavor: "",
      weightGrams: 0,
      unitPrice: 70000,
      discount: 0,
      lineTotal: 350000,
      sortOrder: 1,
    },
  ],
  payments: [],
  customerKind: "person",
  customerPhone2: "",
  customerAddress: "",
  orderNumber: null,
  orderNote: "",
  orderTitle: "",
  orderCakeText: "",
  orderDeliveryDate: "",
  orderDeliveryTime: "",
  recipientName: "",
  recipientPhone: "",
  };
}

const LAYER_BUTTONS: InvoiceLayerType[] = ["text", "image", "box", "line"];

function Num({
  label,
  value,
  set,
  min,
  max,
  step = 1,
}: {
  label: string;
  value: number;
  set: (value: number) => void;
  min: number;
  max: number;
  step?: number;
}) {
  return (
    <label className="field">
      <span className="label text-[0.7rem]">{label}</span>
      <input
        type="number"
        dir="ltr"
        className="input py-2 text-[0.8rem]"
        value={Number.isFinite(value) ? value : 0}
        min={min}
        max={max}
        step={step}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (!Number.isFinite(next)) return;
          set(Math.min(max, Math.max(min, next)));
        }}
      />
    </label>
  );
}

function ColorField({
  label,
  value,
  set,
}: {
  label: string;
  value: string;
  set: (value: string) => void;
}) {
  return (
    <label className="field">
      <span className="label text-[0.7rem]">{label}</span>
      <span className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(event) => set(event.target.value)}
          className="h-9 w-12 cursor-pointer rounded-lg border border-plum/15 bg-white p-1"
        />
        <span dir="ltr" className="text-[0.72rem] text-ink-soft">
          {value}
        </span>
      </span>
    </label>
  );
}

interface InvoiceTemplateBuilderProps {
  initial: InvoiceTemplateMap;
}

export function InvoiceTemplateBuilder({ initial }: InvoiceTemplateBuilderProps) {
  const [templates, setTemplates] = useState<InvoiceTemplateMap>(initial);
  const [activeType, setActiveType] = useState<InvoiceTypeId>(DEFAULT_INVOICE_TYPE);
  const template = templates[activeType];
  const setTemplate = (
    updater: InvoiceTemplate | ((current: InvoiceTemplate) => InvoiceTemplate),
  ) => {
    setTemplates((all) => ({
      ...all,
      [activeType]:
        typeof updater === "function"
          ? (updater as (current: InvoiceTemplate) => InvoiceTemplate)(all[activeType])
          : updater,
    }));
    setSaved(false);
  };
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected = template.layers.find((layer) => layer.id === selectedId) ?? null;

  const patch = (value: Partial<InvoiceTemplate>) => {
    setTemplate((current) => ({ ...current, ...value }));
    setSaved(false);
  };

  const patchLayer = (id: string, value: Partial<InvoiceLayer>) => {
    setTemplate((current) => ({
      ...current,
      layers: current.layers.map((layer) => (layer.id === id ? { ...layer, ...value } : layer)),
    }));
    setSaved(false);
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= template.blocks.length) return;
    const blocks = [...template.blocks];
    [blocks[index], blocks[target]] = [blocks[target], blocks[index]];
    patch({ blocks });
  };

  const toggleBlock = (id: InvoiceBlockId, visible: boolean) => {
    patch({ blocks: template.blocks.map((block) => (block.id === id ? { ...block, visible } : block)) });
  };

  const addLayer = (type: InvoiceLayerType) => {
    if (template.layers.length >= MAX_INVOICE_LAYERS) {
      setError(`حداکثر ${MAX_INVOICE_LAYERS} لایه مجاز است.`);
      return;
    }
    setError(null);
    const layer = defaultInvoiceLayer(type, template.layers.length);
    setTemplate((current) => ({ ...current, layers: [...current.layers, layer] }));
    setSelectedId(layer.id);
    setSaved(false);
  };

  const removeLayer = (id: string) => {
    setTemplate((current) => ({ ...current, layers: current.layers.filter((layer) => layer.id !== id) }));
    if (selectedId === id) setSelectedId(null);
    setSaved(false);
  };

  const moveLayer = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= template.layers.length) return;
    const layers = [...template.layers];
    [layers[index], layers[target]] = [layers[target], layers[index]];
    setTemplate((current) => ({ ...current, layers }));
    setSaved(false);
  };

  const switchType = (type: InvoiceTypeId) => {
    setActiveType(type);
    setSelectedId(null);
    setError(null);
    setSaved(false);
  };

  const resetTemplate = () => {
    setTemplate(defaultTemplateForType(activeType));
    setSelectedId(null);
    setError(null);
    setSaved(false);
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const response = await fetch("/api/admin/accounting/invoice-template", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: activeType, template }),
      });
      const data = (await response.json().catch(() => null)) as
        | { template?: InvoiceTemplate; error?: string }
        | null;
      if (!response.ok || !data?.template) {
        setError(data?.error ?? "ذخیرهٔ قالب فاکتور ناموفق بود.");
        return;
      }
      setTemplates((all) => ({ ...all, [activeType]: data.template! }));
      setSaved(true);
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-w-0">
      <InvoicePrintStyles />

      <div className="no-print rounded-3xl border border-plum/10 bg-white/80 p-4">
        <p className="text-[0.78rem] font-semibold text-plum-deep">نوع فاکتور</p>
        <p className="mt-1 text-[0.7rem] leading-5 text-ink-soft">
          هر نوع فاکتور قالب چاپی جدا دارد. نوع را انتخاب کنید و قالب همان نوع را عوض کنید.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {INVOICE_TYPES.map((type) => {
            const active = type.id === activeType;
            return (
              <button
                key={type.id}
                type="button"
                onClick={() => switchType(type.id)}
                className={`rounded-xl border px-3 py-1.5 text-[0.76rem] transition ${
                  active
                    ? "border-plum bg-plum text-white"
                    : "border-plum/15 bg-white text-ink-soft hover:border-plum/40"
                }`}
              >
                {type.label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[0.7rem] text-ink-soft">{invoiceTypeDef(activeType).description}</p>
      </div>

      <div className="no-print mt-4 flex flex-wrap items-center justify-end gap-2">
        {saved && <span className="text-[0.78rem] text-goose">قالب این نوع فاکتور ذخیره شد.</span>}
        <button type="button" onClick={resetTemplate} disabled={saving} className="btn btn-ghost btn-sm">
          بازگشت به قالب پیش‌فرض
        </button>
        <button type="button" onClick={save} disabled={saving} className="btn btn-primary btn-sm">
          {saving ? "در حال ذخیره…" : "ذخیرهٔ قالب فاکتور"}
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="no-print mt-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[0.82rem] leading-6 text-red-700"
        >
          {error}
        </p>
      )}

      <div className="mt-5 grid min-w-0 gap-6 xl:grid-cols-[minmax(0,470px)_minmax(0,1fr)]">
        <div className="no-print min-w-0 space-y-5">
          <section className="rounded-3xl border border-plum/10 bg-white/80 p-5">
            <h2 className="text-sm font-semibold text-plum-deep">نوشته‌های سربرگ و فوتر</h2>
            <p className="mt-1 text-[0.72rem] leading-6 text-ink-soft">
              متن‌هایی که بالای فاکتور و در پایین آن چاپ می‌شوند. متن خالی، آن خط را حذف می‌کند.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="field sm:col-span-2">
                <span className="label">نام بالای فاکتور</span>
                <input
                  value={template.businessName}
                  onChange={(event) => patch({ businessName: event.target.value })}
                  className="input py-2 text-[0.82rem]"
                  maxLength={80}
                />
              </label>
              <label className="field sm:col-span-2">
                <span className="label">زیرعنوان</span>
                <input
                  value={template.businessTagline}
                  onChange={(event) => patch({ businessTagline: event.target.value })}
                  className="input py-2 text-[0.82rem]"
                  maxLength={120}
                  placeholder="قنادی دی — آرشیو و کارگاه"
                />
              </label>
              <label className="field">
                <span className="label">نشانی یا شهر</span>
                <input
                  value={template.businessLocation}
                  onChange={(event) => patch({ businessLocation: event.target.value })}
                  className="input py-2 text-[0.82rem]"
                  maxLength={120}
                  placeholder="مازندران، تنکابن"
                />
              </label>
              <label className="field">
                <span className="label">عنوان سند</span>
                <input
                  value={template.docTitle}
                  onChange={(event) => patch({ docTitle: event.target.value })}
                  className="input py-2 text-[0.82rem]"
                  maxLength={80}
                  placeholder="فاکتور فروش"
                />
              </label>
              <label className="field sm:col-span-2">
                <span className="label">متن پایانی فوتر</span>
                <textarea
                  value={template.footerText}
                  onChange={(event) => patch({ footerText: event.target.value })}
                  className="textarea text-[0.82rem]"
                  rows={2}
                  maxLength={300}
                />
              </label>

              <div className="field">
                <span className="label">چیدمان سربرگ</span>
                <select
                  value={template.headerLayout}
                  onChange={(event) =>
                    patch({ headerLayout: event.target.value === "center" ? "center" : "split" })
                  }
                  className="select py-2 text-[0.82rem]"
                >
                  <option value="split">دو طرفه (لوگو یک طرف، شماره طرف دیگر)</option>
                  <option value="center">وسط‌چین</option>
                </select>
              </div>

              <label className="flex items-center gap-2 self-end py-2 text-[0.78rem] text-ink-soft">
                <input
                  type="checkbox"
                  checked={template.showLogo}
                  onChange={(event) => patch({ showLogo: event.target.checked })}
                  className="size-4 rounded border-plum/30"
                />
                نمایش لوگو در سربرگ
              </label>

              <div className="field sm:col-span-2">
                <span className="label">تصویر لوگو</span>
                <ImageField
                  value={template.logoUrl}
                  onChange={(value) => patch({ logoUrl: value || DEFAULT_INVOICE_TEMPLATE.logoUrl })}
                  fallback="/brand/dey-logo-256.webp"
                />
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-plum/10 bg-white/80 p-5">
            <h2 className="text-sm font-semibold text-plum-deep">جای بخش‌های فاکتور</h2>
            <p className="mt-1 text-[0.72rem] leading-6 text-ink-soft">
              ترتیب بخش‌ها را با دکمه‌های بالا و پایین عوض کنید. با برداشتن تیک، آن بخش از فاکتور
              حذف می‌شود.
            </p>
            <ul className="mt-4 space-y-2">
              {template.blocks.map((block, index) => (
                <li
                  key={block.id}
                  className="flex items-center gap-2 rounded-2xl border border-plum/10 bg-cream/40 px-3 py-2"
                >
                  <input
                    type="checkbox"
                    checked={block.visible}
                    onChange={(event) => toggleBlock(block.id, event.target.checked)}
                    className="size-4 rounded border-plum/30"
                    aria-label={`نمایش ${INVOICE_BLOCK_LABELS[block.id]}`}
                  />
                  <span className="min-w-0 flex-1 text-[0.78rem] text-ink">
                    {INVOICE_BLOCK_LABELS[block.id]}
                  </span>
                  <button
                    type="button"
                    onClick={() => moveBlock(index, -1)}
                    disabled={index === 0}
                    className="grid h-7 w-7 place-items-center rounded-lg border border-plum/15 bg-white text-plum-deep disabled:opacity-30"
                    aria-label="بالا"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => moveBlock(index, 1)}
                    disabled={index === template.blocks.length - 1}
                    className="grid h-7 w-7 place-items-center rounded-lg border border-plum/15 bg-white text-plum-deep disabled:opacity-30"
                    aria-label="پایین"
                  >
                    ↓
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-3xl border border-plum/10 bg-white/80 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-plum-deep">لایه‌ها</h2>
                <p className="mt-1 text-[0.72rem] leading-6 text-ink-soft">
                  متن، تصویر، کادر یا خط را روی برگهٔ فاکتور بگذارید. جای هر لایه با درصد از
                  گوشهٔ بالا-چپ برگهٔ A4 حساب می‌شود. لایه‌ها روی نوشته‌های فاکتور قرار می‌گیرند.
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {LAYER_BUTTONS.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => addLayer(type)}
                  className="btn btn-ghost btn-sm"
                >
                  + {INVOICE_LAYER_TYPE_LABELS[type]}
                </button>
              ))}
            </div>

            {template.layers.length === 0 ? (
              <p className="mt-4 rounded-2xl bg-cream/50 px-4 py-3 text-[0.76rem] text-ink-soft">
                هنوز لایه‌ای اضافه نشده است.
              </p>
            ) : (
              <ul className="mt-4 space-y-2">
                {template.layers.map((layer, index) => {
                  const active = layer.id === selectedId;
                  return (
                    <li
                      key={layer.id}
                      className={`flex items-center gap-2 rounded-2xl border px-3 py-2 ${
                        active ? "border-plum bg-lilac-soft/60" : "border-plum/10 bg-cream/40"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedId(active ? null : layer.id)}
                        className="min-w-0 flex-1 text-start text-[0.78rem] text-ink"
                      >
                        <span className="block truncate font-medium">{layer.name}</span>
                        <span className="mt-0.5 block text-[0.66rem] text-ink-soft">
                          {INVOICE_LAYER_TYPE_LABELS[layer.type]}
                          {layer.printOnly ? " — فقط چاپ" : ""}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => moveLayer(index, -1)}
                        disabled={index === 0}
                        className="grid h-7 w-7 place-items-center rounded-lg border border-plum/15 bg-white text-plum-deep disabled:opacity-30"
                        aria-label="لایه به بالا"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => moveLayer(index, 1)}
                        disabled={index === template.layers.length - 1}
                        className="grid h-7 w-7 place-items-center rounded-lg border border-plum/15 bg-white text-plum-deep disabled:opacity-30"
                        aria-label="لایه به پایین"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => removeLayer(layer.id)}
                        className="text-[0.7rem] text-red-700/80 transition hover:text-red-700"
                      >
                        حذف
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {selected && (
              <div className="mt-4 rounded-2xl border border-plum/15 bg-lilac-soft/40 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[0.82rem] font-semibold text-plum-deep">
                    ویرایش {INVOICE_LAYER_TYPE_LABELS[selected.type]}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="text-[0.7rem] text-ink-soft underline-offset-4 hover:text-plum hover:underline"
                  >
                    بستن
                  </button>
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <label className="field sm:col-span-2">
                    <span className="label text-[0.7rem]">نام لایه</span>
                    <input
                      value={selected.name}
                      onChange={(event) => patchLayer(selected.id, { name: event.target.value })}
                      className="input py-2 text-[0.8rem]"
                      maxLength={60}
                    />
                  </label>

                  {selected.type === "text" && (
                    <>
                      <label className="field sm:col-span-2">
                        <span className="label text-[0.7rem]">متن</span>
                        <textarea
                          value={selected.text}
                          onChange={(event) => patchLayer(selected.id, { text: event.target.value })}
                          className="textarea text-[0.8rem]"
                          rows={2}
                          maxLength={300}
                        />
                      </label>
                      <div className="sm:col-span-2">
                        <p className="text-[0.68rem] text-ink-soft">
                          برای گذاشتن مقدار فاکتور، روی یکی از این‌ها بزنید:
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {INVOICE_TOKENS.map((token) => (
                            <button
                              key={token.token}
                              type="button"
                              onClick={() =>
                                patchLayer(selected.id, {
                                  text: `${selected.text}${selected.text && !selected.text.endsWith(" ") ? " " : ""}${token.token}`.slice(0, 300),
                                })
                              }
                              className="rounded-full border border-plum/15 bg-white/70 px-2 py-0.5 text-[0.66rem] text-ink-soft transition hover:border-plum/40"
                            >
                              {token.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <label className="field">
                        <span className="label text-[0.7rem]">چینش متن</span>
                        <select
                          value={selected.align}
                          onChange={(event) =>
                            patchLayer(selected.id, {
                              align:
                                event.target.value === "center"
                                  ? "center"
                                  : event.target.value === "end"
                                    ? "end"
                                    : "start",
                            })
                          }
                          className="select py-2 text-[0.8rem]"
                        >
                          <option value="start">شروع (راست)</option>
                          <option value="center">وسط</option>
                          <option value="end">پایان (چپ)</option>
                        </select>
                      </label>
                      <ColorField
                        label="رنگ متن"
                        value={selected.color}
                        set={(value) => patchLayer(selected.id, { color: value })}
                      />
                      <label className="flex items-center gap-2 self-end py-2 text-[0.76rem] text-ink-soft">
                        <input
                          type="checkbox"
                          checked={selected.bold}
                          onChange={(event) => patchLayer(selected.id, { bold: event.target.checked })}
                          className="size-4 rounded border-plum/30"
                        />
                        متن پرنگ
                      </label>
                    </>
                  )}

                  {selected.type === "image" && (
                    <div className="field sm:col-span-2">
                      <span className="label text-[0.7rem]">تصویر</span>
                      <ImageField
                        value={selected.src}
                        onChange={(value) => patchLayer(selected.id, { src: value })}
                      />
                    </div>
                  )}

                  {selected.type === "box" && (
                    <>
                      <ColorField
                        label="رنگ پس‌زمینه"
                        value={selected.background}
                        set={(value) => patchLayer(selected.id, { background: value })}
                      />
                      <ColorField
                        label="رنگ حاشیه"
                        value={selected.borderColor}
                        set={(value) => patchLayer(selected.id, { borderColor: value })}
                      />
                    </>
                  )}

                  {selected.type === "line" && (
                    <ColorField
                      label="رنگ خط"
                      value={selected.color}
                      set={(value) => patchLayer(selected.id, { color: value })}
                    />
                  )}

                  <Num
                    label="فاصله از چپ (٪ عرض)"
                    value={selected.x}
                    set={(value) => patchLayer(selected.id, { x: value })}
                    min={-20}
                    max={120}
                  />
                  <Num
                    label="فاصله از بالا (٪ ارتفاع)"
                    value={selected.y}
                    set={(value) => patchLayer(selected.id, { y: value })}
                    min={-20}
                    max={120}
                  />
                  <Num
                    label="عرض (٪ عرض)"
                    value={selected.w}
                    set={(value) => patchLayer(selected.id, { w: value })}
                    min={1}
                    max={100}
                  />
                  {(selected.type === "image" || selected.type === "box") && (
                    <Num
                      label="ارتفاع (٪ ارتفاع)"
                      value={selected.h}
                      set={(value) => patchLayer(selected.id, { h: value })}
                      min={0}
                      max={200}
                    />
                  )}
                  {selected.type === "text" && (
                    <Num
                      label="اندازهٔ قلم (pt)"
                      value={selected.fontSize}
                      set={(value) => patchLayer(selected.id, { fontSize: value })}
                      min={4}
                      max={72}
                      step={0.5}
                    />
                  )}
                  {(selected.type === "box" || selected.type === "line") && (
                    <Num
                      label="ضخامت خط (px)"
                      value={selected.borderWidth}
                      set={(value) => patchLayer(selected.id, { borderWidth: value })}
                      min={0}
                      max={20}
                    />
                  )}
                  {selected.type === "box" && (
                    <Num
                      label="گردی گوشه (px)"
                      value={selected.radius}
                      set={(value) => patchLayer(selected.id, { radius: value })}
                      min={0}
                      max={100}
                    />
                  )}
                  <Num
                    label="چرخش (درجه)"
                    value={selected.rotate}
                    set={(value) => patchLayer(selected.id, { rotate: value })}
                    min={-180}
                    max={180}
                  />
                  <Num
                    label="شفافیت (٪)"
                    value={selected.opacity}
                    set={(value) => patchLayer(selected.id, { opacity: value })}
                    min={0}
                    max={100}
                  />

                  <label className="flex items-center gap-2 self-end py-2 text-[0.76rem] text-ink-soft sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={selected.printOnly}
                      onChange={(event) =>
                        patchLayer(selected.id, { printOnly: event.target.checked })
                      }
                      className="size-4 rounded border-plum/30"
                    />
                    فقط روی کاغذ چاپ شود (در پیش‌نمایش روی صفحه دیده نمی‌شود)
                  </label>
                </div>
              </div>
            )}
          </section>
        </div>

        <div className="min-w-0">
          <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[0.78rem] text-ink-soft">
              پیش‌نمایش با یک فاکتور نمونه از نوع «{invoiceTypeDef(activeType).label}»؛ روی کاغذ به اندازهٔ A4 چاپ می‌شود.
            </p>
            <button type="button" onClick={() => window.print()} className="btn btn-ghost btn-sm">
              چاپ نمونه
            </button>
          </div>
          <div className="print-area min-w-0">
            <InvoiceDocument invoice={sampleInvoiceFor(activeType)} template={template} />
          </div>
        </div>
      </div>
    </div>
  );
}
