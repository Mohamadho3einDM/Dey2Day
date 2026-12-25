import type {
  CakeOrderInput,
  CakeOrderItem,
  CardDepositInput,
  CustomerInput,
  ExpenseInput,
  InvoiceInput,
  InvoiceItemInput,
  PaymentInput,
  SourceCardInput,
  WarehouseItemInput,
  WarehouseMovementInput,
} from "./types";
import type { CardTransferDetails, ChequeDetails } from "./types";
import {
  invoiceTaxEnabled,
  normalizeInvoiceDetails,
  normalizeInvoiceType,
} from "./invoice-types";
import {
  clampText,
  isValidIsoDate,
  normalizeIsoDate,
  parseMoney,
  parseQuantity,
  todayIso,
} from "./utils";

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const METHODS = new Set(["cash", "card", "transfer", "cheque", "other"]);
const CUSTOMER_KINDS = new Set(["person", "store", "company"]);
const DEPOSIT_METHODS = new Set(["cash", "card", "transfer"]);
const EXPENSE_SOURCES = new Set(["perinaz", "parisa", "tanakha"]);

/** A defined source-card id coming from a form; empty means none chosen. */
function sourceCardId(value: unknown): string {
  if (typeof value !== "string") return "";
  const clean = value.trim().slice(0, 64);
  return /^[A-Za-z0-9][A-Za-z0-9-]*$/.test(clean) ? clean : "";
}
const INVOICE_STATUSES = new Set(["draft", "issued"]);
const ORDER_STATUSES = new Set([
  "registered",
  "confirmed",
  "preparing",
  "ready",
  "delivered",
  "settled",
  "canceled",
]);

function body(raw: unknown): Record<string, unknown> | null {
  return raw && typeof raw === "object" ? (raw as Record<string, unknown>) : null;
}

function method(value: unknown): PaymentInput["method"] {
  return typeof value === "string" && METHODS.has(value) ? (value as never) : "cash";
}

/** Cheque details of a form; only the cheque method keeps them. */
function chequeFields(data: Record<string, unknown>): ChequeDetails {
  return {
    chequeNumber: clampText(data.chequeNumber, 40),
    chequeBank: clampText(data.chequeBank, 80),
    chequeOwner: clampText(data.chequeOwner, 120),
    chequeNationalId: clampText(data.chequeNationalId, 20),
    chequeDate: normalizeIsoDate(data.chequeDate) ?? "",
  };
}

/** The cheque date is optional, but a filled one must be a full date. */
function chequeDateProblem(data: Record<string, unknown>): string | null {
  if (!clampText(data.chequeDate, 20)) return null;
  if (!normalizeIsoDate(data.chequeDate)) return "تاریخ چک را کامل وارد کنید.";
  return null;
}

function chequeProblem(method: string, cheque: ChequeDetails): string | null {
  if (method !== "cheque") return null;
  if (!cheque.chequeNumber) return "شماره چک را وارد کنید.";
  if (!/^\d{16}$/.test(cheque.chequeNumber)) {
    return "شماره چک باید ۱۶ رقم باشد.";
  }
  if (!cheque.chequeBank) return "بانک صادرکنندهٔ چک را وارد کنید.";
  if (cheque.chequeOwner.length < 2) return "نام صاحب چک را وارد کنید.";
  if (!/^\d{10}$/.test(cheque.chequeNationalId)) {
    return "کد ملی صاحب چک باید ۱۰ رقم باشد.";
  }
  const dateProblem = chequeDateProblem({ chequeDate: cheque.chequeDate });
  if (dateProblem) return dateProblem;
  return null;
}

/** Card-to-card fields of a form; only the transfer method keeps them. */
function transferFields(data: Record<string, unknown>): CardTransferDetails {
  return {
    transferCard: clampText(data.transferCard, 40),
    transferTracking: clampText(data.transferTracking, 40),
  };
}

function isoDate(value: unknown, field: string): Parsed<string> {
  const parsed = normalizeIsoDate(value);
  if (!parsed || !isValidIsoDate(parsed)) {
    return { ok: false, error: `${field} را کامل وارد کنید.` };
  }
  return { ok: true, value: parsed };
}

