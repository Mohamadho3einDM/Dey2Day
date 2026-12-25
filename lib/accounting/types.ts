import type { InvoiceTypeId } from "./invoice-types";

export type InvoiceStatus = "draft" | "issued" | "debt" | "settled" | "canceled";
export type OrderStatus =
  | "registered"
  | "confirmed"
  | "preparing"
  | "ready"
  | "delivered"
  | "settled"
  | "canceled";
export type PaymentMethod = "cash" | "card" | "transfer" | "cheque" | "other";
export type PaymentDirection = "in" | "out";

/** Who the customer is: a person, a shop or a company. */
export type CustomerKind = "person" | "store" | "company";

export interface Customer {
  id: string;
  /** Short fixed code the owner uses to file this customer, e.g. C-1001. */
  code: string;
  kind: CustomerKind;
  name: string;
  /** First phone, required. */
  phone: string;
  /** Second phone, optional. */
  phone2: string;
  /** First address, required. */
  address: string;
  /** Second address, optional. */
  address2: string;
  note: string;
  /** Official-invoice fields of a shop or company; empty when not filled. */
  nationalId: string;
  registrationNumber: string;
  economicCode: string;
  postalCode: string;
  createdAt: string;
  updatedAt: string;
  /** Soft delete: hidden from new invoices, kept for old records. */
  isDeleted: boolean;
  /** Name of the panel user who filed this customer. */
  createdByName: string;
  /** Open balance: invoice totals minus received payments. */
  balance: number;
  invoiceCount: number;
}

export interface CustomerInput {
  /** Empty means "give me the next free code". */
  code: string;
  kind: CustomerKind;
  name: string;
  phone: string;
  phone2: string;
  address: string;
  address2: string;
  note: string;
  /** Official-invoice fields of a shop or company; empty when not filled. */
  nationalId: string;
  registrationNumber: string;
  economicCode: string;
  postalCode: string;
}

export interface InvoiceItem {
  id: string;
  invoiceId: string;
  productId: string | null;
  category: string;
  title: string;
  unit: string;
  quantity: number;
  /** Cake tiers; 0 when the line is not a cake. */
  layers: number;
  flavor: string;
  weightGrams: number;
  unitPrice: number;
  discount: number;
  lineTotal: number;
  sortOrder: number;
}

export interface Invoice {
  id: string;
  number: number;
  /** Kind of invoice: official, gift, and so on. */
  type: InvoiceTypeId;
  /** Extra fields of that kind (buyer and seller details); empty when not filled. */
  details: Record<string, string>;
  customerId: string | null;
  customerName: string;
  customerCode: string;
  customerPhone: string;
  issueDate: string;
  /** Delivery day (ISO YYYY-MM-DD) and clock; empty when not filled. */
  deliveryDate: string;
  deliveryTime: string;
  note: string;
  subtotal: number;
  discount: number;
  /** 10 percent tax, added to the total when the owner turns tax on. */
  tax: number;
  total: number;
  paid: number;
  balance: number;
  /** Customer's open balance before this invoice, kept as a snapshot. */
  previousBalance: number;
  /** True when the customer asked to add that balance to this invoice. */
  carryPrevious: boolean;
  status: InvoiceStatus;
  /** Name of the panel user who issued this invoice. */
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  items: InvoiceItem[];
  /** Money received for this invoice, with cheque and transfer details. */
  payments: Payment[];
  /** Extra customer fields from the customer file, when the invoice has one. */
  customerKind: string;
  customerPhone2: string;
  customerAddress: string;
  /** The order this invoice came from, when it was made from an order. */
  orderNumber: number | null;
  /** Note written on the order itself; this is the report note for such invoices. */
  orderNote: string;
  orderTitle: string;
  orderCakeText: string;
  orderDeliveryDate: string;
  orderDeliveryTime: string;
  recipientName: string;
  recipientPhone: string;
}

export interface InvoiceItemInput {
  productId?: string | null;
  category?: string;
  title: string;
  unit: string;
  quantity: number;
  layers?: number;
  flavor?: string;
  weightGrams?: number;
  unitPrice: number;
  discount: number;
}

