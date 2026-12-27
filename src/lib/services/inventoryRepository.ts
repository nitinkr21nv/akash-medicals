import { INITIAL_PHARMACY_STATE } from "@/lib/mock-data";
import type { PharmacyState } from "@/lib/types";

export const STORAGE_KEY = "akash_medicals_demo_state_v1";
export const SYNC_EVENT = "akash-medicals-state-sync";

/**
 * Abstract repository contract so the demo LocalStorage adapter can be swapped
 * cleanly for a backend REST/GraphQL/Supabase adapter without rewriting UI.
 */
export interface InventoryRepository {
  readonly mode: "demo-localstorage" | "remote-api";
  load(): PharmacyState;
  save(next: PharmacyState): void;
  reset(): PharmacyState;
}

let cachedRaw: string | null = null;
let cachedParsed: PharmacyState = INITIAL_PHARMACY_STATE;

export const localStorageInventoryRepository: InventoryRepository = {
  mode: "demo-localstorage",

  load(): PharmacyState {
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
        pharmacist: {
          ...INITIAL_PHARMACY_STATE.pharmacist,
          ...parsed.pharmacist,
        },
        contact: { ...INITIAL_PHARMACY_STATE.contact, ...parsed.contact },
        uploadHistory: Array.isArray(parsed.uploadHistory)
          ? parsed.uploadHistory
          : INITIAL_PHARMACY_STATE.uploadHistory,
      };
      return cachedParsed;
    } catch {
      return INITIAL_PHARMACY_STATE;
    }
  },

  save(next: PharmacyState): void {
    if (typeof window === "undefined") return;
    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(STORAGE_KEY, serialized);
      cachedRaw = serialized;
      cachedParsed = next;
      window.dispatchEvent(new CustomEvent(SYNC_EVENT));
    } catch {
      // Ignore storage quota errors in private/restricted browser modes
    }
  },

  reset(): PharmacyState {
    this.save(INITIAL_PHARMACY_STATE);
    return INITIAL_PHARMACY_STATE;
  },
};