export function validateCustomerInput(raw: unknown): Parsed<CustomerInput> {
  const data = body(raw);
  if (!data) return { ok: false, error: "داده‌های ارسالی معتبر نیست." };

  const name = clampText(data.name, 120);
  if (name.length < 2) return { ok: false, error: "نام مشتری را وارد کنید." };

  const code = clampText(data.code, 24).toUpperCase();
  if (code && !/^[A-Z0-9-]+$/.test(code)) {
    return {
      ok: false,
      error: "کد مشتری فقط می‌تواند حرف انگلیسی، رقم و خط تیره داشته باشد.",
    };
  }

  const processKind =
    typeof data.kind === "string" && CUSTOMER_KINDS.has(data.kind)
      ? (data.kind as CustomerInput["kind"])
      : "person";

  const phone = clampText(data.phone, 32);
  if (!phone) return { ok: false, error: "شمارهٔ تماس را وارد کنید." };

  const address = clampText(data.address, 400);
  if (address.length < 3) return { ok: false, error: "آدرس را وارد کنید." };

  return {
    ok: true,
    value: {
      code,
      kind: processKind,
      name,
      phone,
      phone2: clampText(data.phone2, 32),
      address,
      address2: clampText(data.address2, 400),
      note: clampText(data.note, 1000),
      nationalId: clampText(data.nationalId, 20),
      registrationNumber: clampText(data.registrationNumber, 20),
      economicCode: clampText(data.economicCode, 20),
      postalCode: clampText(data.postalCode, 12),
    },
  };
}

function parseItems(raw: unknown): Parsed<InvoiceItemInput[]> {
  const rows = Array.isArray(raw) ? raw : [];
  if (rows.length === 0) {
    return { ok: false, error: "حداقل یک قلم به فاکتور اضافه کنید." };
  }
  if (rows.length > 60) {
    return { ok: false, error: "حداکثر ۶۰ قلم در هر فاکتور مجاز است." };
  }

  const items: InvoiceItemInput[] = [];
  for (const row of rows) {
    const entry = body(row);
    if (!entry) continue;

    const title = clampText(entry.title, 160);
    const quantity = parseQuantity(entry.quantity);
    const unitPrice = parseMoney(entry.unitPrice);
    const discount = parseMoney(entry.discount);

    if (!title) return { ok: false, error: "نام قلم فاکتور را وارد کنید." };
    if (quantity <= 0) return { ok: false, error: `تعداد «${title}» باید بزرگ‌تر از صفر باشد.` };
    if (unitPrice <= 0) return { ok: false, error: `قیمت «${title}» را وارد کنید.` };

    items.push({
      productId: typeof entry.productId === "string" && entry.productId ? entry.productId : null,
      category: clampText(entry.category, 120),
      title,
      unit: clampText(entry.unit, 24) || "عدد",
      quantity,
      layers: Math.round(parseQuantity(entry.layers)),
      flavor: clampText(entry.flavor, 120),
      weightGrams: Math.round(parseQuantity(entry.weightGrams)),
      unitPrice,
      discount,
    });
  }

  if (items.length === 0) return { ok: false, error: "حداقل یک قلم معتبر لازم است." };
  return { ok: true, value: items };
}

