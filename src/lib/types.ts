export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

export interface MedicineRecord {
  id: string;
  name: string;
  genericName: string;
  category: string;
  manufacturer: string;
  packSize: string;
  strength?: string;
  form?: string;
  status: StockStatus;
  quantityNote?: string;
  prescriptionRequired: boolean;
  updatedAt: string;
  isSample?: boolean;
}

export interface LicenceDetails {
  storeName: string;
  tagline: string;
  form20Number: string;
  form21Number: string;
  licenceHolderName: string;
  validFrom: string;
  validUntil: string;
  premisesAddress: string;
  issuingAuthority: string;
  isUnconfirmed: boolean;
  verificationNote: string;
}

export interface PharmacistDetails {
  name: string;
  registrationNumber: string;
  qualification: string;
  stateCouncil: string;
  validUntil: string;
  dutyHours: string;
  isUnconfirmed: boolean;
  verificationNote: string;
}

export interface ContactDetails {
  addressLine1: string;
  addressLine2: string;
  cityStatePin: string;
  landmark: string;
  phone: string;
  whatsapp: string;
  email: string;
  openingHoursWeekdays: string;
  openingHoursSunday: string;
  mapsUrl: string;
  ratingSummary: string;
  isUnconfirmed: boolean;
}

export interface UploadHistoryItem {
  id: string;
  fileName: string;
  uploadedAt: string;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  mode: "merge" | "replace";
  summary: string;
  isSeeded?: boolean;
}

export interface PharmacyState {
  medicines: MedicineRecord[];
  licence: LicenceDetails;
  pharmacist: PharmacistDetails;
  contact: ContactDetails;
  lastStockUpdatedAt: string;
  uploadHistory: UploadHistoryItem[];
  qrBaseUrl: string;
}

export const STOCK_STATUS_LABELS: Record<StockStatus, string> = {
  in_stock: "In Stock",
  low_stock: "Low Stock",
  out_of_stock: "Out of Stock",
};

export const MEDICINE_CATEGORIES = [
  "Fever & Pain",
  "Antibiotics",
  "Diabetes Care",
  "Cardiac & BP",
  "Gastric & Digestive",
  "Respiratory & Allergy",
  "Vitamins & Supplements",
  "Dermatology & Topical",
  "First Aid & Diagnostics",
  "Eye & ENT",
  "Women & Child Care",
] as const;
