"use client";

import React, { useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Download,
  ExternalLink,
  FileBadge2,
  FileSpreadsheet,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Pencil,
  Pill,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { usePharmacyStore } from "@/lib/store";
import {
  MEDICINE_CATEGORIES,
  STOCK_STATUS_LABELS,
  type MedicineRecord,
  type StockStatus,
} from "@/lib/types";
import {
  downloadSampleStockTemplate,
  parseStockFile,
  type ParsedMedicineRow,
} from "@/lib/excel";
import {
  cn,
  daysSince,
  formatDisplayDate,
  formatDisplayDateTime,
  isStockStale,
} from "@/lib/utils";
import { BrandMark, StockStatusBadge } from "./BrandUI";
import { QrStandeeCard } from "./QrStandeeCard";

const DEMO_EMAIL = "admin@akashmedicals.demo";
const DEMO_PASS = "akash2026";
const SESSION_KEY = "akash_medicals_demo_admin_authed";

type AdminTab = "overview" | "medicines" | "upload" | "credentials" | "qr";

interface MedicineFormState {
  name: string;
  genericName: string;
  strength: string;
  category: string;
  manufacturer: string;
  packSize: string;
  status: StockStatus;
  quantityNote: string;
  prescriptionRequired: boolean;
}

const EMPTY_FORM: MedicineFormState = {
  name: "",
  genericName: "",
  strength: "",
  category: MEDICINE_CATEGORIES[0],
  manufacturer: "",
  packSize: "Strip of 10 tablets",
  status: "in_stock",
  quantityNote: "",
  prescriptionRequired: false,
};

export default function AdminDashboard() {
  const {
    state,
    hydrated,
    addMedicine,
    updateMedicine,
    deleteMedicine,
    importMedicines,
    updateLicence,
    updatePharmacist,
    updateContact,
    updateQrBaseUrl,
    markStockVerifiedNow,
    resetDemoData,
  } = usePharmacyStore();

  // Auth state (clearly demo-only!)
  const sessionAuthed = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return window.sessionStorage.getItem(SESSION_KEY) === "true";
      } catch {
        return false;
      }
    },
    () => false
  );
  const [authedOverride, setAuthedOverride] = useState<boolean | null>(null);
  const authed = authedOverride ?? sessionAuthed;
  const setAuthed = setAuthedOverride;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  // Medicine tab state
  const [medSearch, setMedSearch] = useState("");
  const [medStatusFilter, setMedStatusFilter] = useState<"all" | StockStatus>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<MedicineRecord | null>(null);
  const [formState, setFormState] = useState<MedicineFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState("");

  // Upload tab state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadFileName, setUploadFileName] = useState("");
  const [parsedRows, setParsedRows] = useState<ParsedMedicineRow[]>([]);
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");
  const [uploadError, setUploadError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  // Credentials form state (initialized from store & updated on tab click)
  const [licenceDraft, setLicenceDraft] = useState(state.licence);
  const [pharmacistDraft, setPharmacistDraft] = useState(state.pharmacist);
  const [contactDraft, setContactDraft] = useState(state.contact);

  const openCredentialsTab = () => {
    setLicenceDraft(state.licence);
    setPharmacistDraft(state.pharmacist);
    setContactDraft(state.contact);
    setActiveTab("credentials");
  };

  const stats = useMemo(() => {
    const total = state.medicines.length;
    const inStock = state.medicines.filter((m) => m.status === "in_stock").length;
    const lowStock = state.medicines.filter((m) => m.status === "low_stock").length;
    const outOfStock = state.medicines.filter((m) => m.status === "out_of_stock").length;
    return { total, inStock, lowStock, outOfStock };
  }, [state.medicines]);

  const filteredMeds = useMemo(() => {
    const q = medSearch.trim().toLowerCase();
    return state.medicines.filter((m) => {
      if (medStatusFilter !== "all" && m.status !== medStatusFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.genericName.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.manufacturer.toLowerCase().includes(q)
      );
    });
  }, [state.medicines, medSearch, medStatusFilter]);

  const validUploadRows = parsedRows.filter((r) => r.valid && r.data);
  const invalidUploadRows = parsedRows.filter((r) => !r.valid);

  const stockDaysOld = hydrated ? daysSince(state.lastStockUpdatedAt) : 0;
  const stale = hydrated ? isStockStale(state.lastStockUpdatedAt, 7) : false;

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim().toLowerCase() === DEMO_EMAIL && password === DEMO_PASS) {
      setAuthed(true);
      setAuthError("");
      try {
        window.sessionStorage.setItem(SESSION_KEY, "true");
      } catch {
        // Ignore
      }
    } else {
      setAuthError(`Use demo credentials: ${DEMO_EMAIL} / ${DEMO_PASS}`);
    }
  };

  const handleLogout = () => {
    setAuthed(false);
    setEmail("");
    setPassword("");
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore
    }
  };

  const openAddModal = () => {
    setEditingMed(null);
    setFormState(EMPTY_FORM);
    setFormError("");
    setModalOpen(true);
  };

  const openEditModal = (med: MedicineRecord) => {
    setEditingMed(med);
    setFormState({
      name: med.name,
      genericName: med.genericName,
      strength: med.strength ?? "",
      category: med.category,
      manufacturer: med.manufacturer,
      packSize: med.packSize,
      status: med.status,
      quantityNote: med.quantityNote ?? "",
      prescriptionRequired: med.prescriptionRequired,
    });
    setFormError("");
    setModalOpen(true);
  };

  const handleSaveMedicine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim() || !formState.genericName.trim()) {
      setFormError("Medicine name and generic/salt name are required.");
      return;
    }

    const payload = {
      name: formState.name.trim(),
      genericName: formState.genericName.trim(),
      strength: formState.strength.trim() || undefined,
      category: formState.category.trim() || "General",
      manufacturer: formState.manufacturer.trim() || "Unspecified",
      packSize: formState.packSize.trim() || "Standard pack",
      status: formState.status,
      quantityNote: formState.quantityNote.trim() || undefined,
      prescriptionRequired: formState.prescriptionRequired,
      isSample: false,
    };

    if (editingMed) {
      updateMedicine(editingMed.id, payload);
      notify(`Updated "${payload.name}"`);
    } else {
      addMedicine(payload);
      notify(`Added "${payload.name}" to public stock list`);
    }
    setModalOpen(false);
  };

  const handleFileSelected = async (file: File) => {
    setUploadError("");
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!ext || !["xlsx", "xls", "csv"].includes(ext)) {
      setUploadError("Please upload a .xlsx, .xls, or .csv file.");
      return;
    }
    try {
      const rows = await parseStockFile(file);
      if (rows.length === 0) {
        setUploadError("The selected file appears to be empty.");
        return;
      }
      setUploadFileName(file.name);
      setParsedRows(rows);
    } catch {
      setUploadError("Could not read spreadsheet. Please check the file format.");
    }
  };

  const handleCommitImport = () => {
    const validData = validUploadRows.map((r) => r.data!);
    if (validData.length === 0) return;

    importMedicines(validData, importMode, {
      fileName: uploadFileName || "stock-upload.xlsx",
      totalRows: parsedRows.length,
      validRows: validUploadRows.length,
      invalidRows: invalidUploadRows.length,
      mode: importMode,
      summary: `Imported ${validData.length} valid row(s) (${invalidUploadRows.length} skipped invalid).`,
    });

    notify(`Imported ${validData.length} medicines (${importMode} mode)`);
    setParsedRows([]);
    setUploadFileName("");
    setActiveTab("overview");
  };

  const handleSaveCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    updateLicence(licenceDraft);
    updatePharmacist(pharmacistDraft);
    updateContact(contactDraft);
    notify("Licence, pharmacist & contact details saved to LocalStorage");
  };

  const handleResetDemo = () => {
    if (window.confirm("Reset all medicines, licences, and upload history back to default sample data?")) {
      resetDemoData();
      notify("Demo data reset to initial sample state");
    }
  };

  // DEMO LOGIN GATE
  if (!authed) {
    return (
      <div className="flex min-h-screen flex-col bg-[var(--ivory)]">
        <header className="border-b border-[var(--line)] bg-[var(--ivory)] px-5 py-4 sm:px-8">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between">
            <Link href="/" aria-label="Back to Akash Medicals public website">
              <BrandMark />
            </Link>
            <Link href="/" className="btn-secondary px-4 py-2 text-[13px]">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to site
            </Link>
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-5 py-12">
          <div className="w-full max-w-[440px] rounded-[24px] border border-[var(--line)] bg-white p-7 shadow-[0_24px_60px_-32px_rgba(3,44,36,0.18)] sm:p-9">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--stock-low-border)] bg-[var(--stock-low-bg)] px-3 py-1 text-[12px] font-semibold text-[var(--stock-low)]">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              Demo-only login (not production security)
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-[var(--forest)]">
              Staff Login
            </h1>
            <p className="mt-2 text-[14px] leading-relaxed text-[var(--ink-muted)]">
              Manage sample stock, upload Excel/CSV sheets, update licence details, and print the counter QR standee. Changes save in LocalStorage immediately.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-email" className="block text-[13px] font-semibold text-[var(--ink)]">
                  Demo email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={DEMO_EMAIL}
                  className="mt-1.5 w-full rounded-xl border border-[var(--line)] bg-[var(--bg-paper)] px-3.5 py-2.5 text-[14px] text-[var(--ink)] focus:border-[var(--emerald)] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-[13px] font-semibold text-[var(--ink)]">
                  Demo password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter demo password"
                  className="mt-1.5 w-full rounded-xl border border-[var(--line)] bg-[var(--bg-paper)] px-3.5 py-2.5 text-[14px] text-[var(--ink)] focus:border-[var(--emerald)] focus:outline-none"
                />
              </div>

              {authError && (
                <p className="rounded-xl border border-[var(--stock-out-border)] bg-[var(--stock-out-bg)] px-3.5 py-2 text-[13px] text-[var(--stock-out)]">
                  {authError}
                </p>
              )}

              <button type="submit" className="btn-primary w-full py-3">
                <Lock className="h-4 w-4" aria-hidden="true" />
                Enter admin dashboard
              </button>
            </form>

            <div className="mt-6 rounded-2xl border border-[var(--line)] bg-[var(--bg-tint)] p-4 text-[13px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[var(--ink)]">Presentation credentials</span>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(DEMO_EMAIL);
                    setPassword(DEMO_PASS);
                    setAuthError("");
                  }}
                  className="text-[12px] font-semibold text-[var(--emerald)] underline underline-offset-2 cursor-pointer"
                >
                  Auto-fill
                </button>
              </div>
              <p className="mt-1.5 font-mono-tabular text-[12px] text-[var(--ink-muted)]">
                Email: {DEMO_EMAIL}
                <br />
                Password: {DEMO_PASS}
              </p>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const TABS: { key: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    { key: "medicines", label: "Medicines", icon: Pill },
    { key: "upload", label: "CSV / Excel Upload", icon: FileSpreadsheet },
    { key: "credentials", label: "Licences & Contact", icon: FileBadge2 },
    { key: "qr", label: "QR Standee", icon: QrCode },
  ];

  return (
    <div className="min-h-screen bg-[var(--ivory)] text-[var(--ink)] lg:flex">
      {/* Desktop Deep-Forest Sidebar */}
      <aside className="no-print hidden w-[256px] shrink-0 flex-col bg-[var(--forest)] px-5 py-6 text-white lg:sticky lg:top-0 lg:flex lg:h-screen">
        <Link href="/" className="px-2">
          <BrandMark light />
        </Link>

        <p className="mt-6 px-3 text-[11px] font-medium text-[#7ea194]">
          Staff Workspace (Demo)
        </p>

        <nav className="mt-2 flex flex-1 flex-col gap-1" aria-label="Admin sidebar">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() =>
                  tab.key === "credentials"
                    ? openCredentialsTab()
                    : setActiveTab(tab.key)
                }
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[13.5px] font-semibold transition-colors cursor-pointer",
                  active
                    ? "bg-[#087f5b] text-white"
                    : "text-[#b0cdc2] hover:bg-white/8 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-white/10 pt-4">
          <Link
            href="/"
            target="_blank"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-[13px] font-semibold text-[#cdeee1] hover:bg-white/10"
          >
            View public site
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-[13px] font-medium text-[#9ec0b3] hover:bg-white/8 hover:text-white cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile/Tablet Header + Tabs */}
        <header className="no-print sticky top-0 z-30 border-b border-[var(--line)] bg-white/95 backdrop-blur-md lg:hidden">
          <div className="flex h-[62px] items-center justify-between gap-3 px-4">
            <Link href="/" className="shrink-0">
              <BrandMark />
            </Link>
            <div className="flex items-center gap-2">
              <Link href="/" target="_blank" className="btn-secondary px-3 py-1.5 text-[12px]">
                Site
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="btn-secondary px-3 py-1.5 text-[12px]"
              >
                Sign out
              </button>
            </div>
          </div>
          <div className="flex gap-1 overflow-x-auto border-t border-[var(--line)] bg-[var(--ivory)] px-4 py-2">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() =>
                    tab.key === "credentials"
                      ? openCredentialsTab()
                      : setActiveTab(tab.key)
                  }
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer",
                    active
                      ? "bg-[var(--forest)] text-white"
                      : "text-[var(--ink-muted)] hover:bg-[var(--mint-soft)]"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* Demo Mode Slim Notice */}
        <div className="no-print border-b border-[var(--line)] bg-white px-5 py-2.5 text-[12px] text-[var(--ink-subtle)] sm:px-8">
          <strong className="text-[var(--forest)]">Demo mode</strong> — LocalStorage state syncs directly to the public website. Not production security.
        </div>

      {/* Toast Notification */}
      {toast && (
        <div className="no-print fixed right-5 bottom-5 z-50 flex items-center gap-2 rounded-xl border border-[var(--stock-in-border)] bg-[var(--forest)] px-4 py-3 text-[13px] font-medium text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-[#12b886]" aria-hidden="true" />
          {toast}
        </div>
      )}

      <main className="mx-auto w-full max-w-[1180px] px-5 py-7 sm:px-8">
        {/* 7-Day Stock Update Reminder Banner */}
        <div
          className={cn(
            "no-print mb-7 flex flex-col justify-between gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center",
            stale
              ? "border-[var(--stock-low-border)] bg-[var(--stock-low-bg)] text-[var(--stock-low)]"
              : "border-[var(--stock-in-border)] bg-[var(--stock-in-bg)] text-[var(--emerald)]"
          )}
        >
          <div className="flex items-start gap-3">
            <CalendarClock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-[14px] font-semibold">
                {stale
                  ? "7-day stock update reminder: Refresh recommended"
                  : "7-day stock freshness check: Up to date"}
              </p>
              <p className="text-[13px] opacity-90">
                Last stock update was {formatDisplayDateTime(state.lastStockUpdatedAt)} ({stockDaysOld} day(s) ago). Weekly updates help avoid wasted customer visits.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                markStockVerifiedNow();
                notify("Stock timestamp updated to now");
              }}
              className="rounded-full border border-current/25 bg-white/80 px-3.5 py-2 text-[12px] font-semibold hover:bg-white cursor-pointer"
            >
              Mark verified today
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("upload")}
              className="rounded-full bg-[var(--emerald)] px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-[var(--emerald-hover)] cursor-pointer"
            >
              Upload new sheet
            </button>
          </div>
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div className="no-print space-y-8">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[var(--line)] bg-white p-5">
                <p className="text-[13px] font-medium text-[var(--ink-subtle)]">Total medicines</p>
                <p className="mt-2 font-mono-tabular text-3xl font-semibold text-[var(--ink)]">{stats.total}</p>
                <p className="mt-1 text-[12px] text-[var(--ink-muted)]">Visible on public directory</p>
              </div>
              <div className="rounded-2xl border border-[var(--stock-in-border)] bg-[var(--stock-in-bg)]/55 p-5">
                <p className="text-[13px] font-medium text-[var(--stock-in)]">In Stock</p>
                <p className="mt-2 font-mono-tabular text-3xl font-semibold text-[var(--stock-in)]">{stats.inStock}</p>
                <p className="mt-1 text-[12px] text-[var(--ink-muted)]">Ready at counter</p>
              </div>
              <div className="rounded-2xl border border-[var(--stock-low-border)] bg-[var(--stock-low-bg)]/60 p-5">
                <p className="text-[13px] font-medium text-[var(--stock-low)]">Low Stock</p>
                <p className="mt-2 font-mono-tabular text-3xl font-semibold text-[var(--stock-low)]">{stats.lowStock}</p>
                <p className="mt-1 text-[12px] text-[var(--ink-muted)]">Restock advised soon</p>
              </div>
              <div className="rounded-2xl border border-[var(--stock-out-border)] bg-[var(--stock-out-bg)]/55 p-5">
                <p className="text-[13px] font-medium text-[var(--stock-out)]">Out of Stock</p>
                <p className="mt-2 font-mono-tabular text-3xl font-semibold text-[var(--stock-out)]">{stats.outOfStock}</p>
                <p className="mt-1 text-[12px] text-[var(--ink-muted)]">Awaiting distributor</p>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
              {/* Upload History */}
              <div className="rounded-[20px] border border-[var(--line)] bg-white p-6">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] pb-4">
                  <div className="flex items-center gap-2.5">
                    <History className="h-5 w-5 text-[var(--emerald)]" aria-hidden="true" />
                    <h2 className="text-[16px] font-semibold text-[var(--ink)]">Stock upload history</h2>
                  </div>
                  <span className="font-mono-tabular text-[12px] text-[var(--ink-subtle)]">
                    {state.uploadHistory.length} event(s)
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {state.uploadHistory.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[var(--line)] bg-[var(--bg-paper)] p-4 text-[13px]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[var(--ink)]">{item.fileName}</span>
                        <span className="font-mono-tabular text-[12px] text-[var(--ink-subtle)]">
                          {formatDisplayDateTime(item.uploadedAt)}
                        </span>
                      </div>
                      <p className="mt-1 text-[var(--ink-muted)]">{item.summary}</p>
                      <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold">
                        <span className="rounded-full bg-[var(--stock-in-bg)] px-2.5 py-0.5 text-[var(--stock-in)]">
                          Valid: {item.validRows}
                        </span>
                        {item.invalidRows > 0 && (
                          <span className="rounded-full bg-[var(--stock-out-bg)] px-2.5 py-0.5 text-[var(--stock-out)]">
                            Invalid skipped: {item.invalidRows}
                          </span>
                        )}
                        <span className="rounded-full bg-[var(--mint-soft)] px-2.5 py-0.5 text-[var(--emerald)] capitalize">
                          Mode: {item.mode}
                        </span>
                        {item.isSeeded ? (
                          <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[var(--ink-subtle)]">
                            Seeded default
                          </span>
                        ) : (
                          <span className="rounded-full bg-[var(--stock-in-bg)] px-2.5 py-0.5 text-[var(--forest)]">
                            Browser upload
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex flex-col gap-4 rounded-[20px] border border-[var(--line)] bg-white p-6">
                <h2 className="text-[16px] font-semibold text-[var(--ink)]">Quick desk actions</h2>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("medicines");
                    openAddModal();
                  }}
                  className="btn-primary w-full justify-start px-5"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add a new medicine
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("upload")}
                  className="btn-secondary w-full justify-start px-5"
                >
                  <Upload className="h-4 w-4 text-[var(--emerald)]" aria-hidden="true" />
                  Upload CSV / Excel stock sheet
                </button>
                <button
                  type="button"
                  onClick={openCredentialsTab}
                  className="btn-secondary w-full justify-start px-5"
                >
                  <FileBadge2 className="h-4 w-4 text-[var(--emerald)]" aria-hidden="true" />
                  Edit licence &amp; pharmacist details
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("qr")}
                  className="btn-secondary w-full justify-start px-5"
                >
                  <QrCode className="h-4 w-4 text-[var(--emerald)]" aria-hidden="true" />
                  Generate printable A5 QR standee
                </button>

                <div className="mt-auto border-t border-[var(--line)] pt-4">
                  <button
                    type="button"
                    onClick={handleResetDemo}
                    className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--stock-out)] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset all demo data to default
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MEDICINES TAB */}
        {activeTab === "medicines" && (
          <div className="no-print space-y-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[var(--ink)]">
                  Manage medicines
                </h2>
                <p className="text-[14px] text-[var(--ink-muted)]">
                  Every edit updates the public directory and LocalStorage instantly.
                </p>
              </div>
              <button type="button" onClick={openAddModal} className="btn-primary">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add medicine
              </button>
            </div>

            <div className="rounded-[20px] border border-[var(--line)] bg-white p-4">
              <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-subtle)]" />
                  <input
                    type="search"
                    value={medSearch}
                    onChange={(e) => setMedSearch(e.target.value)}
                    placeholder="Search medicine name, salt, category, or maker..."
                    className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg-paper)] py-2.5 pr-4 pl-10 text-[14px] focus:border-[var(--emerald)] focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {(["all", "in_stock", "low_stock", "out_of_stock"] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setMedStatusFilter(k)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-[12px] font-semibold cursor-pointer",
                        medStatusFilter === k
                          ? "border-[var(--emerald)] bg-[var(--emerald)] text-white"
                          : "border-[var(--line)] bg-[var(--bg-paper)] text-[var(--ink-muted)]"
                      )}
                    >
                      {k === "all" ? "All" : STOCK_STATUS_LABELS[k]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-[20px] border border-[var(--line)] bg-white">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[14px]">
                  <thead className="border-b border-[var(--line)] bg-[var(--bg-tint)] text-[12px] font-semibold text-[var(--ink-muted)]">
                    <tr>
                      <th className="px-5 py-3.5">Medicine</th>
                      <th className="px-4 py-3.5">Generic / salt</th>
                      <th className="px-4 py-3.5">Category</th>
                      <th className="px-4 py-3.5">Quick status</th>
                      <th className="px-4 py-3.5">Updated</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)]">
                    {filteredMeds.map((med) => (
                      <tr key={med.id} className="hover:bg-[var(--bg-paper)]">
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-[var(--ink)]">{med.name}</div>
                          <div className="text-[12px] text-[var(--ink-subtle)]">
                            {med.strength ? `${med.strength} · ` : ""}
                            {med.packSize}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-[var(--ink-muted)]">{med.genericName}</td>
                        <td className="px-4 py-3.5 text-[13px] text-[var(--ink-muted)]">{med.category}</td>
                        <td className="px-4 py-3.5">
                          <select
                            aria-label={`Change stock status for ${med.name}`}
                            value={med.status}
                            onChange={(e) => {
                              updateMedicine(med.id, { status: e.target.value as StockStatus });
                              notify(`Marked "${med.name}" as ${STOCK_STATUS_LABELS[e.target.value as StockStatus]}`);
                            }}
                            className="rounded-lg border border-[var(--line)] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[var(--ink)] focus:border-[var(--emerald)] focus:outline-none"
                          >
                            <option value="in_stock">In Stock</option>
                            <option value="low_stock">Low Stock</option>
                            <option value="out_of_stock">Out of Stock</option>
                          </select>
                        </td>
                        <td className="px-4 py-3.5 font-mono-tabular text-[12px] text-[var(--ink-subtle)]">
                          {formatDisplayDate(med.updatedAt)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(med)}
                              className="rounded-lg border border-[var(--line)] p-2 text-[var(--ink-muted)] hover:border-[var(--emerald)] hover:text-[var(--emerald)] cursor-pointer"
                              aria-label={`Edit ${med.name}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete "${med.name}" from the stock list?`)) {
                                  deleteMedicine(med.id);
                                  notify(`Deleted "${med.name}"`);
                                }
                              }}
                              className="rounded-lg border border-[var(--line)] p-2 text-[var(--stock-out)] hover:border-[var(--stock-out-border)] hover:bg-[var(--stock-out-bg)] cursor-pointer"
                              aria-label={`Delete ${med.name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {filteredMeds.length === 0 && (
                <div className="p-10 text-center text-[14px] text-[var(--ink-muted)]">
                  No medicines match the current filter.
                </div>
              )}
            </div>
          </div>
        )}

        {/* CSV / EXCEL UPLOAD TAB */}
        {activeTab === "upload" && (
          <div className="no-print space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[var(--ink)]">
                  Bulk CSV &amp; Excel stock upload
                </h2>
                <p className="text-[14px] text-[var(--ink-muted)]">
                  Powered by SheetJS in the browser. Preview valid vs invalid rows before importing.
                </p>
              </div>
              <button
                type="button"
                onClick={downloadSampleStockTemplate}
                className="btn-secondary"
              >
                <Download className="h-4 w-4 text-[var(--emerald)]" aria-hidden="true" />
                Download sample Excel template
              </button>
            </div>

            {/* Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleFileSelected(file);
              }}
              className={cn(
                "flex flex-col items-center justify-center rounded-[24px] border-2 border-dashed p-10 text-center transition-colors",
                isDragging
                  ? "border-[var(--emerald)] bg-[var(--bg-mint)]/50"
                  : "border-[var(--line-strong)] bg-white"
              )}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-tint)] text-[var(--emerald)]">
                <FileSpreadsheet className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="mt-4 text-[16px] font-semibold text-[var(--ink)]">
                Drop your .xlsx, .xls, or .csv file here
              </p>
              <p className="mt-1 text-[13px] text-[var(--ink-muted)]">
                Required columns: Medicine Name, Generic Name, Status (In Stock / Low Stock / Out of Stock)
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileSelected(f);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-primary mt-5"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Choose spreadsheet file
              </button>
              {uploadError && (
                <p className="mt-4 rounded-xl border border-[var(--stock-out-border)] bg-[var(--stock-out-bg)] px-4 py-2 text-[13px] text-[var(--stock-out)]">
                  {uploadError}
                </p>
              )}
            </div>

            {/* Preview & Validation Table */}
            {parsedRows.length > 0 && (
              <div className="rounded-[20px] border border-[var(--line)] bg-white p-6">
                <div className="flex flex-col justify-between gap-4 border-b border-[var(--line)] pb-4 md:flex-row md:items-center">
                  <div>
                    <h3 className="text-[16px] font-semibold text-[var(--ink)]">
                      Preview: {uploadFileName}
                    </h3>
                    <div className="mt-1.5 flex flex-wrap gap-2 text-[12px] font-semibold">
                      <span className="rounded-full bg-[var(--bg-tint)] px-2.5 py-0.5 text-[var(--ink)]">
                        Total rows: {parsedRows.length}
                      </span>
                      <span className="rounded-full bg-[var(--stock-in-bg)] px-2.5 py-0.5 text-[var(--stock-in)]">
                        Valid: {validUploadRows.length}
                      </span>
                      <span className="rounded-full bg-[var(--stock-out-bg)] px-2.5 py-0.5 text-[var(--stock-out)]">
                        Invalid: {invalidUploadRows.length}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      aria-label="Import mode"
                      value={importMode}
                      onChange={(e) => setImportMode(e.target.value as "merge" | "replace")}
                      className="rounded-xl border border-[var(--line)] bg-[var(--bg-paper)] px-3 py-2 text-[13px] font-medium"
                    >
                      <option value="merge">Merge with existing list</option>
                      <option value="replace">Replace entire stock list</option>
                    </select>
                    <button
                      type="button"
                      disabled={validUploadRows.length === 0}
                      onClick={handleCommitImport}
                      className="btn-primary disabled:opacity-45"
                    >
                      Import {validUploadRows.length} valid row(s)
                    </button>
                  </div>
                </div>

                <div className="scroll-slim mt-4 max-h-[380px] overflow-auto">
                  <table className="w-full border-collapse text-left text-[13px]">
                    <thead className="sticky top-0 border-b border-[var(--line)] bg-[var(--bg-tint)] text-[12px] font-semibold text-[var(--ink-muted)]">
                      <tr>
                        <th className="px-3 py-2.5">Row</th>
                        <th className="px-3 py-2.5">Validation</th>
                        <th className="px-3 py-2.5">Medicine</th>
                        <th className="px-3 py-2.5">Generic / salt</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5">Issues</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--line)]">
                      {parsedRows.map((row) => (
                        <tr
                          key={row.rowNumber}
                          className={row.valid ? "bg-white" : "bg-[var(--stock-out-bg)]/45"}
                        >
                          <td className="px-3 py-2.5 font-mono-tabular text-[var(--ink-subtle)]">
                            #{row.rowNumber}
                          </td>
                          <td className="px-3 py-2.5">
                            {row.valid ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--stock-in-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--stock-in)]">
                                <CheckCircle2 className="h-3 w-3" /> Valid
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--stock-out-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--stock-out)]">
                                <AlertTriangle className="h-3 w-3" /> Invalid
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 font-medium text-[var(--ink)]">
                            {row.data?.name || String(row.raw["Medicine Name"] ?? row.raw.name ?? "—")}
                          </td>
                          <td className="px-3 py-2.5 text-[var(--ink-muted)]">
                            {row.data?.genericName || String(row.raw["Generic Name"] ?? row.raw.generic ?? "—")}
                          </td>
                          <td className="px-3 py-2.5">
                            {row.data ? <StockStatusBadge status={row.data.status} /> : "—"}
                          </td>
                          <td className="px-3 py-2.5 text-[var(--stock-out)]">
                            {row.errors.length > 0 ? row.errors.join("; ") : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* CREDENTIALS & CONTACT TAB */}
        {activeTab === "credentials" && (
          <form onSubmit={handleSaveCredentials} className="no-print space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[var(--ink)]">
                  Licences, pharmacist &amp; contact details
                </h2>
                <p className="text-[14px] text-[var(--ink-muted)]">
                  Updates reflect immediately on the public website.
                </p>
              </div>
              <button type="submit" className="btn-primary">
                Save all details
              </button>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Licence Form */}
              <div className="rounded-[20px] border border-[var(--line)] bg-white p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
                  <h3 className="text-[16px] font-semibold">Drug licence (Form 20 &amp; 21)</h3>
                  <label className="inline-flex items-center gap-2 text-[12px] font-medium text-[var(--ink-muted)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!licenceDraft.isUnconfirmed}
                      onChange={(e) =>
                        setLicenceDraft({ ...licenceDraft, isUnconfirmed: !e.target.checked })
                      }
                      className="accent-[var(--emerald)]"
                    />
                    Verified
                  </label>
                </div>

                {[
                  { label: "Form 20 licence no.", key: "form20Number" as const },
                  { label: "Form 21 licence no.", key: "form21Number" as const },
                  { label: "Licence holder name", key: "licenceHolderName" as const },
                  { label: "Valid from", key: "validFrom" as const },
                  { label: "Valid until", key: "validUntil" as const },
                  { label: "Licensed premises address", key: "premisesAddress" as const },
                  { label: "Issuing authority", key: "issuingAuthority" as const },
                ].map((f) => (
                  <div key={f.key}>
                    <label className="block text-[12px] font-semibold text-[var(--ink-muted)]">
                      {f.label}
                    </label>
                    <input
                      type="text"
                      value={licenceDraft[f.key]}
                      onChange={(e) =>
                        setLicenceDraft({ ...licenceDraft, [f.key]: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg-paper)] px-3.5 py-2 text-[14px] focus:border-[var(--emerald)] focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              {/* Pharmacist Form */}
              <div className="rounded-[20px] border border-[var(--line)] bg-white p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
                  <h3 className="text-[16px] font-semibold">Registered pharmacist</h3>
                  <label className="inline-flex items-center gap-2 text-[12px] font-medium text-[var(--ink-muted)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!pharmacistDraft.isUnconfirmed}
                      onChange={(e) =>
                        setPharmacistDraft({ ...pharmacistDraft, isUnconfirmed: !e.target.checked })
                      }
                      className="accent-[var(--emerald)]"
                    />
                    Verified
                  </label>
                </div>

                {[
                  { label: "Pharmacist full name", key: "name" as const },
                  { label: "Registration number", key: "registrationNumber" as const },
                  { label: "Qualification", key: "qualification" as const },
                  { label: "State pharmacy council", key: "stateCouncil" as const },
                  { label: "Registration valid until", key: "validUntil" as const },
                  { label: "Counter duty hours", key: "dutyHours" as const },
                ].map((f) => (
                  <div key={f.key}>
                    <label className="block text-[12px] font-semibold text-[var(--ink-muted)]">
                      {f.label}
                    </label>
                    <input
                      type="text"
                      value={pharmacistDraft[f.key]}
                      onChange={(e) =>
                        setPharmacistDraft({ ...pharmacistDraft, [f.key]: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg-paper)] px-3.5 py-2 text-[14px] focus:border-[var(--emerald)] focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              {/* Contact Form */}
              <div className="rounded-[20px] border border-[var(--line)] bg-white p-6 lg:col-span-2">
                <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
                  <h3 className="text-[16px] font-semibold">Contact, directions &amp; opening hours</h3>
                  <label className="inline-flex items-center gap-2 text-[12px] font-medium text-[var(--ink-muted)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!contactDraft.isUnconfirmed}
                      onChange={(e) =>
                        setContactDraft({ ...contactDraft, isUnconfirmed: !e.target.checked })
                      }
                      className="accent-[var(--emerald)]"
                    />
                    Verified
                  </label>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {[
                    { label: "Address line 1", key: "addressLine1" as const },
                    { label: "Address line 2", key: "addressLine2" as const },
                    { label: "City, State & PIN", key: "cityStatePin" as const },
                    { label: "Phone number (tel:)", key: "phone" as const },
                    { label: "WhatsApp number", key: "whatsapp" as const },
                    { label: "Weekday hours", key: "openingHoursWeekdays" as const },
                    { label: "Sunday hours", key: "openingHoursSunday" as const },
                    { label: "Google Maps URL", key: "mapsUrl" as const },
                  ].map((f) => (
                    <div key={f.key}>
                      <label className="block text-[12px] font-semibold text-[var(--ink-muted)]">
                        {f.label}
                      </label>
                      <input
                        type="text"
                        value={contactDraft[f.key]}
                        onChange={(e) =>
                          setContactDraft({ ...contactDraft, [f.key]: e.target.value })
                        }
                        className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg-paper)] px-3.5 py-2 text-[14px] focus:border-[var(--emerald)] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </form>
        )}

        {/* QR STANDEE TAB */}
        {activeTab === "qr" && (
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
            <div className="no-print rounded-[20px] border border-[var(--line)] bg-white p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[var(--ink)]">
                Counter QR standee generator
              </h2>
              <p className="text-[14px] leading-relaxed text-[var(--ink-muted)]">
                Customize the URL encoded inside the QR code or leave blank to automatically target this site&apos;s live availability section. Download a high-resolution A5 PNG or print straight to A5 portrait.
              </p>

              <div>
                <label htmlFor="qr-url-input" className="block text-[13px] font-semibold text-[var(--ink)]">
                  Target QR URL (optional override)
                </label>
                <input
                  id="qr-url-input"
                  type="url"
                  value={state.qrBaseUrl}
                  onChange={(e) => updateQrBaseUrl(e.target.value)}
                  placeholder="Leave blank for current origin /#availability"
                  className="mt-1.5 w-full rounded-xl border border-[var(--line)] bg-[var(--bg-paper)] px-3.5 py-2.5 text-[14px] focus:border-[var(--emerald)] focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-[var(--line)] bg-[var(--bg-tint)] p-4 text-[13px] text-[var(--ink-muted)]">
                <strong className="text-[var(--ink)]">Printing tip:</strong> Use glossy 250–300 GSM A5 card stock or slip into a standard acrylic tabletop standee holder at the billing counter.
              </div>
            </div>

            <QrStandeeCard
              storeName={state.licence.storeName}
              address={`${state.contact.addressLine1}, ${state.contact.cityStatePin}`}
              phone={state.contact.phone}
              qrUrl={state.qrBaseUrl}
              isUnconfirmed={state.contact.isUnconfirmed}
            />
          </div>
        )}
      </main>
      </div>

      {/* ADD / EDIT MEDICINE MODAL */}
      {modalOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="med-modal-title"
        >
          <div className="w-full max-w-[560px] max-h-[90vh] overflow-y-auto rounded-[24px] border border-[var(--line)] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-4">
              <h3 id="med-modal-title" className="font-display text-2xl font-semibold text-[var(--ink)]">
                {editingMed ? "Edit medicine" : "Add new medicine"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-2 text-[var(--ink-muted)] hover:bg-[var(--bg-tint)] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMedicine} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-[12px] font-semibold text-[var(--ink-muted)]">
                    Medicine / brand name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    placeholder="e.g., Dolo 650"
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg-paper)] px-3.5 py-2 text-[14px] focus:border-[var(--emerald)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[var(--ink-muted)]">
                    Generic / salt name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.genericName}
                    onChange={(e) => setFormState({ ...formState, genericName: e.target.value })}
                    placeholder="e.g., Paracetamol"
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg-paper)] px-3.5 py-2 text-[14px] focus:border-[var(--emerald)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[var(--ink-muted)]">
                    Strength / dose
                  </label>
                  <input
                    type="text"
                    value={formState.strength}
                    onChange={(e) => setFormState({ ...formState, strength: e.target.value })}
                    placeholder="e.g., 650 mg"
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg-paper)] px-3.5 py-2 text-[14px] focus:border-[var(--emerald)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[var(--ink-muted)]">
                    Category
                  </label>
                  <select
                    value={formState.category}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg-paper)] px-3.5 py-2 text-[14px] focus:border-[var(--emerald)] focus:outline-none"
                  >
                    {MEDICINE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    <option value="General">General</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[var(--ink-muted)]">
                    Manufacturer
                  </label>
                  <input
                    type="text"
                    value={formState.manufacturer}
                    onChange={(e) => setFormState({ ...formState, manufacturer: e.target.value })}
                    placeholder="e.g., Micro Labs"
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg-paper)] px-3.5 py-2 text-[14px] focus:border-[var(--emerald)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[var(--ink-muted)]">
                    Pack size
                  </label>
                  <input
                    type="text"
                    value={formState.packSize}
                    onChange={(e) => setFormState({ ...formState, packSize: e.target.value })}
                    placeholder="e.g., Strip of 15 tablets"
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg-paper)] px-3.5 py-2 text-[14px] focus:border-[var(--emerald)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[var(--ink-muted)]">
                    Stock status
                  </label>
                  <select
                    value={formState.status}
                    onChange={(e) =>
                      setFormState({ ...formState, status: e.target.value as StockStatus })
                    }
                    className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg-paper)] px-3.5 py-2 text-[14px] focus:border-[var(--emerald)] focus:outline-none"
                  >
                    <option value="in_stock">In Stock</option>
                    <option value="low_stock">Low Stock</option>
                    <option value="out_of_stock">Out of Stock</option>
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--ink)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formState.prescriptionRequired}
                      onChange={(e) =>
                        setFormState({ ...formState, prescriptionRequired: e.target.checked })
                      }
                      className="h-4 w-4 accent-[var(--emerald)]"
                    />
                    Prescription required (Rx)
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[var(--ink-muted)]">
                  Counter note (optional)
                </label>
                <input
                  type="text"
                  value={formState.quantityNote}
                  onChange={(e) => setFormState({ ...formState, quantityNote: e.target.value })}
                  placeholder="e.g., Limited strips left — call before visiting"
                  className="mt-1 w-full rounded-xl border border-[var(--line)] bg-[var(--bg-paper)] px-3.5 py-2 text-[14px] focus:border-[var(--emerald)] focus:outline-none"
                />
              </div>

              {formError && (
                <p className="rounded-xl bg-[var(--stock-out-bg)] px-3 py-2 text-[13px] text-[var(--stock-out)]">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingMed ? "Save changes" : "Add medicine"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
