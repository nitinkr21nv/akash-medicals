"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  DoorOpen,
  FileBadge2,
  Pill,
  QrCode,
  UserCheck,
  X,
} from "lucide-react";
import type { LicenceDetails, PharmacistDetails } from "@/lib/types";
import { cn } from "@/lib/utils";
import { QrStandeeCard } from "./QrStandeeCard";

export type TourHotspotId = "shelves" | "pharmacist" | "licences" | "qr";

interface HotspotConfig {
  id: TourHotspotId;
  label: string;
  shortDesc: string;
  x: number; // % left
  y: number; // % top
  focusScale: number;
  focusTx: number; // % translate X
  focusTy: number; // % translate Y
  icon: React.ComponentType<{ className?: string }>;
}

const HOTSPOTS: HotspotConfig[] = [
  {
    id: "shelves",
    label: "Medicine shelves",
    shortDesc: "Search stock availability",
    x: 16,
    y: 48,
    focusScale: 1.48,
    focusTx: 16,
    focusTy: 0,
    icon: Pill,
  },
  {
    id: "pharmacist",
    label: "Pharmacist counter",
    shortDesc: "Registered pharmacist details",
    x: 46,
    y: 62,
    focusScale: 1.38,
    focusTx: 0,
    focusTy: -5,
    icon: UserCheck,
  },
  {
    id: "licences",
    label: "Licence display",
    shortDesc: "Form 20 & Form 21 info",
    x: 83,
    y: 42,
    focusScale: 1.5,
    focusTx: -16,
    focusTy: 4,
    icon: FileBadge2,
  },
  {
    id: "qr",
    label: "QR counter",
    shortDesc: "Scan or download A5 standee",
    x: 60.5,
    y: 55,
    focusScale: 1.58,
    focusTx: -6,
    focusTy: -4,
    icon: QrCode,
  },
];

interface VirtualPharmacyTourProps {
  licence: LicenceDetails;
  pharmacist: PharmacistDetails;
  storeAddress: string;
  storePhone: string;
  qrUrl: string;
  totalMedicines: number;
  inStockCount: number;
  onJumpToAvailability: () => void;
}

