import * as XLSX from "xlsx";
import type { MedicineRecord, StockStatus } from "./types";

export interface ParsedMedicineRow {
  rowNumber: number;
  raw: Record<string, unknown>;
  valid: boolean;
  errors: string[];
  data?: Omit<MedicineRecord, "id" | "updatedAt">;
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function parseStatus(val: unknown): StockStatus | null {
  const raw = String(val ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, " ");
  if (["in stock", "instock", "available", "yes", "ok"].includes(raw)) {
    return "in_stock";
  }
  if (["low stock", "lowstock", "low", "limited", "few"].includes(raw)) {
    return "low_stock";
  }
  if (["out of stock", "outofstock", "out", "unavailable", "no", "0"].includes(raw)) {
    return "out_of_stock";
  }
  return null;
}

function parseBoolean(val: unknown): boolean {
  const raw = String(val ?? "").trim().toLowerCase();
  return ["yes", "true", "1", "rx", "required", "y"].includes(raw);
}

function pickField(normMap: Record<string, unknown>, keys: string[]): string {
  for (const k of keys) {
    const v = normMap[k];
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      return String(v).trim();
    }
  }
  return "";
}

export async function parseStockFile(file: File): Promise<ParsedMedicineRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];
  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: "",
  });

  const seenNames = new Set<string>();

  return rawRows.map((raw, index) => {
    const rowNumber = index + 2; // row 1 is header
    const normMap: Record<string, unknown> = {};
    Object.entries(raw).forEach(([k, v]) => {
      normMap[normalizeHeader(k)] = v;
    });

    const name = pickField(normMap, ["name", "medicinename", "medicine", "brand", "brandname", "item"]);
    const genericName = pickField(normMap, ["genericname", "generic", "salt", "composition", "ingredient"]);
    const category = pickField(normMap, ["category", "group", "type"]) || "General";
    const manufacturer = pickField(normMap, ["manufacturer", "company", "mfr", "brandcompany"]) || "Unspecified";
    const packSize = pickField(normMap, ["packsize", "pack", "packaging", "unit"]) || "Standard pack";
    const strength = pickField(normMap, ["strength", "dose", "dosage"]);
    const form = pickField(normMap, ["form", "dosageform", "type"]);
    const statusRaw = pickField(normMap, ["status", "availability", "stockstatus", "stock"]);
    const quantityNote = pickField(normMap, ["notes", "note", "quantitynote", "remark", "remarks"]);
    const rxRaw = pickField(normMap, ["prescriptionrequired", "rx", "prescription", "schedule"]);

    const errors: string[] = [];

    if (!name) {
      errors.push("Missing medicine name");
    } else {
      const lowered = name.toLowerCase();
      if (seenNames.has(lowered)) {
        errors.push(`Duplicate name in file: "${name}"`);
      } else {
        seenNames.add(lowered);
      }
    }

    if (!genericName) {
      errors.push("Missing generic / salt name");
    }

    const parsedStatus = parseStatus(statusRaw);
    if (!parsedStatus) {
      errors.push(
        `Invalid status "${statusRaw || "(empty)"}" (use In Stock, Low Stock, or Out of Stock)`
      );
    }

    if (errors.length > 0) {
      return { rowNumber, raw, valid: false, errors };
    }

    return {
      rowNumber,
      raw,
      valid: true,
      errors: [],
      data: {
        name,
        genericName,
        strength: strength || undefined,
        form: form || undefined,
        category,
        manufacturer,
        packSize,
        status: parsedStatus!,
        quantityNote: quantityNote || undefined,
        prescriptionRequired: parseBoolean(rxRaw),
        isSample: false,
      },
    };
  });
}

export function downloadSampleStockTemplate() {
  const sampleRows = [
    {
      "Medicine Name": "Dolo 650",
      "Generic Name": "Paracetamol",
      Strength: "650 mg",
      Category: "Fever & Pain",
      Manufacturer: "Micro Labs",
      "Pack Size": "Strip of 15 tablets",
      Status: "In Stock",
      "Prescription Required": "No",
      Notes: "Counter stock available",
    },
    {
      "Medicine Name": "Augmentin 625 Duo",
      "Generic Name": "Amoxicillin + Clavulanic Acid",
      Strength: "500 mg / 125 mg",
      Category: "Antibiotics",
      Manufacturer: "GSK",
      "Pack Size": "Strip of 10 tablets",
      Status: "Low Stock",
      "Prescription Required": "Yes",
      Notes: "Limited strips left",
    },
    {
      "Medicine Name": "Asthalin Inhaler",
      "Generic Name": "Salbutamol",
      Strength: "100 mcg",
      Category: "Respiratory & Allergy",
      Manufacturer: "Cipla",
      "Pack Size": "1 MDI (200 doses)",
      Status: "Out of Stock",
      "Prescription Required": "Yes",
      Notes: "Distributor restock pending",
    },
    {
      "Medicine Name": "",
      "Generic Name": "Example Invalid Row",
      Strength: "10 mg",
      Category: "General",
      Manufacturer: "Demo",
      "Pack Size": "Strip of 10",
      Status: "Unknown",
      "Prescription Required": "No",
      Notes: "Shows validation error in upload preview",
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleRows);
  ws["!cols"] = [
    { wch: 24 },
    { wch: 28 },
    { wch: 16 },
    { wch: 22 },
    { wch: 18 },
    { wch: 20 },
    { wch: 14 },
    { wch: 20 },
    { wch: 30 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "StockTemplate");
  XLSX.writeFile(wb, "Akash-Medicals-Stock-Template.xlsx");
}