export interface InvoiceInput {
  type: InvoiceTypeId;
  details: Record<string, string>;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  issueDate: string;
  deliveryDate: string;
  deliveryTime: string;
  /** Person who receives the order; the customer unless someone else collects it. */
  recipientName: string;
  recipientPhone: string;
  note: string;
  discount: number;
  /** Add 10 percent tax on the amount after discount. */
  withTax: boolean;
  paid: number;
  /** Add the customer's open balance to what this invoice settles. */
  carryPrevious: boolean;
  /** Skip stock deduction; used when the order already took stock. */
  skipStock?: boolean;
  method: PaymentMethod;
  /** Defined source card that received the deposit; empty when none. */
  sourceCardId: string;
  cheque: ChequeDetails;
  transfer: CardTransferDetails;
  status: "draft" | "issued";
  items: InvoiceItemInput[];
}

/** Paper cheque details, filled only when the payment method is «چک». */
export interface ChequeDetails {
  chequeNumber: string;
  chequeBank: string;
  chequeOwner: string;
  chequeNationalId: string;
  /** Due date of the cheque, ISO `YYYY-MM-DD`; empty when not filled. */
  chequeDate: string;
}

/** Card-to-card details, filled only when the method is «کارت به کارت». */
export interface CardTransferDetails {
  transferCard: string;
  transferTracking: string;
}

/** Part of one payment that settles one invoice. */
export interface PaymentAllocation {
  invoiceId: string;
  invoiceNumber: number | null;
  amount: number;
}

export interface Payment extends ChequeDetails, CardTransferDetails {
  id: string;
  direction: PaymentDirection;
  amount: number;
  method: PaymentMethod;
  paidAt: string;
  invoiceId: string | null;
  invoiceNumber: number | null;
  /** Invoices this payment closed; more than one for an aggregated settle. */
  allocations: PaymentAllocation[];
  customerId: string | null;
  customerName: string | null;
  /** Defined source card the money went into; empty when none was chosen. */
  sourceCardId: string;
  /** Source-card name snapshot; empty when none was chosen. */
  sourceCardName: string;
  title: string;
  note: string;
  /** Name of the panel user who recorded this payment. */
  createdByName: string;
  createdAt: string;
}

export interface PaymentInput extends ChequeDetails, CardTransferDetails {
  direction: PaymentDirection;
  amount: number;
  method: PaymentMethod;
  paidAt: string;
  invoiceId?: string | null;
  /** Several invoices paid by this one amount; set instead of `invoiceId`. */
  invoiceIds?: string[];
  customerId?: string | null;
  /** Defined source card the money went into; empty when none was chosen. */
  sourceCardId?: string;
  title: string;
  note: string;
}

/**
 * A source card defined in the panel («کارت مبدأ»).
 * It replaces the fixed expense-source list: every card belongs to one
 * panel user and carries its own balance and ledger.
 */
