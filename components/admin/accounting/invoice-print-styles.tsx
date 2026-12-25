/**
 * Print rules shared by the invoice page and the template builder preview.
 *
 * The sheet keeps the ratio of an A4 page (186mm × 270mm of printable area)
 * on screen too, so the percent positions of custom layers print where the
 * owner sees them.
 */
export function InvoicePrintStyles() {
  return (
    <style>{`
      .invoice-sheet-wrap { container-type: inline-size; }
      .invoice-sheet { min-height: calc(100cqw * 270 / 186); }
      @media print {
        @page { size: A4; margin: 12mm; }
        html, body { background: #fff !important; }
        .no-print { display: none !important; }
        .print-area { display: block !important; width: 100% !important; }
        .invoice-sheet {
          border: 0 !important;
          box-shadow: none !important;
          border-radius: 0 !important;
          padding: 0 !important;
          max-width: none !important;
          min-height: 270mm !important;
        }
        .invoice-sheet table { font-size: 10pt; }
        .invoice-sheet tr { break-inside: avoid; }
        .invoice-sheet * {
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
      }
    `}</style>
  );
}