export function validateInvoiceInput(raw: unknown): Parsed<InvoiceInput> {
  const data = body(raw);
  if (!data) return { ok: false, error: "داده‌های ارسالی معتبر نیست." };

  const items = parseItems(data.items);
  if (!items.ok) return items;

  // The registration date is set by the system, not picked in the form.
  const issueDateRaw = clampText(data.issueDate, 32);
  const date = issueDateRaw
    ? isoDate(issueDateRaw, "تاریخ فاکتور")
    : ({ ok: true, value: todayIso() } as const);
  if (!date.ok) return date;

  const deliveryDateRaw = clampText(data.deliveryDate, 32);
  const deliveryDate = deliveryDateRaw ? normalizeIsoDate(deliveryDateRaw) : "";
  if (deliveryDateRaw && !deliveryDate) {
    return { ok: false, error: "تاریخ تحویل را کامل وارد کنید." };
  }
  const deliveryTime = clampText(data.deliveryTime, 16);

  const customerId =
    typeof data.customerId === "string" && data.customerId ? data.customerId : null;
  const customerName = clampText(data.customerName, 120);
  if (!customerId && customerName.length < 2) {
    return {
      ok: false,
      error: "مشتری را از فهرست مشتریان ثبت‌شده انتخاب کنید.",
    };
  }

  const status =
    typeof data.status === "string" && INVOICE_STATUSES.has(data.status)
      ? (data.status as "draft" | "issued")
      : "issued";

  const paid = status === "draft" ? 0 : parseMoney(data.paid);
  const invoiceMethod = method(data.method);
  const invoiceCardId = paid > 0 ? sourceCardId(data.sourceCardId) : "";
  const cheque = chequeFields(data);
  const transfer = transferFields(data);
  if (paid > 0) {
    const problem = chequeProblem(invoiceMethod, cheque);
    if (problem) return { ok: false, error: problem };
  }
  const invoiceChequeDateProblem = chequeDateProblem(data);
  if (invoiceChequeDateProblem) return { ok: false, error: invoiceChequeDateProblem };

  const type = normalizeInvoiceType(data.type);

  return {
    ok: true,
    value: {
      type,
      details: normalizeInvoiceDetails(type, data.details),
      customerId,
      customerName: customerName || "مشتری متفرقه",
      customerPhone: clampText(data.customerPhone, 32),
      issueDate: date.value,
      deliveryDate: deliveryDate || "",
      deliveryTime,
      recipientName: clampText(data.recipientName, 120),
      recipientPhone: clampText(data.recipientPhone, 32),
      note: clampText(data.note, 1000),
      discount: parseMoney(data.discount),
      // Each kind of invoice decides whether tax applies.
      withTax: invoiceTaxEnabled(type, data.withTax === true),
      paid,
      carryPrevious: data.carryPrevious === true,
      method: invoiceMethod,
      sourceCardId: invoiceCardId,
      cheque,
      transfer,
      status,
      items: items.value,
    },
  };
}

export function validatePaymentInput(raw: unknown): Parsed<PaymentInput> {
  const data = body(raw);
  if (!data) return { ok: false, error: "داده‌های ارسالی معتبر نیست." };

  const amount = parseMoney(data.amount);
  if (amount <= 0) return { ok: false, error: "مبلغ را وارد کنید." };

  const date = isoDate(data.paidAt, "تاریخ پرداخت");
  if (!date.ok) return date;

  const direction = data.direction === "out" ? "out" : "in";
  const cardId = sourceCardId(data.sourceCardId);
  const invoiceId =
    typeof data.invoiceId === "string" && data.invoiceId ? data.invoiceId : null;
  const invoiceIds = Array.isArray(data.invoiceIds)
    ? [
        ...new Set(
          data.invoiceIds.filter(
            (value): value is string => typeof value === "string" && value.length > 0,
          ),
        ),
      ].slice(0, 50)
    : [];
  const customerId =
    typeof data.customerId === "string" && data.customerId ? data.customerId : null;

  if (direction === "in" && !invoiceId && invoiceIds.length === 0 && !customerId) {
    return { ok: false, error: "برای ثبت دریافت، فاکتور یا مشتری را مشخص کنید." };
  }

  const paymentMethod = method(data.method);
  const cheque = chequeFields(data);
  const problem = chequeProblem(paymentMethod, cheque);
  if (problem) return { ok: false, error: problem };
  const dateProblem = chequeDateProblem(data);
  if (dateProblem) return { ok: false, error: dateProblem };

  return {
    ok: true,
    value: {
      direction,
      amount,
      method: paymentMethod,
      ...cheque,
      ...transferFields(data),
      paidAt: date.value,
      invoiceId: invoiceIds.length > 0 ? null : invoiceId,
      invoiceIds,
      customerId,
      sourceCardId: cardId,
      title: clampText(data.title, 160),
      note: clampText(data.note, 500),
    },
  };
}

