"use client";

import type { Invoice } from "@/lib/accounting/types";
import { INVOICE_EXPORT_COLUMNS } from "@/lib/accounting/export-columns";
import { ExportMenu } from "@/components/admin/accounting/export-menu";

/**
 * Export button for the invoice list.
 *
 * This wrapper is a client component because the column definitions hold
 * functions; a server page cannot pass functions to a client component.
 */
export function InvoicesExport({ invoices }: { invoices: Invoice[] }) {
  return (
    <ExportMenu
      title="فهرست فاکتورهای فروش"
      fileBase="invoices"
      kind="invoices"
      columns={INVOICE_EXPORT_COLUMNS}
      rows={invoices}
      toTextRow={(row) =>
        Object.fromEntries(INVOICE_EXPORT_COLUMNS.map((c) => [c.key, c.text(row)]))
      }
      toRawRow={(row) =>
        Object.fromEntries(INVOICE_EXPORT_COLUMNS.map((c) => [c.key, c.raw(row)]))
      }
    />
  );
}
