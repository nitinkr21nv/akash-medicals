"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileBadge2,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Search,
  Star,
  UserCheck,
  X,
} from "lucide-react";
import { usePharmacyStore } from "@/lib/store";
import { MEDICINE_CATEGORIES, type StockStatus } from "@/lib/types";
import {
  cn,
  formatDisplayDate,
  sanitizePhoneForTel,
  sanitizePhoneForWhatsApp,
} from "@/lib/utils";
import { BrandMark, StockStatusBadge } from "./BrandUI";
import { MagneticWrap } from "./MagneticButton";
import { QrStandeeCard } from "./QrStandeeCard";
import { VirtualPharmacyTour } from "./VirtualPharmacyTour";
import { HeroBottleFallback } from "./three/HeroBottleExperience";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const HeroBottleExperience = dynamic(
  () => import("./three/HeroBottleExperience"),
  {
    ssr: false,
    loading: () => <HeroBottleFallback />,
  }
);

const QrScanScene = dynamic(() => import("./three/QrScanScene"), {
  ssr: false,
  loading: () => <div className="h-[300px] w-full sm:h-[340px]" />,
});

const NAV_LINKS = [
  { id: "story", href: "#story", label: "Explore" },
  { id: "pharmacy", href: "#pharmacy", label: "Pharmacy" },
  { id: "availability", href: "#availability", label: "Availability" },
  { id: "licences", href: "#licences", label: "Licences" },
  { id: "qr", href: "#qr", label: "QR Code" },
  { id: "contact", href: "#contact", label: "Contact" },
];

const PAGE_SIZE = 8;
const INTRO_SESSION_KEY = "akash_medicals_intro_seen_v1";

