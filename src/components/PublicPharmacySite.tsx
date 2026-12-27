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
import { HeroPharmacyFallback } from "./three/HeroPharmacyScene";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const HeroPharmacyScene = dynamic(() => import("./three/HeroPharmacyScene"), {
  ssr: false,
  loading: () => <HeroPharmacyFallback />,
});

const QrScanScene = dynamic(() => import("./three/QrScanScene"), {
  ssr: false,
  loading: () => <div className="h-[300px] w-full sm:h-[340px]" />,
});

const NAV_LINKS = [
  { id: "availability", href: "#availability", label: "Availability" },
  { id: "about", href: "#about", label: "About" },
  { id: "licences", href: "#licences", label: "Licences" },
  { id: "qr", href: "#qr", label: "QR Code" },
  { id: "contact", href: "#contact", label: "Contact" },
];

const PAGE_SIZE = 8;

export default function PublicPharmacySite() {
  const { state, hydrated } = usePharmacyStore();
  const rootRef = useRef<HTMLDivElement>(null);
  const heroSectionRef = useRef<HTMLElement>(null);
  const scrollProgressRef = useRef<number>(0);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pageScrollPct, setPageScrollPct] = useState(0);
  const [activeNav, setActiveNav] = useState<string>("availability");

  // Search, filter & pagination state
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

  // Smooth scroll progress bar & active nav tracking
  useEffect(() => {
    const onScroll = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, (window.scrollY / docHeight) * 100) : 0;
      setPageScrollPct(pct);

      const probeY = window.scrollY + 180;
      let current = "availability";
      for (const link of NAV_LINKS) {
        const el = document.getElementById(link.id);
        if (el && el.offsetTop <= probeY) {
          current = link.id;
        }
      }
      setActiveNav(current);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // GSAP cinematic entrance + scroll-driven 3D progression
  useGSAP(
    () => {
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      // ScrollTrigger syncs 3D hero bottle rotation & drift with native scrolling
      if (heroSectionRef.current) {
        ScrollTrigger.create({
          trigger: heroSectionRef.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
          onUpdate: (self) => {
            scrollProgressRef.current = self.progress;
          },
        });
      }

      if (reduced) return;

      gsap.from(".hero-enter", {
        y: 22,
        duration: 0.78,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform",
      });

      gsap.utils.toArray<HTMLElement>(".section-settle").forEach((el) => {
        gsap.from(el, {
          y: 20,
          duration: 0.65,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: el,
            start: "top 90%",
            once: true,
          },
        });
      });
    },
    { scope: rootRef }
  );

  const telHref = `tel:${sanitizePhoneForTel(state.contact.phone)}`;
  const hasWhatsApp = Boolean(state.contact.whatsapp && state.contact.whatsapp.trim());
  const waHref = hasWhatsApp
    ? `https://wa.me/${sanitizePhoneForWhatsApp(state.contact.whatsapp)}?text=${encodeURIComponent(
        "Hello Akash Medicals, I would like to check medicine availability."
      )}`
    : "";

  const fullAddress = `${state.contact.addressLine1}, ${state.contact.cityStatePin}`;

  return (
    <div ref={rootRef} className="min-h-screen bg-[var(--ivory)] text-[var(--ink)]">
      {/* Scroll progress indicator */}
      <div
        className="no-print fixed top-0 left-0 z-50 h-[2px] bg-[var(--emerald)] transition-[width] duration-75"
        style={{ width: `${pageScrollPct}%` }}
        aria-hidden="true"
      />

      {/* Minimal sticky navbar */}
      <header className="no-print sticky top-0 z-40 border-b border-[var(--line)]/80 bg-[var(--ivory)]/88 backdrop-blur-lg">
        <div className="mx-auto flex h-[68px] max-w-[1320px] items-center justify-between px-5 sm:px-8 lg:px-10">
          <Link href="/" className="shrink-0" aria-label="Akash Medicals Home">
            <BrandMark />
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
                    active
                      ? "text-[var(--forest)]"
                      : "text-[var(--ink-subtle)] hover:text-[var(--forest)]"
                  )}
                >
                  {link.label}
                  {active && (
                    <span className="absolute right-3.5 bottom-1 left-3.5 h-[1.5px] rounded-full bg-[var(--emerald)]" />
                  )}
                </a>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 sm:flex">
            <a
              href={telHref}
              className="hidden items-center gap-1.5 text-[13px] font-semibold text-[var(--forest)] transition-colors hover:text-[var(--emerald)] md:inline-flex"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-mono-tabular">{state.contact.phone}</span>
            </a>
            <Link
              href="/admin"
              className="rounded-full border border-[var(--line-strong)] bg-white px-4 py-2 text-[13px] font-semibold text-[var(--forest)] transition-colors hover:border-[var(--forest)] hover:bg-[var(--forest)] hover:text-white"
            >
              Staff Login
            </Link>
          </div>

          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--line)] bg-white text-[var(--forest)] sm:hidden"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[var(--line)] bg-white px-5 py-4 sm:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-[15px] font-medium text-[var(--ink)] hover:bg-[var(--mint-soft)]"
                >
                  {link.label}
                </a>
              ))}
              <div className="mt-3 flex gap-2.5 border-t border-[var(--line)] pt-3">
                <a href={telHref} className="btn-secondary flex-1 py-2.5 text-[13px]">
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
        {/* 1. IMMERSIVE SEAMLESS FULL-WIDTH HERO */}
        <section
          ref={heroSectionRef}
          className="relative overflow-x-clip bg-[radial-gradient(ellipse_at_72%_44%,rgba(205,238,225,0.52)_0%,rgba(248,249,244,0)_58%)]"
        >
          <div className="mx-auto grid min-h-[calc(100svh-68px)] max-w-[1320px] grid-cols-[minmax(0,1fr)] items-center gap-6 px-5 pt-10 pb-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-4 lg:px-10 lg:py-8">
            <div className="min-w-0 z-10">
              <div className="hero-enter mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-white/80 px-3.5 py-1.5 text-[12px] font-medium text-[var(--ink-muted)] backdrop-blur-sm">
                <Star className="h-3.5 w-3.5 fill-[#087f5b] text-[#087f5b]" aria-hidden="true" />
                <span>5.0 on Justdial (35 ratings)</span>
                <span className="text-[var(--line-strong)]">·</span>
                <span>Gorakhpur</span>
              </div>

              <h1 className="hero-enter text-[clamp(2.9rem,6.4vw,5.4rem)] font-bold leading-[0.98] tracking-[-0.04em] text-[var(--forest)] [overflow-wrap:break-word]">
                Care, closer
                <br />
                to home.
              </h1>

              <p className="hero-enter mt-6 max-w-[440px] text-[1.125rem] leading-[1.58] text-[var(--ink-muted)]">
                Check medicine availability before you visit Akash Medicals.
              </p>

              <div className="hero-enter mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <MagneticWrap className="w-full sm:w-auto">
                  <a href="#availability" className="btn-primary w-full sm:w-auto">
                    Check Availability
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </MagneticWrap>
                <MagneticWrap className="w-full sm:w-auto">
                  <a href="#contact" className="btn-secondary w-full sm:w-auto">
                    Visit Our Store
                  </a>
                </MagneticWrap>
              </div>

              <div className="hero-enter mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--line)] pt-5 text-[13px] text-[var(--ink-subtle)]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[var(--emerald)]" aria-hidden="true" />
                  {state.contact.addressLine1}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="font-mono-tabular font-semibold text-[var(--forest)]">
                    {hydrated ? stats.total : 36}
                  </span>
                  illustrative medicines listed
                </span>
              </div>
            </div>

            {/* Seamless floating 3D scene — ZERO rectangular frame, ZERO badge */}
            <div className="hero-enter min-w-0 h-[360px] w-full sm:h-[460px] lg:h-[600px]">
              <HeroPharmacyScene scrollProgressRef={scrollProgressRef} />
            </div>
          </div>
        </section>

        {/* 2. MEDICINE AVAILABILITY SEARCH (primary customer utility right below hero) */}
        <section id="availability" className="section-settle border-t border-[var(--line)] bg-white py-18 lg:py-22">
          <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <h2 className="text-[clamp(1.85rem,3.4vw,2.65rem)] font-bold tracking-[-0.03em] text-[var(--forest)]">
                  Medicine availability
                </h2>
                <p className="mt-2 text-[15px] text-[var(--ink-muted)]">
                  Illustrative demo inventory · Updated{" "}
                  <span className="font-mono-tabular font-medium text-[var(--forest)]">
                    {hydrated ? formatDisplayDate(state.lastStockUpdatedAt) : "26 Dec 2026"}
                  </span>
                </p>
              </div>
              <div className="inline-flex items-center gap-3 text-[13px] text-[var(--ink-subtle)]">
                <span>Demo data only</span>
                <span>·</span>
                <span>In-store dispensing only</span>
              </div>
            </div>

            {/* Search & Filters */}
            <div className="mt-8 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1 lg:max-w-[520px]">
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
                  className="w-full rounded-full border border-[var(--line)] bg-[var(--ivory)] py-2.5 pr-4 pl-11 text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--emerald)] focus:outline-none"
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
                  className="rounded-full border border-[var(--line)] bg-[var(--ivory)] px-4 py-2 text-[13px] font-medium text-[var(--ink)] focus:border-[var(--emerald)] focus:outline-none"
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
                          ? "border-[var(--forest)] bg-[var(--forest)] text-white"
                          : "border-[var(--line)] bg-white text-[var(--ink-muted)] hover:border-[var(--forest)] hover:text-[var(--forest)]"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compact Paginated Table */}
            <div className="mt-6 overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
              {paginatedMedicines.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <p className="text-lg font-semibold text-[var(--forest)]">
                    No matching medicines found
                  </p>
                  <p className="mt-1 text-[14px] text-[var(--ink-muted)]">
                    Try another keyword or call {state.contact.phone} to check availability.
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
                      <thead className="border-b border-[var(--line)] bg-[var(--ivory)] text-[12px] font-semibold text-[var(--ink-subtle)]">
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
                            className="transition-colors hover:bg-[var(--ivory)]/75"
                          >
                            <td className="px-5 py-3.5">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-[var(--forest)]">
                                  {med.name}
                                </span>
                                {med.prescriptionRequired && (
                                  <span className="rounded bg-[var(--mint-soft)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--emerald)]">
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

                  {/* Mobile Compact Cards */}
                  <div className="divide-y divide-[var(--line)] md:hidden">
                    {paginatedMedicines.map((med) => (
                      <div key={med.id} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <p className="font-semibold text-[var(--forest)]">{med.name}</p>
                              {med.prescriptionRequired && (
                                <span className="rounded bg-[var(--mint-soft)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--emerald)]">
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

            {/* Pagination Controls */}
            {filteredMedicines.length > PAGE_SIZE && (
              <div className="mt-5 flex flex-col items-center justify-between gap-3 sm:flex-row">
                <p className="text-[13px] text-[var(--ink-subtle)]">
                  Showing{" "}
                  <span className="font-mono-tabular font-semibold text-[var(--forest)]">
                    {(safePage - 1) * PAGE_SIZE + 1}–
                    {Math.min(safePage * PAGE_SIZE, filteredMedicines.length)}
                  </span>{" "}
                  of{" "}
                  <span className="font-mono-tabular font-semibold text-[var(--forest)]">
                    {filteredMedicines.length}
                  </span>
                </p>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="inline-flex h-9 items-center gap-1 rounded-full border border-[var(--line)] bg-white px-3.5 text-[13px] font-medium text-[var(--forest)] disabled:opacity-40 cursor-pointer"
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
                          ? "bg-[var(--forest)] text-white"
                          : "border border-[var(--line)] bg-white text-[var(--ink-muted)] hover:border-[var(--forest)]"
                      )}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={safePage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex h-9 items-center gap-1 rounded-full border border-[var(--line)] bg-white px-3.5 text-[13px] font-medium text-[var(--forest)] disabled:opacity-40 cursor-pointer"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            <p className="mt-4 text-[12px] text-[var(--ink-subtle)]">
              Sample listings are for demonstration only. Prescription (Rx) medicines require a valid prescription at the counter.
            </p>
          </div>
        </section>

        {/* 3. ABOUT AKASH MEDICALS */}
        <section id="about" className="section-settle py-18 lg:py-24">
          <div className="mx-auto grid max-w-[1320px] grid-cols-[minmax(0,1fr)] items-center gap-10 px-5 sm:px-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14 lg:px-10">
            <div className="min-w-0">
              <h2 className="text-[clamp(2rem,3.8vw,3rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[var(--forest)]">
                Your local pharmacy.
                <br />
                Now online.
              </h2>
              <p className="mt-5 max-w-[460px] text-[1.0625rem] leading-[1.68] text-[var(--ink-muted)]">
                Akash Medicals on Betiahata, Shastri Chowk Road helps Gorakhpur families confirm medicine stock before stepping out. No app downloads, no online checkout — simply check availability and visit the counter.
              </p>
            </div>

            <div className="min-w-0">
              <figure className="overflow-hidden rounded-[28px] bg-[#f8f9f4]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/pharmacy-concept.jpg"
                  alt="Illustrative architectural concept of a modern Akash Medicals pharmacy storefront"
                  className="h-auto w-full object-contain transition-transform duration-500 ease-out hover:scale-[1.015] mix-blend-multiply"
                />
                <figcaption className="mt-2 text-center text-[12px] text-[var(--ink-subtle)]">
                  Illustrative concept — not a photograph of the actual store.
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* 4. COMPACT LICENCE & PHARMACIST LEDGER */}
        <section id="licences" className="section-settle border-y border-[var(--line)] bg-white py-16 lg:py-20">
          <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <h2 className="text-[clamp(1.65rem,2.8vw,2.2rem)] font-bold tracking-[-0.025em] text-[var(--forest)]">
                Licence &amp; pharmacist details
              </h2>
              <span className="text-[12px] font-medium text-[var(--stock-low)]">
                Official document details pending confirmation
              </span>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--ivory)] p-6">
                <div className="flex items-center gap-2.5 text-[15px] font-bold text-[var(--forest)]">
                  <FileBadge2 className="h-4.5 w-4.5 text-[var(--emerald)]" aria-hidden="true" />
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

              <div className="rounded-2xl border border-[var(--line)] bg-[var(--ivory)] p-6">
                <div className="flex items-center gap-2.5 text-[15px] font-bold text-[var(--forest)]">
                  <UserCheck className="h-4.5 w-4.5 text-[var(--emerald)]" aria-hidden="true" />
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

        {/* 5. QR CODE EXPERIENCE */}
        <section id="qr" className="section-settle bg-[var(--forest)] py-18 text-white lg:py-24">
          <div className="mx-auto grid max-w-[1320px] grid-cols-[minmax(0,1fr)] items-center gap-12 px-5 sm:px-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:px-10">
            <div className="min-w-0">
              <h2 className="text-[clamp(2rem,3.6vw,2.9rem)] font-bold leading-[1.08] tracking-[-0.03em] text-white">
                Scan at the counter.
                <br />
                Save for next time.
              </h2>
              <p className="mt-4 max-w-[460px] text-[1rem] leading-[1.6] text-[#b0cdc2]">
                Print the A5 acrylic standee for the counter so customers can check stock on their own phone in seconds.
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

        {/* 6. CONTACT & LOCATION */}
        <section id="contact" className="section-settle py-18 lg:py-22">
          <div className="mx-auto grid max-w-[1320px] grid-cols-[minmax(0,1fr)] gap-10 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:px-10">
            <div className="min-w-0">
              <h2 className="text-[clamp(1.9rem,3.4vw,2.65rem)] font-bold tracking-[-0.03em] text-[var(--forest)]">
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
                  <MapPin className="h-4 w-4 text-[var(--emerald)]" aria-hidden="true" />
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
                    <MessageCircle className="h-4 w-4 text-[var(--emerald)]" aria-hidden="true" />
                    WhatsApp
                  </a>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[var(--line)] bg-white p-5">
                <MapPin className="h-5 w-5 text-[var(--emerald)]" aria-hidden="true" />
                <p className="mt-3 text-[14px] font-bold text-[var(--forest)]">Address</p>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--ink-muted)]">
                  {state.contact.addressLine1}
                  <br />
                  {state.contact.addressLine2}
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--line)] bg-white p-5">
                <Clock className="h-5 w-5 text-[var(--emerald)]" aria-hidden="true" />
                <p className="mt-3 text-[14px] font-bold text-[var(--forest)]">Hours &amp; WhatsApp</p>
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

      {/* 7. MINIMAL PREMIUM FOOTER */}
      <footer className="no-print border-t border-[var(--line-dark)] bg-[var(--forest-deep)] text-[#b0cdc2]">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-5 py-12 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-10">
          <div>
            <BrandMark light />
            <p className="mt-2.5 text-[13px] text-[#8baea1]">
              {state.contact.addressLine1}, {state.contact.cityStatePin} · {state.contact.phone}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px]">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className="hover:text-white">
                {link.label}
              </a>
            ))}
            <Link href="/admin" className="font-semibold text-[#cdeee1] hover:text-white">
              Staff Login
            </Link>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-[1320px] flex-col justify-between gap-2 px-5 py-4 text-[12px] text-[#7ea194] sm:flex-row sm:px-8 lg:px-10">
            <span>© 2026 Akash Medicals, Gorakhpur</span>
            <span>Demo data only · Availability &amp; Rx verified in store · Solvrex Demo</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
