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
}

export interface InvoiceItem {
  id: string;
  invoiceId: string;
  productId: string | null;
  title: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  lineTotal: number;
  sortOrder: number;
}

export interface Invoice {
  id: string;
  number: number;
  customerId: string | null;
  customerName: string;
  customerCode: string;
  customerPhone: string;
  issueDate: string;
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
  title: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  discount: number;
}

export interface InvoiceInput {
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  issueDate: string;
  note: string;
  discount: number;
  /** Add 10 percent tax on the amount after discount. */
  withTax: boolean;
  paid: number;
  /** Add the customer's open balance to what this invoice settles. */
  carryPrevious: boolean;
  method: PaymentMethod;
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
  title: string;
  note: string;
}

/** Account or cash box that paid an expense. */
export type ExpenseSource = "perinaz" | "parisa" | "tanakha";

export interface Expense extends ChequeDetails {
  id: string;
  title: string;
  category: string;
  amount: number;
  /** How many items were bought; 1 when the owner does not say. */
  quantity: number;
  spentAt: string;
  method: PaymentMethod;
  /** Account that paid; empty for old expenses. */
  sourceAccount: ExpenseSource | "";
  /** Card the money went to; filled only for «کارت به کارت». */
  transferCardTo: string;
  /** Address of the uploaded receipt photo or PDF; empty when none. */
  attachmentUrl: string;
  attachmentName: string;
  note: string;
  /** Name of the panel user who recorded this expense. */
  createdByName: string;
  createdAt: string;
}

export interface ExpenseInput extends ChequeDetails {
  title: string;
  category: string;
  amount: number;
  quantity: number;
  spentAt: string;
  method: PaymentMethod;
  sourceAccount: ExpenseSource | "";
  transferCardTo: string;
  attachmentUrl: string;
  attachmentName: string;
  note: string;
}

/** One line of a custom order, e.g. «۱۰ عدد کوکی» or «۱ کیک دو طبقه». */
export interface CakeOrderItem {
  productId: string | null;
  /** Product category the line came from; empty for a product outside the menu. */
  category: string;
  title: string;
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