export default function PublicPharmacySite() {
  const { state, hydrated } = usePharmacyStore();
  const rootRef = useRef<HTMLDivElement>(null);
  const storyTrackRef = useRef<HTMLElement>(null);
  const scrollBarRef = useRef<HTMLDivElement>(null);

  // Refs shared directly with R3F useFrame loop (zero React re-renders per frame!)
  const bottleProgressRef = useRef<number>(0);
  const introProgressRef = useRef<number>(1);

  const [showIntroBanner, setShowIntroBanner] = useState(false);
  const [introBrandVisible, setIntroBrandVisible] = useState(false);
  const [scrollStage, setScrollStage] = useState<"discover" | "opening">("discover");

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<string>("story");

  // Medicine search, filters & pagination
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | StockStatus>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);

  const stats = useMemo(() => {
    const total = state.medicines.length;
    const inStock = state.medicines.filter((m) => m.status === "in_stock").length;
    const lowStock = state.medicines.filter((m) => m.status === "low_stock").length;
    const outOfStock = state.medicines.filter((m) => m.status === "out_of_stock").length;
    return { total, inStock, lowStock, outOfStock };
  }, [state.medicines]);

  const filteredMedicines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.medicines.filter((med) => {
      if (statusFilter !== "all" && med.status !== statusFilter) return false;
      if (categoryFilter !== "all" && med.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        med.name.toLowerCase().includes(q) ||
        med.genericName.toLowerCase().includes(q) ||
        med.category.toLowerCase().includes(q) ||
        med.manufacturer.toLowerCase().includes(q) ||
        (med.form && med.form.toLowerCase().includes(q)) ||
        (med.strength && med.strength.toLowerCase().includes(q))
      );
    });
  }, [state.medicines, searchQuery, statusFilter, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredMedicines.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedMedicines = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredMedicines.slice(start, start + PAGE_SIZE);
  }, [filteredMedicines, safePage]);

  // Brief 2.4s cinematic opening timeline once per session (skippable & non-blocking!)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem(INTRO_SESSION_KEY) === "true";
    } catch {
      alreadySeen = true;
    }
    if (alreadySeen) return;

    introProgressRef.current = 0;
    const startTimer = window.setTimeout(() => {
      setShowIntroBanner(true);
    }, 0);

    const tl = gsap.timeline({
      onComplete: () => {
        try {
          window.sessionStorage.setItem(INTRO_SESSION_KEY, "true");
        } catch {
          // Ignore
        }
        setShowIntroBanner(false);
        setIntroBrandVisible(false);
        // Settle smoothly back to closed or current scroll progress
        bottleProgressRef.current = Math.max(0, window.scrollY / 600);
      },
    });

    tl.to(introProgressRef, { current: 1, duration: 1.0, ease: "power3.out" }, 0)
      .to(bottleProgressRef, { current: 0.78, duration: 1.4, ease: "power2.inOut" }, 0.35)
      .call(() => setIntroBrandVisible(true), [], 1.05)
      .to(bottleProgressRef, { current: 0, duration: 0.75, ease: "power2.out" }, 1.85);

    return () => {
      window.clearTimeout(startTimer);
      tl.kill();
    };
  }, []);

  const handleSkipIntro = () => {
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, "true");
    } catch {
      // Ignore
    }
    gsap.killTweensOf(introProgressRef);
    gsap.killTweensOf(bottleProgressRef);
    introProgressRef.current = 1;
    bottleProgressRef.current = 0;
    setShowIntroBanner(false);
    setIntroBrandVisible(false);
  };

  // Zero-re-render GPU transform scroll progress bar + active nav tracking
  useEffect(() => {
    let prevNav = "story";
    const onScroll = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      if (scrollBarRef.current) {
        scrollBarRef.current.style.transform = `scaleX(${ratio})`;
      }

      const probeY = window.scrollY + 200;
      let current = "story";
      for (const link of NAV_LINKS) {
        const el = document.getElementById(link.id);
        if (el && el.offsetTop <= probeY) {
          current = link.id;
        }
      }
      if (current !== prevNav) {
        prevNav = current;
        setActiveNav(current);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Reversible scroll-driven GSAP ScrollTrigger for Bottle Opening & Exploded View
  useGSAP(
    () => {
      if (storyTrackRef.current) {
        ScrollTrigger.create({
          trigger: storyTrackRef.current,
          start: "top top",
          end: "bottom bottom",
          scrub: true,
          onUpdate: (self) => {
            bottleProgressRef.current = self.progress;
            setScrollStage(self.progress > 0.36 ? "opening" : "discover");
          },
        });
      }

      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) return;

      gsap.utils.toArray<HTMLElement>(".section-settle").forEach((el) => {
        gsap.from(el, {
          y: 22,
          duration: 0.65,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: el,
            start: "top 92%",
            once: true,
          },
        });
      });
    },
    { scope: rootRef }
  );

  const jumpToAvailability = () => {
    const el = document.getElementById("availability");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const telHref = `tel:${sanitizePhoneForTel(state.contact.phone)}`;
  const hasWhatsApp = Boolean(state.contact.whatsapp && state.contact.whatsapp.trim());
  const waHref = hasWhatsApp
    ? `https://wa.me/${sanitizePhoneForWhatsApp(state.contact.whatsapp)}?text=${encodeURIComponent(
        "Hello Akash Medicals, I would like to check medicine availability."
      )}`
    : "";

  const fullAddress = `${state.contact.addressLine1}, ${state.contact.cityStatePin}`;

  return (
    <div ref={rootRef} className="min-h-screen bg-[var(--soft-white)] text-[var(--ink)]">
      {/* GPU-composited scroll progress indicator (zero React re-renders) */}
      <div
        ref={scrollBarRef}
        className="no-print fixed top-0 right-0 left-0 z-50 h-[2.5px] origin-left bg-[var(--cyan)] will-change-transform"
        style={{ transform: "scaleX(0)" }}
        aria-hidden="true"
      />

      {/* Minimal sticky Midnight-Navy Navbar */}
      <header className="no-print sticky top-0 z-40 border-b border-[var(--line-dark)] bg-[var(--navy)]/95 text-white backdrop-blur-md">
        <div className="mx-auto flex h-[68px] max-w-[1340px] items-center justify-between px-5 sm:px-8 lg:px-10">
          <Link href="/" className="shrink-0" aria-label="Akash Medicals Home">
            <BrandMark light />
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            {NAV_LINKS.map((link) => {
              const active = activeNav === link.id;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "relative rounded-full px-3.5 py-2 text-[14px] font-medium transition-colors",
                    active ? "text-white" : "text-[#a6bdd6] hover:text-white"
                  )}
                >
                  {link.label}
                  {active && (
                    <span className="absolute right-3.5 bottom-1 left-3.5 h-[2px] rounded-full bg-[var(--cyan)]" />
                  )}
                </a>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 sm:flex">
            <a
              href={telHref}
              className="hidden items-center gap-1.5 text-[13px] font-semibold text-[#eaf4ff] transition-colors hover:text-[var(--cyan)] md:inline-flex"
            >
              <Phone className="h-3.5 w-3.5 text-[var(--cyan)]" aria-hidden="true" />
              <span className="font-mono-tabular">{state.contact.phone}</span>
            </a>
            <Link
              href="/admin"
              className="rounded-full border border-[#66d9ef]/35 bg-[#1769e0]/20 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:border-[#66d9ef] hover:bg-[#1769e0]"
            >
              Staff Login
            </Link>
          </div>

          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white sm:hidden"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-white/10 bg-[var(--navy-deep)] px-5 py-4 sm:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-[15px] font-medium text-[#eaf4ff] hover:bg-white/10"
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-3 flex gap-2.5 border-t border-white/10 pt-3">
                <a href={telHref} className="btn-ghost-dark flex-1 py-2.5 text-[13px]">
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  Call
                </a>
                <Link href="/admin" className="btn-primary flex-1 py-2.5 text-[13px]">
                  Staff Login
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="no-print">
        {/* SCENES 01 & 02 — FULL-BLEED DYNAMIC-VIEWPORT 3D BOTTLE STORY */}
        <section
          id="story"
          ref={storyTrackRef}
          className="relative h-[185dvh] bg-[radial-gradient(ellipse_at_64%_48%,#0f3b70_0%,#071d36_52%,#041326_100%)] text-white"
        >
          <div className="sticky top-[68px] h-[calc(100dvh-68px)] min-h-[540px] overflow-hidden">
            {/* Full-bleed responsive 3D Canvas (zero rectangular box clipping on mobile!) */}
            <div className="absolute inset-0 z-10">
              <HeroBottleExperience
                progressRef={bottleProgressRef}
                introRef={introProgressRef}
              />
            </div>

            {/* Subtle top-to-bottom readability scrim on mobile only */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 z-15 h-[50%] bg-gradient-to-b from-[#041326]/95 via-[#071d36]/72 to-transparent lg:hidden"
              aria-hidden="true"
            />

            {/* Optional non-blocking Intro Controls & Brand Reveal */}
            {showIntroBanner && (
              <div className="absolute inset-x-0 top-3 z-30 flex items-center justify-between px-5 sm:px-8 lg:px-10">
                <span
                  className={cn(
                    "text-[12px] font-semibold tracking-tight text-[#66d9ef] transition-opacity duration-500",
                    introBrandVisible ? "opacity-100" : "opacity-0"
                  )}
                >
                  Akash Medicals · Gorakhpur
                </span>
                <button
                  type="button"
                  onClick={handleSkipIntro}
                  className="rounded-full border border-white/25 bg-[#071d36]/85 px-3.5 py-1.5 text-[12px] font-semibold text-white backdrop-blur-md hover:border-[#66d9ef] cursor-pointer"
                >
                  Skip Intro
                </button>
              </div>
            )}

            {/* Editorial Copy Overlay — compact top-aligned on mobile, left-aligned on desktop */}
            <div className="pointer-events-none relative z-20 mx-auto flex h-full max-w-[1340px] flex-col justify-between px-5 pt-3.5 pb-4 sm:px-8 sm:pt-7 lg:justify-center lg:px-10 lg:py-8">
              <div className="pointer-events-auto max-w-[540px]">
                {scrollStage === "discover" ? (
                  <div className="transition-opacity duration-500">
                    <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#66d9ef]/30 bg-[#0c2a4d]/80 px-3 py-1 text-[11px] font-medium text-[#eaf4ff] backdrop-blur-sm sm:mb-4 sm:px-3.5 sm:py-1.5 sm:text-[12px]">
                      <Star className="h-3 w-3 fill-[#66d9ef] text-[#66d9ef]" aria-hidden="true" />
                      <span>5.0 on Justdial (35 ratings)</span>
                      <span className="text-[#66d9ef]/50">·</span>
                      <span>Betiahata, Gorakhpur</span>
                    </div>

                    <h1 className="text-[clamp(1.85rem,5.2vw,4.7rem)] font-bold leading-[1.01] tracking-[-0.04em] text-white [overflow-wrap:break-word]">
                      A new way to
                      <br />
                      experience care.
                    </h1>

                    <p className="mt-2 max-w-[420px] text-[0.9rem] leading-[1.5] text-[#c5d7ec] sm:mt-4 sm:text-[1.0625rem]">
                      Your neighbourhood pharmacy, now closer than ever.
                    </p>

                    <div className="mt-3.5 flex flex-wrap items-center gap-2 sm:mt-7 sm:gap-3">
                      <MagneticWrap>
                        <a href="#availability" className="btn-primary px-4 py-2.5 text-[13px] sm:px-6 sm:py-3.5 sm:text-[15px]">
                          Check Availability
                          <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                        </a>
                      </MagneticWrap>
                      <MagneticWrap>
                        <a href="#pharmacy" className="btn-ghost-dark px-4 py-2.5 text-[13px] sm:px-6 sm:py-3.5 sm:text-[15px]">
                          Explore Pharmacy
                        </a>
                      </MagneticWrap>
                    </div>
                  </div>
                ) : (
                  <div className="transition-opacity duration-500">
                    <p className="text-[11.5px] font-semibold text-[#66d9ef] sm:text-[13px]">
                      Inside every pack
                    </p>
                    <h2 className="mt-1 text-[clamp(1.65rem,4.2vw,3.55rem)] font-bold leading-[1.04] tracking-[-0.035em] text-white">
                      Check stock before
                      <br />
                      you step out.
                    </h2>
                    <p className="mt-2 max-w-[420px] text-[0.875rem] leading-[1.5] text-[#c5d7ec] sm:mt-4 sm:text-[1.02rem]">
                      Search {hydrated ? stats.total : 36} illustrative medicines by name, salt, or form — then visit Shastri Chowk Road.
                    </p>
                    <div className="mt-3.5 flex flex-wrap gap-2 sm:mt-7 sm:gap-3">
                      <a href="#availability" className="btn-primary px-4 py-2.5 text-[13px] sm:px-6 sm:py-3.5 sm:text-[15px]">
                        Search Medicines
                        <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                      </a>
                      <a href="#pharmacy" className="btn-ghost-dark px-4 py-2.5 text-[13px] sm:px-6 sm:py-3.5 sm:text-[15px]">
                        Enter Virtual Store
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Minimal animated scroll indicator */}
              <div className="flex items-center gap-2.5 self-start text-[11.5px] font-medium text-[#8fb4da] lg:mt-10">
                <span className="relative h-6 w-[1.5px] overflow-hidden rounded-full bg-white/20" aria-hidden="true">
                  <span className="absolute inset-x-0 top-0 h-3 animate-pulse rounded-full bg-[#66d9ef]" />
                </span>
                <span>Scroll</span>
              </div>
            </div>
          </div>
        </section>

        {/* SCENE 03 — TRANSITION TO THE INTERACTIVE VIRTUAL PHARMACY */}
        <section
          id="pharmacy"
          className="scroll-mt-[76px] section-settle border-t border-[var(--line-dark)] bg-[var(--navy-deep)] py-16 text-white lg:py-22"
        >
          <div className="mx-auto max-w-[1340px] px-5 sm:px-8 lg:px-10">
            <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="text-[13px] font-semibold text-[#66d9ef]">
                  Interactive virtual pharmacy
                </p>
                <h2 className="mt-2 text-[clamp(2rem,4vw,3.1rem)] font-bold leading-[1.06] tracking-[-0.03em] text-white">
                  Your neighbourhood pharmacy. Reimagined.
                </h2>
              </div>
              <p className="max-w-[360px] text-[13px] text-[#8ea8c6]">
                Click Explore Our Pharmacy to open the entrance doors and inspect shelves, pharmacist info, licences, and counter QR.
              </p>
            </div>

            <VirtualPharmacyTour
              licence={state.licence}
              pharmacist={state.pharmacist}
              storeAddress={fullAddress}
              storePhone={state.contact.phone}
              qrUrl={state.qrBaseUrl}
              totalMedicines={hydrated ? stats.total : 36}
              inStockCount={hydrated ? stats.inStock : 27}
              onJumpToAvailability={jumpToAvailability}
            />
          </div>
        </section>

        {/* MEDICINE AVAILABILITY DIRECTORY */}
        <section
          id="availability"
          className="scroll-mt-[76px] section-settle bg-[var(--soft-white)] py-16 lg:py-22"
        >
          <div className="mx-auto max-w-[1340px] px-5 sm:px-8 lg:px-10">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <h2 className="text-[clamp(1.85rem,3.4vw,2.65rem)] font-bold tracking-[-0.03em] text-[var(--navy)]">
                  Medicine availability
                </h2>
                <p className="mt-1.5 text-[14px] text-[var(--ink-muted)]">
                  Sample demo records · Last updated{" "}
                  <span className="font-mono-tabular font-semibold text-[var(--navy)]">
                    {hydrated ? formatDisplayDate(state.lastStockUpdatedAt) : "26 Dec 2026"}
                  </span>
                </p>
              </div>
              <span className="text-[12px] font-medium text-[var(--ink-subtle)]">
                In-store dispensing only · No online ordering
              </span>
            </div>

            {/* Search & Filters */}
            <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1 lg:max-w-[500px]">
                <Search
                  className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--ink-subtle)]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search medicine, salt, form, or manufacturer..."
                  aria-label="Search medicines"
                  className="w-full rounded-full border border-[var(--line)] bg-white py-2.5 pr-4 pl-11 text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--blue)] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by category"
                  className="rounded-full border border-[var(--line)] bg-white px-4 py-2 text-[13px] font-medium text-[var(--ink)] focus:border-[var(--blue)] focus:outline-none"
                >
                  <option value="all">All categories</option>
                  {MEDICINE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                {[
                  { key: "all", label: `All (${stats.total})` },
                  { key: "in_stock", label: `In Stock (${stats.inStock})` },
                  { key: "low_stock", label: `Low (${stats.lowStock})` },
                  { key: "out_of_stock", label: `Out (${stats.outOfStock})` },
                ].map((opt) => {
                  const active = statusFilter === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setStatusFilter(opt.key as "all" | StockStatus);
                        setCurrentPage(1);
                      }}
                      className={cn(
                        "rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors cursor-pointer",
                        active
                          ? "border-[var(--navy)] bg-[var(--navy)] text-white"
                          : "border-[var(--line)] bg-white text-[var(--ink-muted)] hover:border-[var(--blue)] hover:text-[var(--blue)]"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compact Paginated Directory */}
            <div className="mt-6 overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
              {paginatedMedicines.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <p className="text-lg font-semibold text-[var(--navy)]">
                    No matching medicines found
                  </p>
                  <p className="mt-1 text-[14px] text-[var(--ink-muted)]">
                    Try another search or call {state.contact.phone} to check availability.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setStatusFilter("all");
                      setCategoryFilter("all");
                      setCurrentPage(1);
                    }}
                    className="btn-secondary mt-5 py-2.5 text-[13px]"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <>
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full border-collapse text-left text-[14px]">
                      <thead className="border-b border-[var(--line)] bg-[var(--ice-soft)] text-[12px] font-semibold text-[var(--ink-subtle)]">
                        <tr>
                          <th className="px-5 py-3.5">Medicine</th>
                          <th className="px-4 py-3.5">Generic / salt</th>
                          <th className="px-4 py-3.5">Form &amp; pack</th>
                          <th className="px-4 py-3.5">Category</th>
                          <th className="px-4 py-3.5">Status</th>
                          <th className="px-5 py-3.5">Manufacturer</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--line)]">
                        {paginatedMedicines.map((med) => (
                          <tr
                            key={med.id}
                            className="transition-colors hover:bg-[var(--ice-soft)]/70"
                          >
                            <td className="px-5 py-3.5">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-[var(--navy)]">
                                  {med.name}
                                </span>
                                {med.prescriptionRequired && (
                                  <span className="rounded bg-[var(--ice)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--blue)]">
                                    Rx
                                  </span>
                                )}
                              </div>
                              {med.strength && (
                                <span className="font-mono-tabular text-[12px] text-[var(--ink-subtle)]">
                                  {med.strength}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 text-[var(--ink-muted)]">
                              {med.genericName}
                            </td>
                            <td className="px-4 py-3.5 text-[13px] text-[var(--ink-muted)]">
                              {med.form ? `${med.form} · ` : ""}
                              {med.packSize}
                            </td>
                            <td className="px-4 py-3.5 text-[13px] text-[var(--ink-subtle)]">
                              {med.category}
                            </td>
                            <td className="px-4 py-3.5">
                              <StockStatusBadge status={med.status} />
                            </td>
                            <td className="px-5 py-3.5 text-[13px] text-[var(--ink-muted)]">
                              {med.manufacturer}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="divide-y divide-[var(--line)] md:hidden">
                    {paginatedMedicines.map((med) => (
                      <div key={med.id} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="font-semibold text-[var(--navy)]">{med.name}</p>
                              {med.prescriptionRequired && (
                                <span className="rounded bg-[var(--ice)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--blue)]">
                                  Rx
                                </span>
                              )}
                            </div>
                            <p className="text-[13px] text-[var(--ink-muted)]">
                              {med.genericName}
                              {med.strength ? ` · ${med.strength}` : ""}
                            </p>
                          </div>
                          <StockStatusBadge status={med.status} />
                        </div>
                        <p className="mt-2 text-[12px] text-[var(--ink-subtle)]">
                          {med.form ? `${med.form} · ` : ""}
                          {med.packSize} · {med.manufacturer}
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Pagination */}
            {filteredMedicines.length > PAGE_SIZE && (
              <div className="mt-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
                <p className="text-[13px] text-[var(--ink-subtle)]">
                  Showing{" "}
                  <span className="font-mono-tabular font-semibold text-[var(--navy)]">
                    {(safePage - 1) * PAGE_SIZE + 1}–
                    {Math.min(safePage * PAGE_SIZE, filteredMedicines.length)}
                  </span>{" "}
                  of{" "}
                  <span className="font-mono-tabular font-semibold text-[var(--navy)]">
                    {filteredMedicines.length}
                  </span>
                </p>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="inline-flex h-9 items-center gap-1 rounded-full border border-[var(--line)] bg-white px-3.5 text-[13px] font-medium text-[var(--navy)] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      className={cn(
                        "h-9 w-9 rounded-full text-[13px] font-semibold transition-colors cursor-pointer",
                        safePage === page
                          ? "bg-[var(--navy)] text-white"
                          : "border border-[var(--line)] bg-white text-[var(--ink-muted)] hover:border-[var(--blue)]"
                      )}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={safePage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex h-9 items-center gap-1 rounded-full border border-[var(--line)] bg-white px-3.5 text-[13px] font-medium text-[var(--navy)] disabled:opacity-40 cursor-pointer"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            <p className="mt-4 text-[12px] text-[var(--ink-subtle)]">
              Sample records shown for demonstration. Please call to confirm stock; prescription (Rx) medicines require a valid prescription.
            </p>
          </div>
        </section>

        {/* LICENCE & PHARMACIST INFORMATION */}
        <section
          id="licences"
          className="scroll-mt-[76px] section-settle border-y border-[var(--line)] bg-[var(--ice)]/55 py-16 lg:py-20"
        >
          <div className="mx-auto max-w-[1340px] px-5 sm:px-8 lg:px-10">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <h2 className="text-[clamp(1.65rem,2.8vw,2.2rem)] font-bold tracking-[-0.025em] text-[var(--navy)]">
                Licence &amp; pharmacist details
              </h2>
              <span className="text-[12px] font-medium text-[var(--stock-low)]">
                Official document details pending confirmation
              </span>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-[var(--line)] bg-white p-6">
                <div className="flex items-center gap-2.5 text-[15px] font-bold text-[var(--navy)]">
                  <FileBadge2 className="h-4.5 w-4.5 text-[var(--blue)]" aria-hidden="true" />
                  Drug Licence (Form 20 &amp; 21)
                </div>
                <dl className="mt-4 space-y-2.5 text-[13px]">
                  <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-2">
                    <dt className="text-[var(--ink-subtle)]">Form 20</dt>
                    <dd className="font-mono-tabular font-medium text-[var(--ink)]">{state.licence.form20Number}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-2">
                    <dt className="text-[var(--ink-subtle)]">Form 21</dt>
                    <dd className="font-mono-tabular font-medium text-[var(--ink)]">{state.licence.form21Number}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-2">
                    <dt className="text-[var(--ink-subtle)]">Licence holder</dt>
                    <dd className="font-medium text-[var(--ink)]">{state.licence.licenceHolderName}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[var(--ink-subtle)]">Validity</dt>
                    <dd className="font-mono-tabular font-medium text-[var(--ink)]">
                      {state.licence.validFrom} — {state.licence.validUntil}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-2xl border border-[var(--line)] bg-white p-6">
                <div className="flex items-center gap-2.5 text-[15px] font-bold text-[var(--navy)]">
                  <UserCheck className="h-4.5 w-4.5 text-[var(--blue)]" aria-hidden="true" />
                  Registered Pharmacist
                </div>
                <dl className="mt-4 space-y-2.5 text-[13px]">
                  <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-2">
                    <dt className="text-[var(--ink-subtle)]">Name</dt>
                    <dd className="font-medium text-[var(--ink)]">{state.pharmacist.name}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-2">
                    <dt className="text-[var(--ink-subtle)]">Registration no.</dt>
                    <dd className="font-mono-tabular font-medium text-[var(--ink)]">{state.pharmacist.registrationNumber}</dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-[var(--line)] pb-2">
                    <dt className="text-[var(--ink-subtle)]">Qualification</dt>
                    <dd className="font-medium text-[var(--ink)]">{state.pharmacist.qualification}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[var(--ink-subtle)]">Duty hours</dt>
                    <dd className="font-medium text-[var(--ink)]">{state.pharmacist.dutyHours}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </section>

        {/* COUNTER QR CODE EXPERIENCE */}
        <section
          id="qr"
          className="scroll-mt-[76px] section-settle bg-[var(--navy)] py-16 text-white lg:py-24"
        >
          <div className="mx-auto grid max-w-[1340px] grid-cols-[minmax(0,1fr)] items-center gap-12 px-5 sm:px-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:px-10">
            <div className="min-w-0">
              <h2 className="text-[clamp(2rem,3.6vw,2.9rem)] font-bold leading-[1.08] tracking-[-0.03em] text-white">
                Scan at the counter.
                <br />
                Save for next time.
              </h2>
              <p className="mt-4 max-w-[460px] text-[1rem] leading-[1.6] text-[#a6bdd6]">
                Display the printable A5 acrylic standee at the billing counter so customers can check stock on their own phone without an app.
              </p>
              <div className="mt-6">
                <QrScanScene />
              </div>
            </div>

            <div className="min-w-0">
              <QrStandeeCard
                storeName={state.licence.storeName}
                address={fullAddress}
                phone={state.contact.phone}
                qrUrl={state.qrBaseUrl}
                isUnconfirmed={state.contact.isUnconfirmed}
              />
            </div>
          </div>
        </section>

        {/* CONTACT & LOCATION */}
        <section id="contact" className="scroll-mt-[76px] section-settle bg-white py-16 lg:py-22">
          <div className="mx-auto grid max-w-[1340px] grid-cols-[minmax(0,1fr)] gap-10 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:px-10">
            <div className="min-w-0">
              <h2 className="text-[clamp(1.9rem,3.4vw,2.65rem)] font-bold tracking-[-0.03em] text-[var(--navy)]">
                Visit Akash Medicals
              </h2>
              <p className="mt-3 max-w-[440px] text-[1rem] leading-[1.6] text-[var(--ink-muted)]">
                {state.contact.addressLine1}, {state.contact.addressLine2}.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <MagneticWrap>
                  <a href={telHref} className="btn-primary">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    Call {state.contact.phone}
                  </a>
                </MagneticWrap>
                <a
                  href={state.contact.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary"
                >
                  <MapPin className="h-4 w-4 text-[var(--blue)]" aria-hidden="true" />
                  Directions
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                {hasWhatsApp && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                  >
                    <MessageCircle className="h-4 w-4 text-[var(--blue)]" aria-hidden="true" />
                    WhatsApp
                  </a>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--soft-white)] p-5">
                <MapPin className="h-5 w-5 text-[var(--blue)]" aria-hidden="true" />
                <p className="mt-3 text-[14px] font-bold text-[var(--navy)]">Address</p>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--ink-muted)]">
                  {state.contact.addressLine1}
                  <br />
                  {state.contact.addressLine2}
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--line)] bg-[var(--soft-white)] p-5">
                <Clock className="h-5 w-5 text-[var(--blue)]" aria-hidden="true" />
                <p className="mt-3 text-[14px] font-bold text-[var(--navy)]">Hours &amp; WhatsApp</p>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--ink-muted)]">
                  Hours: {state.contact.openingHoursWeekdays}
                  <br />
                  WhatsApp: {hasWhatsApp ? state.contact.whatsapp : "Pending confirmation"}
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* MINIMAL PREMIUM FOOTER */}
      <footer className="no-print border-t border-[var(--line-dark)] bg-[var(--navy-deep)] text-[#a6bdd6]">
        <div className="mx-auto flex max-w-[1340px] flex-col gap-6 px-5 py-12 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-10">
          <div>
            <BrandMark light />
            <p className="mt-2.5 text-[13px] text-[#7ea0c4]">
              {state.contact.addressLine1}, {state.contact.cityStatePin} · {state.contact.phone}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px]">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className="hover:text-white">
                {link.label}
              </a>
            ))}
            <Link href="/admin" className="font-semibold text-[#66d9ef] hover:text-white">
              Staff Login
            </Link>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-[1340px] flex-col justify-between gap-2 px-5 py-4 text-[12px] text-[#7290b2] sm:flex-row sm:px-8 lg:px-10">
            <span>© 2026 Akash Medicals, Gorakhpur</span>
            <span>Demo data only · Availability &amp; Rx verified in store · Solvrex Demo</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
