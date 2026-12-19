"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { faNumber, formatFaDate, formatFaDateTime } from "@/lib/format";
import { JalaliDatePicker } from "@/components/admin/jalali-date-picker";
import type {
  WarehouseItem,
  WarehouseMovement,
  WarehouseProductLink,
  WarehouseStorage,
} from "@/lib/accounting/types";
import { formatQuantity } from "@/lib/accounting/utils";

interface ProductOption {
  id: string;
  title: string;
  unit: string;
}

interface WarehouseManagerProps {
  items: WarehouseItem[];
  movements: WarehouseMovement[];
  links: WarehouseProductLink[];
  products: ProductOption[];
  today: string;
}

const KIND_LABELS: Record<string, string> = {
  purchase: "خرید",
  sale: "فروش محصول",
  manual_in: "ورود دستی",
  manual_out: "خروج دستی",
  sale_return: "برگشت فاکتور",
  purchase_return: "برگشت خرید",
};

const DIRECTION_LABELS: Record<string, string> = {
  in: "ورود",
  out: "خروج",
};

export function WarehouseManager({
  items,
  movements,
  links,
  products,
  today,
}: WarehouseManagerProps) {
  const router = useRouter();

  // Which store is on screen: non-refrigerated or refrigerated.
  const [storage, setStorage] = useState<WarehouseStorage>("dry");
  const storageLabel = storage === "cold" ? "انبار یخچالی" : "انبار غیر یخچالی";

  // Item form (new or edit).
  const [editingId, setEditingId] = useState("");
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("عدد");
  const [initialQuantity, setInitialQuantity] = useState("");
  const [note, setNote] = useState("");
  const [isActive, setIsActive] = useState(true);

  // Manual movement form.
  const [movItemId, setMovItemId] = useState("");
  const [movDirection, setMovDirection] = useState<"in" | "out">("in");
  const [movQuantity, setMovQuantity] = useState("");
  const [movUnit, setMovUnit] = useState("عدد");
  const [movDate, setMovDate] = useState(today);
  const [movNote, setMovNote] = useState("");

  // Product mapping editor.
  const [linkItemId, setLinkItemId] = useState("");
  const [linkRows, setLinkRows] = useState<Record<string, { checked: boolean; qty: string }>>({});

  // Ledger filters.
  const [qText, setQText] = useState("");
  const [qItem, setQItem] = useState("");
  const [qDirection, setQDirection] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const storageItems = useMemo(
    () => items.filter((item) => item.storage === storage),
    [items, storage],
  );
  const storageMovements = useMemo(
    () => movements.filter((row) => row.storage === storage),
    [movements, storage],
  );
  const storageLinks = useMemo(
    () => links.filter((link) => link.storage === storage),
    [links, storage],
  );

  const itemOptions = useMemo(
    () => storageItems.map((item) => ({ id: item.id, label: `${item.name} (${item.unit}) — موجودی: ${faNumber(item.stock)}` })),
    [storageItems],
  );

  const linksByItem = useMemo(() => {
    const map = new Map<string, WarehouseProductLink[]>();
    for (const link of storageLinks) {
      const list = map.get(link.itemId) ?? [];
      list.push(link);
      map.set(link.itemId, list);
    }
    return map;
  }, [storageLinks]);

  const visibleMovements = useMemo(() => {
    const q = qText.trim().toLowerCase();
    return storageMovements.filter((row) => {
      if (qItem && row.itemId !== qItem) return false;
      if (qDirection && row.direction !== qDirection) return false;
      if (!q) return true;
      const hay = [
        row.itemName,
        row.note,
        row.refLabel,
        row.createdByName,
        KIND_LABELS[row.kind] ?? row.kind,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [storageMovements, qText, qItem, qDirection]);

  const linkItem = storageItems.find((item) => item.id === linkItemId) ?? null;

  function switchStorage(next: WarehouseStorage) {
    if (next === storage) return;
    setStorage(next);
    setEditingId("");
    setName("");
    setUnit("عدد");
    setInitialQuantity("");
    setNote("");
    setIsActive(true);
    setMovItemId("");
    setMovUnit("عدد");
    setLinkItemId("");
    setLinkRows({});
    setQItem("");
    setError(null);
    setNotice(null);
  }

  const startEdit = (item: WarehouseItem) => {
    setEditingId(item.id);
    setName(item.name);
    setUnit(item.unit);
    setInitialQuantity("");
    setNote(item.note);
    setIsActive(item.isActive);
    setError(null);
    setNotice(null);
  };

  const resetItemForm = () => {
    setEditingId("");
    setName("");
    setUnit("عدد");
    setInitialQuantity("");
    setNote("");
    setIsActive(true);
  };

  async function submitItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch(
        editingId ? `/api/admin/accounting/warehouse/${editingId}` : "/api/admin/accounting/warehouse",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ storage, name, unit, note, isActive, initialQuantity }),
        },
      );
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "ثبت کالای انبار ناموفق بود.");
        return;
      }
      setNotice(editingId ? "کالا ویرایش شد." : `کالا به ${storageLabel} اضافه شد.`);
      resetItemForm();
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  }

  async function removeItem(item: WarehouseItem) {
    if (!window.confirm(`کالای «${item.name}» با همهٔ گردش‌هایش از انبار حذف شود؟`)) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/accounting/warehouse/${item.id}`, {
        method: "DELETE",
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "حذف کالای انبار ناموفق بود.");
        return;
      }
      if (editingId === item.id) resetItemForm();
      setNotice("کالا حذف شد.");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  }

  async function submitMovement(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch("/api/admin/accounting/warehouse/movements", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          itemId: movItemId,
          direction: movDirection,
          quantity: movQuantity,
          unit: movUnit,
          occurredAt: movDate,
          note: movNote,
        }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "ثبت گردش انبار ناموفق بود.");
        return;
      }
      setNotice(movDirection === "in" ? "ورود به انبار ثبت شد." : "خروج از انبار ثبت شد.");
      setMovQuantity("");
      setMovNote("");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  }

  async function removeMovement(row: WarehouseMovement) {
    if (!window.confirm("این ورود/خروج دستی حذف شود؟")) return;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch(
        `/api/admin/accounting/warehouse/movements?id=${encodeURIComponent(row.id)}`,
        { method: "DELETE" },
      );
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "حذف گردش ناموفق بود.");
        return;
      }
      setNotice("گردش دستی حذف شد.");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  }

  function chooseLinkItem(itemId: string) {
    setLinkItemId(itemId);
    const next: Record<string, { checked: boolean; qty: string }> = {};
    for (const product of products) {
      const current = links.find(
        (link) => link.itemId === itemId && link.productId === product.id,
      );
      next[product.id] = {
        checked: Boolean(current),
        qty: current ? String(current.qtyPerUnit) : "1",
      };
    }
    setLinkRows(next);
  }

  async function saveLinks() {
    if (!linkItemId) {
      setError("کالای انبار را برای ارتباط با محصولات انتخاب کنید.");
      return;
    }
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const payload = Object.entries(linkRows)
        .filter(([, row]) => row.checked)
        .map(([productId, row]) => ({ productId, qtyPerUnit: row.qty }));
      const response = await fetch("/api/admin/accounting/warehouse/links", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ itemId: linkItemId, links: payload }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "ذخیرهٔ ارتباط محصولات ناموفق بود.");
        return;
      }
      setNotice("ارتباط کالا با محصولات ذخیره شد.");
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(false);
    }
  }

  const negativeCount = storageItems.filter((item) => item.stock < 0).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {(["dry", "cold"] as const).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => switchStorage(option)}
            className={`rounded-full px-4 py-2 text-[0.78rem] font-medium transition ${
              storage === option
                ? "bg-plum text-white"
                : "border border-plum/15 bg-white/70 text-plum-deep hover:border-plum/40"
            }`}
          >
            {option === "cold" ? "انبار یخچالی" : "انبار غیر یخچالی"}
          </button>
        ))}
      </div>
      {error && (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[0.8rem] text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[0.8rem] text-emerald-700">
          {notice}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-plum/10 bg-white/80 p-4">
          <p className="text-[0.7rem] text-ink-soft">تعداد کالاها ({storageLabel})</p>
          <p className="mt-2 text-xl font-semibold text-plum-deep">{faNumber(storageItems.length)}</p>
        </div>
        <div className="rounded-3xl border border-plum/10 bg-white/80 p-4">
          <p className="text-[0.7rem] text-ink-soft">کل گردش ثبت‌شده ({storageLabel})</p>
          <p className="mt-2 text-xl font-semibold text-plum-deep">{faNumber(storageMovements.length)}</p>
        </div>
        <div className="rounded-3xl border border-plum/10 bg-white/80 p-4">
          <p className="text-[0.7rem] text-ink-soft">کالاهای با موجودی منفی</p>
          <p className="mt-2 text-xl font-semibold text-plum-deep">{faNumber(negativeCount)}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-plum/10 bg-white/80 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-plum-deep">
              {editingId ? `ویرایش کالای ${storageLabel}` : `کالای جدید — ${storageLabel}`}
            </h2>
            {editingId && (
              <button type="button" onClick={resetItemForm} className="text-[0.72rem] text-plum hover:underline">
                انصراف
              </button>
            )}
          </div>
          <p className="mt-1 text-[0.7rem] leading-5 text-ink-soft">
            کالاهای بسته‌بندی (مثل ظرف جار) یا مواد اولیه (مثل آرد و شکر) را اینجا تعریف کنید.
          </p>
          <form onSubmit={submitItem} className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="field sm:col-span-2">
              <label htmlFor="w-name" className="label">نام کالا</label>
              <input
                id="w-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="input"
                placeholder="مثلاً ظرف جار یا آرد"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="w-unit" className="label">واحد</label>
              <select
                id="w-unit"
                value={unit}
                onChange={(event) => setUnit(event.target.value)}
                className="select"
              >
                <option value="عدد">عدد</option>
                <option value="گرم">گرم</option>
                <option value="کیلوگرم">کیلوگرم</option>
                <option value="بسته">بسته</option>
                {!["عدد", "گرم", "کیلوگرم", "بسته"].includes(unit) && (
                  <option value={unit}>{unit}</option>
                )}
              </select>
            </div>
            <div className="field">
              <label htmlFor="w-initial" className="label">مقدار اولیه</label>
              <input
                id="w-initial"
                value={initialQuantity}
                onChange={(event) => setInitialQuantity(event.target.value)}
                className="input"
                dir="ltr"
                inputMode="decimal"
                placeholder="مثلاً ۱۵۰"
              />
            </div>
            <div className="field">
              <label htmlFor="w-note" className="label">توضیح (اختیاری)</label>
              <input
                id="w-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                className="input"
              />
            </div>
            {editingId && (
              <label className="flex items-center gap-2 text-[0.78rem] text-ink-soft sm:col-span-2">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(event) => setIsActive(event.target.checked)}
                />
                کالا فعال است
              </label>
            )}
            <div className="sm:col-span-2">
              <button type="submit" disabled={busy} className="btn btn-primary btn-sm">
                {editingId ? "ذخیرهٔ تغییرات" : "افزودن کالا"}
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-3xl border border-plum/10 bg-white/80 p-5">
          <h2 className="text-sm font-semibold text-plum-deep">ثبت ورود / خروج دستی — {storageLabel}</h2>
          <p className="mt-1 text-[0.7rem] leading-5 text-ink-soft">
            مثلاً خروج شکر یا آرد برای پخت، یا ورود اولیهٔ موجودی. خرید مواد را می‌شود همین‌جا
            یا از دکمهٔ «هزینه‌ها» ثبت کرد.
          </p>
          <form onSubmit={submitMovement} className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="field sm:col-span-2">
              <label htmlFor="m-item" className="label">کالا</label>
              <select
                id="m-item"
                value={movItemId}
                onChange={(event) => {
                  const next = event.target.value;
                  setMovItemId(next);
                  const found = storageItems.find((item) => item.id === next);
                  if (found) setMovUnit(found.unit);
                }}
                className="select"
                required
              >
                <option value="">— انتخاب کنید —</option>
                {itemOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="m-direction" className="label">نوع گردش</label>
              <select
                id="m-direction"
                value={movDirection}
                onChange={(event) => setMovDirection(event.target.value as "in" | "out")}
                className="select"
              >
                <option value="in">ورود به انبار</option>
                <option value="out">خروج از انبار</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="m-qty" className="label">مقدار</label>
              <input
                id="m-qty"
                value={movQuantity}
                onChange={(event) => setMovQuantity(event.target.value)}
                className="input"
                dir="ltr"
                inputMode="decimal"
                placeholder="مثلاً ۱۰۰"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="m-unit" className="label">واحد</label>
              <input
                id="m-unit"
                value={movUnit}
                onChange={(event) => setMovUnit(event.target.value)}
                className="input"
                placeholder="عدد، گرم، کیلوگرم…"
              />
            </div>
            {movItemId && (
              <div className="field sm:col-span-2">
                <span className="label">موجودی فعلی</span>
                <p className="rounded-xl border border-plum/10 bg-white px-3 py-2 text-[0.85rem] font-semibold text-plum-deep">
                  {formatQuantity(storageItems.find((item) => item.id === movItemId)?.stock ?? 0)}{" "}
                  {movUnit}
                </p>
                <p className="text-[0.66rem] leading-5 text-ink-soft/70">
                  باقیمانده پس از ثبت:{" "}
                  {formatQuantity(
                    (storageItems.find((item) => item.id === movItemId)?.stock ?? 0) +
                      (movDirection === "in" ? (Number(movQuantity) || 0) : -(Number(movQuantity) || 0)),
                  )}{" "}
                  {movUnit}
                </p>
              </div>
            )}
            <div className="field">
              <label htmlFor="m-date" className="label">تاریخ</label>
              <JalaliDatePicker id="m-date" value={movDate} onChange={setMovDate} />
            </div>
            <div className="field">
              <label htmlFor="m-note" className="label">توضیح (اختیاری)</label>
              <input
                id="m-note"
                value={movNote}
                onChange={(event) => setMovNote(event.target.value)}
                className="input"
                placeholder="مثلاً مصرف هفته"
              />
            </div>
            <div className="sm:col-span-2">
              <button type="submit" disabled={busy} className="btn btn-primary btn-sm">
                ثبت گردش
              </button>
            </div>
          </form>
        </section>
      </div>

      <section className="overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
        <div className="border-b border-plum/8 px-5 py-4">
          <h2 className="text-sm font-semibold text-plum-deep">موجودی {storageLabel}</h2>
        </div>
        {storageItems.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-ink-soft">
            هنوز کالایی در {storageLabel} تعریف نشده است.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-right">
              <thead className="bg-cream/60 text-[0.7rem] text-ink-soft">
                <tr>
                  <th className="px-4 py-3 font-medium">کالا</th>
                  <th className="px-4 py-3 font-medium">واحد</th>
                  <th className="px-4 py-3 font-medium">ورودی</th>
                  <th className="px-4 py-3 font-medium">خروجی</th>
                  <th className="px-4 py-3 font-medium">موجودی فعلی</th>
                  <th className="px-4 py-3 font-medium">مصرف در محصولات فروش</th>
                  <th className="px-4 py-3 font-medium">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/6 text-[0.8rem]">
                {storageItems.map((item) => {
                  const itemLinks = linksByItem.get(item.id) ?? [];
                  return (
                    <tr key={item.id} className={item.isActive ? "" : "opacity-60"}>
                      <td className="px-4 py-3">
                        <p className="text-ink">{item.name}</p>
                        {item.note && (
                          <p className="mt-0.5 text-[0.68rem] text-ink-soft/70">{item.note}</p>
                        )}
                        {!item.isActive && (
                          <span className="mt-1 inline-block rounded-full bg-cream px-2 py-0.5 text-[0.62rem] text-ink-soft">
                            غیرفعال
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-ink-soft">{item.unit}</td>
                      <td className="px-4 py-3 text-ink-soft">{faNumber(item.incoming)}</td>
                      <td className="px-4 py-3 text-ink-soft">{faNumber(item.outgoing)}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block rounded-full px-2.5 py-1 text-[0.72rem] font-medium ${
                            item.stock < 0
                              ? "bg-red-50 text-red-700"
                              : item.stock === 0
                                ? "bg-amber-50 text-amber-700"
                                : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {formatQuantity(item.stock)} {item.unit}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[0.72rem] leading-5 text-ink-soft">
                        {itemLinks.length === 0 ? (
                          <span className="text-ink-soft/50">ثبت نشده</span>
                        ) : (
                          itemLinks.map((link) => (
                            <span key={link.id} className="block">
                              {link.productTitle || "محصول"} × {formatQuantity(link.qtyPerUnit)}
                            </span>
                          ))
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2 text-[0.72rem]">
                          <button type="button" onClick={() => startEdit(item)} className="text-plum hover:underline">
                            ویرایش
                          </button>
                          <button
                            type="button"
                            onClick={() => chooseLinkItem(item.id)}
                            className="text-plum hover:underline"
                          >
                            ارتباط محصولات
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(item)}
                            disabled={busy}
                            className="text-red-600 hover:underline"
                          >
                            حذف
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-plum/10 bg-white/80 p-5">
        <h2 className="text-sm font-semibold text-plum-deep">ارتباط کالای انبار با محصولات فروش</h2>
        <p className="mt-1 text-[0.7rem] leading-5 text-ink-soft">
          مشخص کنید هر واحد فروش هر محصول، چه مقدار از این کالا را مصرف می‌کند. وقتی فاکتور آن
          محصول قطعی شود، همان مقدار به‌صورت خودکار از موجودی کم می‌شود. مثلاً ظرف جار ← جار کیک
          تیرامیسو × ۱.
        </p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="field min-w-[220px] flex-1">
            <label htmlFor="l-item" className="label">کالای انبار</label>
            <select
              id="l-item"
              value={linkItemId}
              onChange={(event) => chooseLinkItem(event.target.value)}
              className="select"
            >
              <option value="">— انتخاب کنید —</option>
              {storageItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.unit})
                </option>
              ))}
            </select>
          </div>
          {linkItem && (
            <button type="button" onClick={saveLinks} disabled={busy} className="btn btn-primary btn-sm">
              ذخیرهٔ ارتباط
            </button>
          )}
        </div>

        {linkItem && (
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {products.length === 0 && (
              <p className="text-[0.78rem] text-ink-soft">محصولی برای ارتباط پیدا نشد.</p>
            )}
            {products.map((product) => {
              const row = linkRows[product.id] ?? { checked: false, qty: "1" };
              return (
                <div
                  key={product.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-plum/10 px-3 py-2"
                >
                  <label className="flex items-center gap-2 text-[0.78rem] text-ink">
                    <input
                      type="checkbox"
                      checked={row.checked}
                      onChange={(event) =>
                        setLinkRows({
                          ...linkRows,
                          [product.id]: { ...row, checked: event.target.checked },
                        })
                      }
                    />
                    {product.title}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      value={row.qty}
                      onChange={(event) =>
                        setLinkRows({
                          ...linkRows,
                          [product.id]: { ...row, qty: event.target.value },
                        })
                      }
                      className="input w-20 py-1 text-[0.75rem]"
                      dir="ltr"
                      inputMode="decimal"
                      disabled={!row.checked}
                      aria-label={`مصرف ${product.title}`}
                    />
                    <span className="text-[0.68rem] text-ink-soft">{linkItem.unit} در هر {product.unit || "واحد"}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-3xl border border-plum/10 bg-white/80">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-plum/8 px-5 py-4">
          <h2 className="text-sm font-semibold text-plum-deep">جدول گردش {storageLabel}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={qText}
              onChange={(event) => setQText(event.target.value)}
              className="input py-1.5 text-[0.75rem]"
              placeholder="جست‌وجو…"
              aria-label="جست‌وجوی گردش انبار"
            />
            <select
              value={qItem}
              onChange={(event) => setQItem(event.target.value)}
              className="select py-1.5 text-[0.75rem]"
              aria-label="فیلتر کالا"
            >
              <option value="">همهٔ کالاها</option>
              {storageItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <select
              value={qDirection}
              onChange={(event) => setQDirection(event.target.value)}
              className="select py-1.5 text-[0.75rem]"
              aria-label="فیلتر ورود و خروج"
            >
              <option value="">ورود و خروج</option>
              <option value="in">ورود</option>
              <option value="out">خروج</option>
            </select>
          </div>
        </div>
        {visibleMovements.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-ink-soft">
            گردشی با این فیلترها پیدا نشد.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-right">
              <thead className="bg-cream/60 text-[0.7rem] text-ink-soft">
                <tr>
                  <th className="px-4 py-3 font-medium">تاریخ و ساعت ثبت</th>
                  <th className="px-4 py-3 font-medium">روز گردش</th>
                  <th className="px-4 py-3 font-medium">کالا</th>
                  <th className="px-4 py-3 font-medium">نوع</th>
                  <th className="px-4 py-3 font-medium">مقدار</th>
                  <th className="px-4 py-3 font-medium">بابت / توضیح</th>
                  <th className="px-4 py-3 font-medium">ثبت‌کننده</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-plum/6 text-[0.78rem]">
                {visibleMovements.map((row) => (
                  <tr key={row.id}>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-soft" dir="rtl">
                      {formatFaDateTime(row.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                      {formatFaDate(row.occurredAt)}
                    </td>
                    <td className="px-4 py-3 text-ink">{row.itemName}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-[0.68rem] ${
                          row.direction === "in"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {DIRECTION_LABELS[row.direction]} — {KIND_LABELS[row.kind] ?? row.kind}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink">
                      {row.direction === "in" ? "+" : "−"}
                      {formatQuantity(row.quantity)} {row.unit}
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      {row.refLabel && <span className="block text-plum">{row.refLabel}</span>}
                      {row.note && <span className="block text-[0.7rem]">{row.note}</span>}
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{row.createdByName || "—"}</td>
                    <td className="px-4 py-3">
                      {(row.kind === "manual_in" || row.kind === "manual_out") && (
                        <button
                          type="button"
                          onClick={() => removeMovement(row)}
                          disabled={busy}
                          className="text-[0.7rem] text-red-600 hover:underline"
                        >
                          حذف
                        </button>
                      )}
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