export function VirtualPharmacyTour({
  licence,
  pharmacist,
  storeAddress,
  storePhone,
  qrUrl,
  totalMedicines,
  inStockCount,
  onJumpToAvailability,
}: VirtualPharmacyTourProps) {
  // stage: "exterior" -> "entering" (doors part + dolly) -> "interior"
  const [stage, setStage] = useState<"exterior" | "entering" | "interior">("exterior");
  const [activeHotspot, setActiveHotspot] = useState<TourHotspotId | null>(null);

  const handleEnter = () => {
    setStage("entering");
    setActiveHotspot(null);
    window.setTimeout(() => {
      setStage("interior");
    }, 950);
  };

  const handleExit = () => {
    setActiveHotspot(null);
    setStage("exterior");
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (activeHotspot) {
          setActiveHotspot(null);
        } else if (stage === "interior") {
          setStage("exterior");
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeHotspot, stage]);

  const currentFocus = activeHotspot
    ? HOTSPOTS.find((h) => h.id === activeHotspot)
    : null;

  const interiorTransform = currentFocus
    ? `scale(${currentFocus.focusScale}) translate(${currentFocus.focusTx}%, ${currentFocus.focusTy}%)`
    : "scale(1) translate(0%, 0%)";

  return (
    <div className="relative overflow-hidden rounded-[24px] border border-[var(--line-dark)] bg-[#041326] shadow-[0_32px_80px_-28px_rgba(4,19,38,0.65)]">
      {/* Main Viewport Stage — fits cleanly in one desktop screen */}
      <div className="relative h-[320px] w-full overflow-hidden sm:h-[460px] lg:h-[min(64vh,540px)]">
        {/* INTERIOR LAYER (pre-visible right behind parting glass doors during entering!) */}
        <div
          className={cn(
            "absolute inset-0 transition-opacity duration-[650ms] ease-out",
            stage === "exterior"
              ? "pointer-events-none opacity-0"
              : "opacity-100"
          )}
        >
          <div
            className="relative h-full w-full transition-transform duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
            style={{ transform: interiorTransform }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/pharmacy-interior-blue.jpg"
              alt="Illustrative interior concept of Akash Medicals pharmacy with medicine shelves, counter, licence area, and QR standee"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-[#041326]/12" />

            {/* 4 Accessible Interactive Hotspots */}
            {HOTSPOTS.map((spot) => {
              const Icon = spot.icon;
              const isSelected = activeHotspot === spot.id;
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() =>
                    setActiveHotspot((prev) => (prev === spot.id ? null : spot.id))
                  }
                  style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                  aria-label={`${spot.label}: ${spot.shortDesc}`}
                  className={cn(
                    "group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-transform duration-200 focus-visible:outline-none",
                    isSelected ? "z-30 scale-110" : "z-20 hover:scale-105"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-full border-2 shadow-lg transition-colors sm:h-11 sm:w-11",
                      isSelected
                        ? "border-white bg-[#1769e0] text-white"
                        : "border-[#66d9ef] bg-[#071d36]/88 text-[#66d9ef] group-hover:bg-[#1769e0] group-hover:text-white"
                    )}
                  >
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <span className="mt-1.5 hidden rounded-full bg-[#071d36]/90 px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap text-white shadow md:inline-block">
                    {spot.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Interior Top Bar Controls */}
          <div className="absolute top-3 right-3 left-3 z-30 flex items-center justify-between gap-2 sm:top-5 sm:right-5 sm:left-5">
            <div className="flex items-center gap-2">
              {activeHotspot && (
                <button
                  type="button"
                  onClick={() => setActiveHotspot(null)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#071d36]/85 px-3.5 py-2 text-[12px] font-semibold text-white backdrop-blur-md hover:bg-[#1769e0] cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Overview
                </button>
              )}
              <span className="hidden rounded-full border border-white/15 bg-[#071d36]/75 px-3 py-1.5 text-[12px] text-[#eaf4ff] backdrop-blur-md sm:inline-block">
                Select any hotspot to inspect
              </span>
            </div>

            <button
              type="button"
              onClick={handleExit}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#071d36]/90 px-4 py-2 text-[12px] font-semibold text-white backdrop-blur-md hover:bg-[#1769e0] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Exit Tour
            </button>
          </div>

          {/* Hotspot Info Drawer Panel */}
          {activeHotspot && (
            <div className="absolute right-3 bottom-3 left-3 z-40 max-h-[65%] overflow-y-auto rounded-2xl border border-[#66d9ef]/30 bg-[#071d36]/94 p-4 text-white shadow-2xl backdrop-blur-xl sm:right-5 sm:bottom-5 sm:left-auto sm:w-[340px] sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <h4 className="text-[16px] font-bold text-white">
                  {HOTSPOTS.find((h) => h.id === activeHotspot)?.label}
                </h4>
                <button
                  type="button"
                  onClick={() => setActiveHotspot(null)}
                  className="rounded-full p-1 text-[#a6bdd6] hover:bg-white/10 hover:text-white cursor-pointer"
                  aria-label="Close hotspot details"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {activeHotspot === "shelves" && (
                <div className="mt-3 space-y-3 text-[13px] text-[#cfe0f5]">
                  <p>
                    <strong className="text-white">{totalMedicines}</strong> illustrative medicines listed, with{" "}
                    <strong className="text-[#66d9ef]">{inStockCount}</strong> currently marked In Stock.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      handleExit();
                      onJumpToAvailability();
                    }}
                    className="btn-primary w-full py-2.5 text-[13px]"
                  >
                    Open Medicine Search
                  </button>
                </div>
              )}

              {activeHotspot === "pharmacist" && (
                <dl className="mt-3 space-y-2 text-[13px]">
                  <div className="flex justify-between gap-2 border-b border-white/10 pb-1.5">
                    <dt className="text-[#a6bdd6]">Name</dt>
                    <dd className="font-medium text-white">{pharmacist.name}</dd>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-white/10 pb-1.5">
                    <dt className="text-[#a6bdd6]">Reg. no.</dt>
                    <dd className="font-mono-tabular text-white">{pharmacist.registrationNumber}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#a6bdd6]">Qualification</dt>
                    <dd className="text-white">{pharmacist.qualification}</dd>
                  </div>
                </dl>
              )}

              {activeHotspot === "licences" && (
                <dl className="mt-3 space-y-2 text-[13px]">
                  <div className="flex justify-between gap-2 border-b border-white/10 pb-1.5">
                    <dt className="text-[#a6bdd6]">Form 20</dt>
                    <dd className="font-mono-tabular text-white">{licence.form20Number}</dd>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-white/10 pb-1.5">
                    <dt className="text-[#a6bdd6]">Form 21</dt>
                    <dd className="font-mono-tabular text-white">{licence.form21Number}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#a6bdd6]">Validity</dt>
                    <dd className="text-white">{licence.validFrom} — {licence.validUntil}</dd>
                  </div>
                </dl>
              )}

              {activeHotspot === "qr" && (
                <div className="mt-3">
                  <QrStandeeCard
                    storeName={licence.storeName}
                    address={storeAddress}
                    phone={storePhone}
                    qrUrl={qrUrl}
                    compact
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* EXTERIOR LAYER (sits above interior, parts glass doors & dollies cleanly through!) */}
        <div
          className={cn(
            "absolute inset-0 transition-all duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform",
            stage === "exterior" && "opacity-100 scale-100",
            stage === "entering" && "pointer-events-none opacity-0 scale-[2.25]",
            stage === "interior" && "pointer-events-none opacity-0 scale-[2.25]"
          )}
          style={{ transformOrigin: "50% 66%" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/pharmacy-exterior-blue.jpg"
            alt="Akash Medicals illuminated medical-blue pharmacy storefront concept"
            className="h-full w-full object-cover"
          />

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#041326]/82 via-transparent to-[#041326]/22" />

          {/* Precisely aligned double glass door leaf overlays (invisible when closed, smooth reveal when parting) */}
          <div
            className="pointer-events-none absolute bottom-[12.5%] left-[43.2%] h-[42.5%] w-[13.6%] overflow-hidden"
            aria-hidden="true"
          >
            {/* Warm interior light bloom between doors as they part */}
            <div
              className={cn(
                "absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(234,244,255,0.55)_0%,rgba(102,217,239,0.18)_60%,transparent_100%)] transition-opacity duration-500",
                stage === "entering" ? "opacity-100" : "opacity-0"
              )}
            />
            <div
              className={cn(
                "absolute inset-y-0 left-0 w-1/2 border-r transition-all duration-700 ease-out",
                stage === "entering"
                  ? "-translate-x-full border-[#66d9ef]/80 bg-[#071d36]/25 backdrop-blur-[1px]"
                  : "translate-x-0 border-transparent bg-transparent"
              )}
            />
            <div
              className={cn(
                "absolute inset-y-0 right-0 w-1/2 border-l transition-all duration-700 ease-out",
                stage === "entering"
                  ? "translate-x-full border-[#66d9ef]/80 bg-[#071d36]/25 backdrop-blur-[1px]"
                  : "translate-x-0 border-transparent bg-transparent"
              )}
            />
          </div>

          <div className="absolute inset-x-0 bottom-0 flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-end sm:p-8">
            <div>
              <p className="text-[12px] font-medium text-[#66d9ef]">
                Interactive virtual tour · Illustrative concept
              </p>
              <h3 className="mt-1 text-[clamp(1.25rem,2.6vw,1.9rem)] font-bold tracking-tight text-white">
                Step inside Akash Medicals
              </h3>
            </div>
            <button
              type="button"
              onClick={handleEnter}
              className="btn-primary shadow-xl"
            >
              <DoorOpen className="h-4 w-4" aria-hidden="true" />
              Explore Our Pharmacy
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Accessible Hotspot Pills (Great for mobile touch & keyboard users!) */}
      {stage === "interior" && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#071d36] px-4 py-3 sm:px-6">
          <div className="flex flex-wrap gap-2">
            {HOTSPOTS.map((spot) => {
              const Icon = spot.icon;
              const active = activeHotspot === spot.id;
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => setActiveHotspot(active ? null : spot.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer",
                    active
                      ? "border-[#66d9ef] bg-[#1769e0] text-white"
                      : "border-white/15 bg-white/5 text-[#cfe0f5] hover:border-[#66d9ef] hover:text-white"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {spot.label}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-[#8aa5c2]">
            Illustrative concept only
          </span>
        </div>
      )}
    </div>
  );
}
