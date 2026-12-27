"use client";

import React from "react";
import type { StockStatus } from "@/lib/types";
import { STOCK_STATUS_LABELS } from "@/lib/types";
import { cn } from "@/lib/utils";

export function BrandMark({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
          light ? "bg-[#12b886] text-[#02211b]" : "bg-[var(--forest)] text-white"
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="currentColor">
          <rect x="9.75" y="4.5" width="4.5" height="15" rx="1.1" />
          <rect x="4.5" y="9.75" width="15" height="4.5" rx="1.1" />
        </svg>
      </span>
      <span className="text-[1.02rem] font-bold tracking-[-0.025em]">
        <span className={light ? "text-white" : "text-[var(--forest)]"}>
          Akash Medicals
        </span>
      </span>
    </span>
  );
}

export function StockStatusBadge({ status }: { status: StockStatus }) {
  const styles: Record<StockStatus, string> = {
    in_stock:
      "bg-[var(--stock-in-bg)] text-[var(--stock-in)] border-[var(--stock-in-border)]",
    low_stock:
      "bg-[var(--stock-low-bg)] text-[var(--stock-low)] border-[var(--stock-low-border)]",
    out_of_stock:
      "bg-[var(--stock-out-bg)] text-[var(--stock-out)] border-[var(--stock-out-border)]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[12px] font-semibold whitespace-nowrap",
        styles[status]
      )}
    >
      {STOCK_STATUS_LABELS[status]}
    </span>
  );
}