export function validateExpenseInput(raw: unknown): Parsed<ExpenseInput> {
  const data = body(raw);
  if (!data) return { ok: false, error: "داده‌های ارسالی معتبر نیست." };

  const title = clampText(data.title, 160);
  if (title.length < 2) return { ok: false, error: "عنوان هزینه را وارد کنید." };

  const amount = parseMoney(data.amount);
  if (amount <= 0) return { ok: false, error: "مبلغ هزینه را وارد کنید." };

  const date = isoDate(data.spentAt, "تاریخ هزینه");
  if (!date.ok) return date;

  const expenseMethod = method(data.method);
  const cheque = chequeFields(data);
  const problem = chequeProblem(expenseMethod, cheque);
  if (problem) return { ok: false, error: problem };
  const dateProblem = chequeDateProblem(data);
  if (dateProblem) return { ok: false, error: dateProblem };

  const sourceAccount =
    typeof data.sourceAccount === "string" && EXPENSE_SOURCES.has(data.sourceAccount)
      ? (data.sourceAccount as ExpenseInput["sourceAccount"])
      : "";
  const cardId = sourceCardId(data.sourceCardId);
  // Back-compat: a form may still send the old fixed code; expenses.ts
  // resolves it to the seeded card id. New forms send sourceCardId.

  // An attachment must be a file the panel uploaded itself.
  const rawAttachment = clampText(data.attachmentUrl, 255);
  const attachmentUrl = /^\/media\/[A-Za-z0-9][A-Za-z0-9._-]*$/.test(rawAttachment)
    ? rawAttachment
    : "";

  return {
    ok: true,
    value: {
      title,
      category: clampText(data.category, 60) || "سایر",
      amount,
      quantity: Math.max(1, Math.round(parseQuantity(data.quantity))),
      weightNote: clampText(data.weightNote, 60),
      brand: clampText(data.brand, 120),
      shopName: clampText(data.shopName, 120),
      spentAt: date.value,
      method: expenseMethod,
      sourceAccount,
      sourceCardId: cardId,
      ...cheque,
      transferCardTo: clampText(data.transferCardTo, 40),
      attachmentUrl,
      attachmentName: attachmentUrl ? clampText(data.attachmentName, 120) : "",
      note: clampText(data.note, 500),
      warehouseItemId: sourceCardId(data.warehouseItemId),
      warehouseQty: Math.max(0, parseQuantity(data.warehouseQty)),
    },
  };
}

export function validateWarehouseItemInput(raw: unknown): Parsed<WarehouseItemInput> {
  const data = body(raw);
  if (!data) return { ok: false, error: "داده‌های ارسالی معتبر نیست." };

  const name = clampText(data.name, 120);
  if (name.length < 2) return { ok: false, error: "نام کالا را وارد کنید." };
  const unit = clampText(data.unit, 24) || "عدد";
  const initialQuantity = Math.max(0, parseQuantity(data.initialQuantity));
  return {
    ok: true,
    value: {
      storage: data.storage === "cold" ? "cold" : "dry",
      name,
      unit,
      note: clampText(data.note, 500),
      isActive: data.isActive !== false,
      initialQuantity,
    },
  };
}

export function validateWarehouseMovementInput(raw: unknown): Parsed<WarehouseMovementInput> {
  const data = body(raw);
  if (!data) return { ok: false, error: "داده‌های ارسالی معتبر نیست." };

  const itemId = sourceCardId(data.itemId);
  if (!itemId) return { ok: false, error: "کالای انبار را انتخاب کنید." };

  const direction = data.direction === "out" ? "out" : data.direction === "in" ? "in" : null;
  if (!direction) return { ok: false, error: "نوع گردش (ورود یا خروج) را انتخاب کنید." };

  const quantity = parseQuantity(data.quantity);
  if (!(quantity > 0) || quantity > 1_000_000_000) {
    return { ok: false, error: "مقدار باید بزرگ‌تر از صفر باشد." };
  }

  const date = isoDate(data.occurredAt, "تاریخ گردش");
  if (!date.ok) return date;

  const unit = clampText(data.unit, 24);
  return {
    ok: true,
    value: {
      itemId,
      direction,
      quantity,
      unit,
      occurredAt: date.value,
      note: clampText(data.note, 500),
    },
  };
}

