"use client";

import { useCallback, useSyncExternalStore } from "react";
import { INITIAL_PHARMACY_STATE } from "./mock-data";
import type {
  ContactDetails,
  LicenceDetails,
  MedicineRecord,
  PharmacistDetails,
  PharmacyState,
  UploadHistoryItem,
} from "./types";

const STORAGE_KEY = "akash_medicals_demo_state_v1";
const SYNC_EVENT = "akash-medicals-state-sync";

let cachedRaw: string | null = null;
let cachedParsed: PharmacyState = INITIAL_PHARMACY_STATE;

function getClientSnapshot(): PharmacyState {
  if (typeof window === "undefined") return INITIAL_PHARMACY_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = INITIAL_PHARMACY_STATE;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw) as Partial<PharmacyState>;
    cachedParsed = {
      ...INITIAL_PHARMACY_STATE,
      ...parsed,
      medicines: Array.isArray(parsed.medicines)
        ? parsed.medicines
        : INITIAL_PHARMACY_STATE.medicines,
      licence: { ...INITIAL_PHARMACY_STATE.licence, ...parsed.licence },
      pharmacist: { ...INITIAL_PHARMACY_STATE.pharmacist, ...parsed.pharmacist },
      contact: { ...INITIAL_PHARMACY_STATE.contact, ...parsed.contact },
      uploadHistory: Array.isArray(parsed.uploadHistory)
        ? parsed.uploadHistory
        : INITIAL_PHARMACY_STATE.uploadHistory,
    };
    return cachedParsed;
  } catch {
    return INITIAL_PHARMACY_STATE;
  }
}

function getServerSnapshot(): PharmacyState {
  return INITIAL_PHARMACY_STATE;
}

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) callback();
  };
  window.addEventListener("storage", handleStorage);
  window.addEventListener(SYNC_EVENT, callback);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(SYNC_EVENT, callback);
  };
}

function saveState(next: PharmacyState) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedParsed = next;
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

const noopSubscribe = () => () => {};

export function usePharmacyStore() {
  const state = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );

  const commit = useCallback((updater: (prev: PharmacyState) => PharmacyState) => {
    const current = getClientSnapshot();
    const next = updater(current);
    saveState(next);
  }, []);

  const addMedicine = useCallback(
    (med: Omit<MedicineRecord, "id" | "updatedAt">) => {
      const now = new Date().toISOString();
      const record: MedicineRecord = {
        ...med,
        id: `med-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        updatedAt: now,
      };
      commit((prev) => ({
        ...prev,
        medicines: [record, ...prev.medicines],
        lastStockUpdatedAt: now,
      }));
    },
    [commit]
  );

  const updateMedicine = useCallback(
    (id: string, patch: Partial<MedicineRecord>) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        medicines: prev.medicines.map((m) =>
          m.id === id ? { ...m, ...patch, updatedAt: now } : m
        ),
        lastStockUpdatedAt: now,
      }));
    },
    [commit]
  );

  const deleteMedicine = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      commit((prev) => ({
        ...prev,
        medicines: prev.medicines.filter((m) => m.id !== id),
        lastStockUpdatedAt: now,
      }));
    },
    [commit]
  );

  const importMedicines = useCallback(
    (
      rows: Omit<MedicineRecord, "id" | "updatedAt">[],
      mode: "merge" | "replace",
      meta: Omit<UploadHistoryItem, "id" | "uploadedAt">
    ) => {
      const now = new Date().toISOString();
      const prepared: MedicineRecord[] = rows.map((row, idx) => ({
        ...row,
        id: `med-imp-${Date.now()}-${idx}`,
        updatedAt: now,
      }));

      const historyItem: UploadHistoryItem = {
        ...meta,
        id: `upl-${Date.now()}`,
        uploadedAt: now,
      };

      commit((prev) => {
        let nextMeds: MedicineRecord[];
        if (mode === "replace") {
          nextMeds = prepared;
        } else {
          const map = new Map<string, MedicineRecord>();
          prev.medicines.forEach((m) =>
            map.set(m.name.trim().toLowerCase(), m)
          );
          prepared.forEach((m) => {
            const key = m.name.trim().toLowerCase();
            const existing = map.get(key);
            map.set(key, existing ? { ...existing, ...m, id: existing.id } : m);
          });
          nextMeds = Array.from(map.values());
        }

        return {
          ...prev,
          medicines: nextMeds,
          lastStockUpdatedAt: now,
          uploadHistory: [historyItem, ...prev.uploadHistory].slice(0, 20),
        };
      });
    },
    [commit]
  );

  const updateLicence = useCallback(
    (licence: LicenceDetails) => {
      commit((prev) => ({ ...prev, licence }));
    },
    [commit]
  );

  const updatePharmacist = useCallback(
    (pharmacist: PharmacistDetails) => {
      commit((prev) => ({ ...prev, pharmacist }));
    },
    [commit]
  );

  const updateContact = useCallback(
    (contact: ContactDetails) => {
      commit((prev) => ({ ...prev, contact }));
    },
    [commit]
  );

  const updateQrBaseUrl = useCallback(
    (qrBaseUrl: string) => {
      commit((prev) => ({ ...prev, qrBaseUrl }));
    },
    [commit]
  );

  const markStockVerifiedNow = useCallback(() => {
    const now = new Date().toISOString();
    commit((prev) => ({ ...prev, lastStockUpdatedAt: now }));
  }, [commit]);

  const resetDemoData = useCallback(() => {
    saveState(INITIAL_PHARMACY_STATE);
  }, []);

  return {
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
  };
}
