"use client";

import React, { useRef, useState, useSyncExternalStore } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Download, Printer, Copy, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface QrStandeeProps {
  storeName: string;
  address: string;
  phone: string;
  qrUrl: string;
  isUnconfirmed?: boolean;
  compact?: boolean;
}

export function QrStandeeCard({
  storeName,
  address,
  phone,
  qrUrl,
  isUnconfirmed = false,
  compact = false,
}: QrStandeeProps) {
  const [copied, setCopied] = useState(false);
  const canvasWrapperRef = useRef<HTMLDivElement>(null);

  const clientOrigin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "https://akashmedicals.demo"
  );

  const resolvedUrl =
    qrUrl && qrUrl.trim().length > 0
      ? qrUrl.trim()
      : `${clientOrigin}/#availability`;

  const handleDownloadPng = () => {
    const qrCanvas = canvasWrapperRef.current?.querySelector("canvas");
    if (!qrCanvas) return;

    // Render crisp high-resolution A5 portrait standee PNG (1240 x 1748 px ~ 210dpi A5)
    const out = document.createElement("canvas");
    out.width = 1240;
    out.height = 1748;
    const ctx = out.getContext("2d");
    if (!ctx) return;

    // Background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, out.width, out.height);

    // Forest green header block
    ctx.fillStyle = "#032c24";
    ctx.fillRect(0, 0, out.width, 390);
    ctx.fillStyle = "#087f5b";
    ctx.fillRect(0, 390, out.width, 18);

    // Cross emblem
    ctx.fillStyle = "#12b886";
    ctx.fillRect(580, 62, 80, 80);
    ctx.fillStyle = "#032c24";
    ctx.fillRect(610, 76, 20, 52);
    ctx.fillRect(594, 92, 52, 20);

    // Store Name
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 84px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(storeName, 620, 238);

    ctx.fillStyle = "#cdeee1";
    ctx.font = "500 34px system-ui, sans-serif";
    ctx.fillText("Gorakhpur · Retail Pharmacy", 620, 300);

    ctx.fillStyle = "#d7ede2";
    ctx.font = "500 26px system-ui, sans-serif";
    ctx.fillText("Scan to Check Live Medicine Availability", 620, 352);

    // QR frame
    ctx.strokeStyle = "#d4e0da";
    ctx.lineWidth = 4;
    ctx.strokeRect(270, 510, 700, 700);
    ctx.drawImage(qrCanvas, 310, 550, 620, 620);

    // Instructions
    ctx.fillStyle = "#0b1f17";
    ctx.font = "700 44px system-ui, sans-serif";
    ctx.fillText("No app download required", 620, 1300);

    ctx.fillStyle = "#425c51";
    ctx.font = "400 32px system-ui, sans-serif";
    ctx.fillText("Point your phone camera at this QR code", 620, 1356);
    ctx.fillText("to view In Stock, Low Stock & Out of Stock updates.", 620, 1404);

    // URL pill
    ctx.fillStyle = "#eef6f2";
    ctx.fillRect(140, 1458, 960, 70);
    ctx.fillStyle = "#065f46";
    ctx.font = "500 26px monospace";
    const truncated =
      resolvedUrl.length > 52 ? `${resolvedUrl.slice(0, 49)}...` : resolvedUrl;
    ctx.fillText(truncated, 620, 1502);

    // Footer strip
    ctx.fillStyle = "#eef6f2";
    ctx.fillRect(0, 1580, out.width, 168);
    ctx.fillStyle = "#0b1f17";
    ctx.font = "600 28px system-ui, sans-serif";
    const shortAddr = address.length > 62 ? `${address.slice(0, 59)}...` : address;
    ctx.fillText(shortAddr, 620, 1644);
    ctx.fillStyle = "#425c51";
    ctx.font = "500 26px monospace";
    ctx.fillText(
      `Call / WhatsApp: ${phone}${isUnconfirmed ? " (Sample)" : ""}`,
      620,
      1694
    );

    const link = document.createElement("a");
    link.download = "Akash-Medicals-A5-QR-Standee.png";
    link.href = out.toDataURL("image/png");
    link.click();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(resolvedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col gap-4">
      {/* On-screen preview card + print target */}
      <div
        className={cn(
          "print-standee-only mx-auto flex w-full flex-col overflow-hidden rounded-[20px] border border-[var(--line-strong)] bg-white text-center shadow-[0_20px_50px_-24px_rgba(3,61,46,0.22)]",
          compact ? "max-w-[340px]" : "max-w-[380px]"
        )}
      >
        <div className="bg-[var(--forest)] px-6 py-6 text-white">
          <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#12b886] text-[#02211b]">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
              <rect x="9.5" y="4" width="5" height="16" rx="1.2" />
              <rect x="4" y="9.5" width="16" height="5" rx="1.2" />
            </svg>
          </div>
          <h3 className="text-2xl font-bold tracking-tight">
            {storeName}
          </h3>
          <p className="mt-1 text-[13px] font-medium text-[#cdeee1]">
            Scan to check medicine availability
          </p>
        </div>
        <div className="h-1.5 w-full bg-[#087f5b]" />

        <div className="flex flex-1 flex-col items-center justify-center px-6 py-6">
          <div
            ref={canvasWrapperRef}
            className="rounded-2xl border border-[var(--line)] bg-white p-3.5 shadow-sm"
          >
            <QRCodeCanvas
              value={resolvedUrl || "https://akashmedicals.demo"}
              size={compact ? 172 : 200}
              bgColor="#ffffff"
              fgColor="#033d2e"
              level="M"
              includeMargin={false}
            />
          </div>
          <p className="mt-4 text-[14px] font-semibold text-[var(--ink)]">
            Point your camera to view stock status
          </p>
          <p className="mt-1 text-[12px] text-[var(--ink-subtle)]">
            In Stock, Low Stock &amp; Out of Stock — No app required
          </p>
          <p className="mt-3 max-w-full truncate rounded-full bg-[var(--bg-tint)] px-3 py-1 font-mono-tabular text-[11px] text-[var(--emerald)]">
            {resolvedUrl}
          </p>
        </div>

        <div className="border-t border-[var(--line)] bg-[var(--bg-tint)] px-5 py-3.5 text-[11px] text-[var(--ink-muted)]">
          <p className="font-medium text-[var(--ink)]">{address}</p>
          <p className="mt-0.5 font-mono-tabular">
            {phone}
          </p>
        </div>
      </div>

      {/* Action buttons (hidden during print) */}
      <div className="no-print flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={handleDownloadPng}
          className="btn-primary px-4 py-2.5 text-[12.5px]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Download PNG
        </button>
        <button
          type="button"
          onClick={handlePrint}
          className="btn-secondary px-4 py-2.5 text-[12.5px]"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          Print A5
        </button>
        <button
          type="button"
          onClick={handleCopy}
          className="btn-secondary px-3.5 py-2.5 text-[12.5px]"
          aria-label="Copy QR destination URL"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[var(--emerald)]" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy link
            </>
          )}
        </button>
      </div>
    </div>
  );
}