export function validateWarehouseLinksInput(
  raw: unknown,
): Parsed<{ itemId: string; links: { productId: string; qtyPerUnit: number }[] }> {
  const data = body(raw);
  if (!data) return { ok: false, error: "داده‌های ارسالی معتبر نیست." };

  const itemId = sourceCardId(data.itemId);
  if (!itemId) return { ok: false, error: "کالای انبار را انتخاب کنید." };

  const rows = Array.isArray(data.links) ? data.links : [];
  const links: { productId: string; qtyPerUnit: number }[] = [];
  const seen = new Set<string>();
  for (const row of rows.slice(0, 60)) {
    const entry = body(row);
    if (!entry) continue;
    const productId = typeof entry.productId === "string" ? entry.productId.trim().slice(0, 64) : "";
    if (!productId || seen.has(productId)) continue;
    const qtyPerUnit = parseQuantity(entry.qtyPerUnit);
    if (!(qtyPerUnit > 0) || qtyPerUnit > 1_000_000) {
      return { ok: false, error: "مقدار مصرف برای هر واحد محصول باید بزرگ‌تر از صفر باشد." };
    }
    seen.add(productId);
    links.push({ productId, qtyPerUnit });
  }
  return { ok: true, value: { itemId, links } };
}

function parseOrderItems(raw: unknown, data: Record<string, unknown>): Parsed<CakeOrderItem[]> {
  const rows = Array.isArray(raw)
    ? raw
    : [
        {
          productId: null,
          category: data.category,
          title: data.title,
          quantity: data.quantity,
          layers: data.layers,
          flavor: data.flavor,
          weightGrams: data.weightGrams,
          unit: "عدد",
          unitPrice: data.agreedPrice,
        },
      ];
  if (rows.length === 0) {
    return { ok: false, error: "حداقل یک محصول به سفارش اضافه کنید." };
  }
  if (rows.length > 40) {
    return { ok: false, error: "حداکثر ۴۰ قلم در هر سفارش مجاز است." };
  }

  const items: CakeOrderItem[] = [];
  for (const row of rows) {
    const entry = body(row);
    if (!entry) continue;

    const category = clampText(entry.category, 120);
    const title = clampText(entry.title, 160) || category;
    if (title.length < 2) {
      return { ok: false, error: "نام محصول هر قلم را انتخاب یا بنویسید." };
    }

    const quantity = Math.round(parseQuantity(entry.quantity));
    if (quantity <= 0) {
      return { ok: false, error: `تعداد «${title}» را وارد کنید.` };
    }

    const unitPrice = parseMoney(entry.unitPrice);
    items.push({
      productId:
        typeof entry.productId === "string" && entry.productId ? entry.productId : null,
      category,
      title,
      unit: clampText(entry.unit, 24) || "عدد",
      quantity,
      layers: Math.round(parseQuantity(entry.layers)),
      flavor: clampText(entry.flavor, 120),
      weightGrams: Math.round(parseQuantity(entry.weightGrams)),
      unitPrice,
    });
  }

  if (items.length === 0) return { ok: false, error: "حداقل یک قلم معتبر لازم است." };
  return { ok: true, value: items };
}