export interface SourceCard {
  id: string;
  /** Panel-facing name, e.g. «حساب پریناز», «حساب پریسا», «تنخواه». */
  name: string;
  /** Optional bank name. */
  bank: string;
  /** Card or account digits as typed; shown only masked. */
  cardNumber: string;
  /** Masked form for lists, e.g. «•••• ۹۸۷۶». */
  cardMasked: string;
  /** Bank account number (شماره حساب) as typed; empty when not set. */
  accountNumber: string;
  /** Panel user who owns this card; empty for the panel-password owner. */
  ownerUserId: string;
  /** Owner display name; «مدیر سیستم» for the panel-password owner. */
  ownerName: string;
  /** Balance the owner typed when the card was defined. */
  openingBalance: number;
  /** Opening balance + all deposits − all withdrawals of this card. */
  balance: number;
  isActive: boolean;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface SourceCardInput {
  name: string;
  bank: string;
  cardNumber: string;
  accountNumber: string;
  ownerUserId: string;
  openingBalance: number;
  isActive: boolean;
  note: string;
}

/** One confirmed movement of a source card: a deposit or a withdrawal. */
export interface CardTransaction {
  id: string;
  cardId: string;
  /** Card name at transaction time, kept even if the card is renamed later. */
  cardName: string;
  direction: PaymentDirection;
  amount: number;
  /** Signed amount: +deposit, −withdrawal. */
  signedAmount: number;
  /** Why it happened: expense, invoice payment, manual deposit, opening. */
  kind: "expense" | "payment" | "manual" | "opening";
  title: string;
  /** Ledger date (YYYY-MM-DD). */
  date: string;
  /** Source record: an expense id or a payment id; empty for manual/opening. */
  refId: string;
  refLabel: string;
  method: PaymentMethod | "";
  note: string;
  createdByName: string;
  createdAt: string;
}

/** A manual deposit (واریز دستی) for one card, written by its owner. */
export interface CardDepositInput {
  cardId: string;
  amount: number;
  date: string;
  title: string;
  method: PaymentMethod;
  note: string;
}

/** Account or cash box that paid an expense. **Deprecated:** kept only to
 *  read old rows; new rows store a source-card id in `sourceCardId`. */
export type ExpenseSource = "perinaz" | "parisa" | "tanakha";

export interface Expense extends ChequeDetails {
  id: string;
  title: string;
  category: string;
  amount: number;
  /** How many items were bought; 1 when the owner does not say. */
  quantity: number;
  /** Optional weight note typed by the user, e.g. «۵ کیلو»; empty when not said. */
  weightNote: string;
  /** Optional brand typed by the user; empty when not said. */
  brand: string;
  /** Optional shop name the expense was bought from; empty when not said. */
  shopName: string;
  spentAt: string;
  method: PaymentMethod;
  /** Card that paid; empty for old expenses. */
  sourceAccount: ExpenseSource | "";
  /** Defined source card that paid; empty when none was chosen. */
  sourceCardId: string;
  /** Source-card name snapshot; empty when none was chosen. */
  sourceCardName: string;
  /** Card the money went to; filled only for «کارت به کارت». */
  transferCardTo: string;
  /** Address of the uploaded receipt photo or PDF; empty when none. */
  attachmentUrl: string;
  attachmentName: string;
  note: string;
  /** Warehouse item this purchase added to stock; empty when none. */
  warehouseItemId: string;
  /** Quantity added to that warehouse item; 0 when none. */
  warehouseQty: number;
  /** Name of the panel user who recorded this expense. */
  createdByName: string;
  createdAt: string;
}

export interface ExpenseInput extends ChequeDetails {
  title: string;
  category: string;
  amount: number;
  quantity: number;
  /** Optional weight note; empty when not said. */
  weightNote: string;
  /** Optional brand; empty when not said. */
  brand: string;
  /** Optional shop name; empty when not said. */
  shopName: string;
  spentAt: string;
  method: PaymentMethod;
  /** Legacy fixed code that paid; kept readable for old rows. */
  sourceAccount: ExpenseSource | "";
  /** Defined source card that paid; empty when none was chosen. */
  sourceCardId: string;
  transferCardTo: string;
  attachmentUrl: string;
  attachmentName: string;
  note: string;
  /** Warehouse item this purchase adds to stock; empty when none. */
  warehouseItemId: string;
  /** Quantity added to that item; 0 when none. */
  warehouseQty: number;
}

export type WarehouseDirection = "in" | "out";
/** Which store a warehouse row belongs to: refrigerated or not. */
export type WarehouseStorage = "dry" | "cold";
export type WarehouseMovementKind =
  | "purchase"
  | "sale"
  | "manual_in"
  | "manual_out"
  | "sale_return"
  | "purchase_return";

/** One item kept in the warehouse. Stock is the sum of its movements. */
export interface WarehouseItem {
  id: string;
  storage: WarehouseStorage;
  name: string;
  unit: string;
  note: string;
  isActive: boolean;
  /** Total quantity that came in. */
  incoming: number;
  /** Total quantity that went out. */
  outgoing: number;
  /** Current stock: incoming − outgoing. */
  stock: number;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface WarehouseItemInput {
  storage: WarehouseStorage;
  name: string;
  unit: string;
  note: string;
  isActive: boolean;
  /** Initial stock to record as a manual entry when the item is created. */
  initialQuantity: number;
}

/** One row of the stock ledger: an incoming or outgoing movement. */
export interface WarehouseMovement {
  id: string;
  storage: WarehouseStorage;
  itemId: string;
  itemName: string;
  direction: WarehouseDirection;
  quantity: number;
  unit: string;
  kind: WarehouseMovementKind;
  /** Business day of the movement (YYYY-MM-DD). */
  occurredAt: string;
  note: string;
  refType: "" | "invoice" | "expense" | "order";
  refId: string;
  refLabel: string;
  createdByName: string;
  /** Exact time the row was saved (ISO timestamp). */
  createdAt: string;
}

export interface WarehouseMovementInput {
  itemId: string;
  direction: WarehouseDirection;
  quantity: number;
  unit: string;
  occurredAt: string;
  note: string;
}

/** How much of a warehouse item one unit of a product uses up. */
export interface WarehouseProductLink {
  id: string;
  storage: WarehouseStorage;
  itemId: string;
  productId: string;
  productTitle: string;
  qtyPerUnit: number;
}

/** One line of a custom order, e.g. «۱۰ عدد کوکی» or «۱ کیک دو طبقه». */
export interface CakeOrderItem {
  productId: string | null;
  /** Product category the line came from; empty for a product outside the menu. */
  category: string;
  title: string;
  /** Selling unit chosen for this line, e.g. «عدد» or «باکس۸تایی». */
  unit: string;
  quantity: number;
  /** Cake tiers; 0 when the line is not a cake. */
  layers: number;
  flavor: string;
  weightGrams: number;
  unitPrice: number;
}

export interface CakeOrder {
  id: string;
  number: number;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  /** Person who takes the order; the customer unless someone else collects it. */
  recipientName: string;
  recipientPhone: string;
  /** Product category this order was taken from, e.g. «کیک‌ها». */
  category: string;
  title: string;
  flavor: string;
  weightGrams: number;
  layers: number;
  cakeText: string;
  /** Lines of this order; old orders get one line from their own fields. */
  items: CakeOrderItem[];
  /** Day the owner took the order; filled automatically on save. */
  orderDate: string;
  deliveryDate: string;
  deliveryTime: string;
  /** Sum of the lines minus the discount; this is what the customer pays. */
  agreedPrice: number;
  /** Toman taken off the whole order, like the invoice discount. */
  discount: number;
  /** The invoice made from this order adds 10 percent tax. */
  withTax: boolean;
  deposit: number;
  /** How the customer paid the deposit: cash, card reader or card-to-card. */
  depositMethod: PaymentMethod;
  status: OrderStatus;
  note: string;
  /** Ask the invoice made from this order to settle the old balance too. */
  carryPrevious: boolean;
  invoiceId: string | null;
  invoiceNumber: number | null;
  /** Name of the panel user who took this order. */
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface CakeOrderInput {
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  recipientName: string;
  recipientPhone: string;
  category: string;
  title: string;
  flavor: string;
  weightGrams: number;
  layers: number;
  cakeText: string;
  items: CakeOrderItem[];
  deliveryDate: string;
  deliveryTime: string;
  agreedPrice: number;
  discount: number;
  withTax: boolean;
  deposit: number;
  depositMethod: PaymentMethod;
  carryPrevious: boolean;
  note: string;
}

/** Products the invoice form can pick from. */
export interface SellableProduct {
  id: string;
  title: string;
  category: string;
  unit: string;
  salePrice: number;
  /** Price for each selling unit; falls back to salePrice when empty. */
  unitPrices: Record<string, number>;
  sku: string;
}

export interface AccountingOverview {
  todaySales: number;
  todaySalesCount: number;
  todayExpenses: number;
  todayOrders: number;
  monthSales: number;
  monthExpenses: number;
  monthProfit: number;
  receivables: number;
  cashIn: number;
  cashOut: number;
  customerCount: number;
  openOrders: number;
}

export interface DailySalesRow {
  date: string;
  total: number;
  count: number;
  /** Money received that day. */
  income: number;
  /** Money paid out that day, payments out plus expenses. */
  outcome: number;
  /** Purchases (expenses) that day. */
  purchases: number;
}

export interface MonthlySalesRow {
  month: string;
  total: number;
  count: number;
}

export interface ProductSalesRow {
  title: string;
  quantity: number;
  total: number;
}

export interface DebtorRow {
  id: string;
  code: string;
  name: string;
  phone: string;
  balance: number;
}

export interface ExpenseBreakdownRow {
  category: string;
  total: number;
}

export interface CashflowRow {
  month: string;
  income: number;
  outcome: number;
}

export type NetIncomeGroup = "day" | "week" | "month";

/** One bucket of the net-income report (a day, a week or a month). */
export interface NetIncomeRow {
  /** ISO date of the bucket start (for month buckets, the first day). */
  key: string;
  /** Money received from customers (payments in). */
  receipts: number;
  /** Expenses recorded for purchases and costs. */
  expenses: number;
  /** Money paid out (payments out). */
  paymentsOut: number;
  /** receipts − expenses − paymentsOut. */
  net: number;
}

export interface NetIncomeReport {
  from: string;
  to: string;
  group: NetIncomeGroup;
  receipts: number;
  expenses: number;
  paymentsOut: number;
  net: number;
  rows: NetIncomeRow[];
}
