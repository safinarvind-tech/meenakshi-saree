"use client";

import { FileDown } from "lucide-react";

/** Opens the browser's print window, where "Save as PDF" downloads the invoice. */
export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="btn-primary print:hidden">
      <FileDown className="size-4" /> Download PDF
    </button>
  );
}