export function validateOrderInput(raw: unknown): Parsed<CakeOrderInput> {
  const data = body(raw);
  if (!data) return { ok: false, error: "داده‌های ارسالی معتبر نیست." };

  const customerName = clampText(data.customerName, 120);
  if (customerName.length < 2) return { ok: false, error: "نام مشتری را وارد کنید." };

  const customerPhone = clampText(data.customerPhone, 32);
  if (!customerPhone) return { ok: false, error: "موبایل مشتری را وارد کنید." };

  const recipientName = clampText(data.recipientName, 120);
  if (recipientName.length < 2) {
    return { ok: false, error: "نام تحویل‌گیرنده را وارد کنید." };
  }

  const recipientPhone = clampText(data.recipientPhone, 32);
  if (!recipientPhone) return { ok: false, error: "موبایل تحویل‌گیرنده را وارد کنید." };

  const items = parseOrderItems(data.items, data);
  if (!items.ok) return items;

  const date = isoDate(data.deliveryDate, "تاریخ تحویل");
  if (!date.ok) return date;

  const gross = items.value.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const discount = Math.min(parseMoney(data.discount), gross);
  const agreedPrice = Math.max(0, gross - discount);
  const deposit = parseMoney(data.deposit);
  const taxAmount = data.withTax === true ? Math.round(agreedPrice * 0.1) : 0;
  const grandTotal = agreedPrice + taxAmount;
  if (deposit > grandTotal) {
    return { ok: false, error: "بیعانه نمی‌تواند از مبلغ کل سفارش بیشتر باشد." };
  }

  const depositMethod = method(data.depositMethod);
  if (!DEPOSIT_METHODS.has(depositMethod)) {
    return { ok: false, error: "روش پرداخت بیعانه را انتخاب کنید." };
  }

  const categories = [...new Set(items.value.map((item) => item.category).filter(Boolean))];
  const flavors = [...new Set(items.value.map((item) => item.flavor).filter(Boolean))];

  return {
    ok: true,
    value: {
      customerId: typeof data.customerId === "string" && data.customerId ? data.customerId : null,
      customerName,
      customerPhone,
      recipientName,
      recipientPhone,
      category: categories.join("، ").slice(0, 120),
      title: items.value
        .map((item) => item.title)
        .join("، ")
        .slice(0, 160),
      flavor: flavors.join("، ").slice(0, 120),
      weightGrams: items.value.reduce((sum, item) => sum + item.weightGrams, 0),
      layers: Math.max(0, ...items.value.map((item) => item.layers)),
      cakeText: clampText(data.cakeText, 160),
      items: items.value,
      deliveryDate: date.value,
      deliveryTime: clampText(data.deliveryTime, 16),
      agreedPrice,
      discount,
      withTax: data.withTax === true,
      deposit,
      depositMethod,
      carryPrevious: data.carryPrevious === true,
      note: clampText(data.note, 1000),
    },
  };
}

export function validateSourceCardInput(raw: unknown): Parsed<SourceCardInput> {
  const data = body(raw);
  if (!data) return { ok: false, error: "داده‌های ارسالی معتبر نیست." };

  const name = clampText(data.name, 120);
  if (name.length < 2) return { ok: false, error: "نام کارت را وارد کنید." };

  const cardNumber = clampText(data.cardNumber, 32).replace(/[^0-9]/g, "");
  const accountNumber = clampText(data.accountNumber, 64).replace(/[^0-9]/g, "").slice(0, 32);
  if (cardNumber && cardNumber.length < 8) {
    return { ok: false, error: "شماره کارت ناقص است؛ دست‌کم ۸ رقم وارد کنید." };
  }

  return {
    ok: true,
    value: {
      name,
      bank: clampText(data.bank, 120),
      cardNumber,
      accountNumber,
      ownerUserId: typeof data.ownerUserId === "string" ? data.ownerUserId.trim().slice(0, 64) : "",
      openingBalance: parseMoney(data.openingBalance),
      isActive: data.isActive !== false,
      note: clampText(data.note, 500),
    },
  };
}

export function validateCardDepositInput(raw: unknown): Parsed<CardDepositInput> {
  const data = body(raw);
  if (!data) return { ok: false, error: "داده‌های ارسالی معتبر نیست." };

  const cardId = sourceCardId(data.cardId);
  if (!cardId) return { ok: false, error: "کارت را انتخاب کنید." };

  const amount = parseMoney(data.amount);
  if (amount <= 0) return { ok: false, error: "مبلغ واریز را وارد کنید." };

  const date = isoDate(data.date, "تاریخ واریز");
  if (!date.ok) return date;

  return {
    ok: true,
    value: {
      cardId,
      amount,
      date: date.value,
      title: clampText(data.title, 160) || "واریز دستی به کارت",
      method: method(data.method),
      note: clampText(data.note, 500),
    },
  };
}

export function isOrderStatus(value: unknown): boolean {
  return typeof value === "string" && ORDER_STATUSES.has(value);
}
