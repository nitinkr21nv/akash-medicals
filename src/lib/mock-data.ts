import type { PharmacyState } from "./types";

// Business facts from client brief:
// - Name: Akash Medicals
// - Address: Betiahata, Shastri Chowk Road, Gorakhpur
// - Phone: +91 79056 40340
// - Justdial rating recorded in brief: 5.0 from 35 ratings
// Official licence numbers, pharmacist name, opening hours, and WhatsApp number
// are intentionally NOT invented and stay clearly marked as pending confirmation.

const SEEDED_DATE = "2026-12-26T10:00:00.000Z";
const SEEDED_EARLIER = "2026-12-24T14:30:00.000Z";

export const INITIAL_PHARMACY_STATE: PharmacyState = {
  lastStockUpdatedAt: SEEDED_DATE,
  qrBaseUrl: "",
  licence: {
    storeName: "Akash Medicals",
    tagline: "Betiahata, Shastri Chowk Road, Gorakhpur",
    form20Number: "Pending confirmation",
    form21Number: "Pending confirmation",
    licenceHolderName: "Pending confirmation",
    validFrom: "Pending",
    validUntil: "Pending",
    premisesAddress: "Betiahata, Shastri Chowk Road, Gorakhpur, Uttar Pradesh",
    issuingAuthority: "Retail Drug Licence — Pending document confirmation",
    isUnconfirmed: true,
    verificationNote:
      "Placeholder fields shown until official licence certificates are supplied.",
  },
  pharmacist: {
    name: "Pending confirmation",
    registrationNumber: "Pending confirmation",
    qualification: "Pending confirmation",
    stateCouncil: "Uttar Pradesh Pharmacy Council",
    validUntil: "Pending",
    dutyHours: "Pending confirmation",
    isUnconfirmed: true,
    verificationNote:
      "Pharmacist identity and registration number will be published upon confirmation.",
  },
  contact: {
    addressLine1: "Betiahata, Shastri Chowk Road",
    addressLine2: "Gorakhpur, Uttar Pradesh",
    cityStatePin: "Gorakhpur, UP",
    landmark: "Shastri Chowk Road",
    phone: "+91 79056 40340",
    whatsapp: "",
    email: "",
    openingHoursWeekdays: "Pending confirmation",
    openingHoursSunday: "Pending confirmation",
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Akash+Medicals+Betiahata+Shastri+Chowk+Road+Gorakhpur",
    ratingSummary: "5.0 from 35 ratings (Justdial, client brief)",
    isUnconfirmed: true,
  },
  medicines: [
    { id: "med-001", name: "Dolo 650", genericName: "Paracetamol", strength: "650 mg", form: "Tablet", category: "Fever & Pain", manufacturer: "Micro Labs", packSize: "Strip of 15 tablets", status: "in_stock", quantityNote: "Counter stock available", prescriptionRequired: false, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-002", name: "Calpol 500", genericName: "Paracetamol", strength: "500 mg", form: "Tablet", category: "Fever & Pain", manufacturer: "GSK", packSize: "Strip of 15 tablets", status: "in_stock", quantityNote: "Regular availability", prescriptionRequired: false, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-003", name: "Combiflam", genericName: "Ibuprofen + Paracetamol", strength: "400 mg / 325 mg", form: "Tablet", category: "Fever & Pain", manufacturer: "Sanofi", packSize: "Strip of 20 tablets", status: "in_stock", quantityNote: "OTC available", prescriptionRequired: false, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-004", name: "Zerodol-P", genericName: "Aceclofenac + Paracetamol", strength: "100 mg / 325 mg", form: "Tablet", category: "Fever & Pain", manufacturer: "Ipca", packSize: "Strip of 10 tablets", status: "low_stock", quantityNote: "Few strips remaining", prescriptionRequired: true, updatedAt: SEEDED_EARLIER, isSample: true },
    { id: "med-005", name: "Augmentin 625 Duo", genericName: "Amoxicillin + Clavulanic Acid", strength: "500 mg / 125 mg", form: "Tablet", category: "Antibiotics", manufacturer: "GSK", packSize: "Strip of 10 tablets", status: "in_stock", quantityNote: "Valid prescription required", prescriptionRequired: true, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-006", name: "Azithral 500", genericName: "Azithromycin", strength: "500 mg", form: "Tablet", category: "Antibiotics", manufacturer: "Alembic", packSize: "Strip of 5 tablets", status: "low_stock", quantityNote: "Restock requested", prescriptionRequired: true, updatedAt: SEEDED_EARLIER, isSample: true },
    { id: "med-007", name: "Cefixime 200 (Zifi)", genericName: "Cefixime", strength: "200 mg", form: "Tablet", category: "Antibiotics", manufacturer: "FDC", packSize: "Strip of 10 tablets", status: "in_stock", quantityNote: "Prescription required", prescriptionRequired: true, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-008", name: "Mox 500", genericName: "Amoxicillin", strength: "500 mg", form: "Capsule", category: "Antibiotics", manufacturer: "Sun Pharma", packSize: "Strip of 15 capsules", status: "in_stock", quantityNote: "Available at counter", prescriptionRequired: true, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-009", name: "Pan-D", genericName: "Pantoprazole + Domperidone", strength: "40 mg / 30 mg", form: "Capsule", category: "Gastric & Digestive", manufacturer: "Alkem", packSize: "Strip of 15 capsules", status: "in_stock", quantityNote: "Multiple batches available", prescriptionRequired: true, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-010", name: "Pan 40", genericName: "Pantoprazole", strength: "40 mg", form: "Tablet", category: "Gastric & Digestive", manufacturer: "Alkem", packSize: "Strip of 15 tablets", status: "in_stock", quantityNote: "Regular stock", prescriptionRequired: true, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-011", name: "Digene Mint Gel", genericName: "Magaldrate + Simethicone", strength: "Standard", form: "Syrup", category: "Gastric & Digestive", manufacturer: "Abbott", packSize: "200 ml bottle", status: "in_stock", quantityNote: "OTC antacid gel", prescriptionRequired: false, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-012", name: "Electral ORS", genericName: "Oral Rehydration Salts (WHO)", strength: "21.8 g", form: "Powder Sachet", category: "Gastric & Digestive", manufacturer: "FDC", packSize: "Single sachet", status: "in_stock", quantityNote: "Counter stock available", prescriptionRequired: false, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-013", name: "Glycomet-GP 1", genericName: "Glimepiride + Metformin", strength: "1 mg / 500 mg", form: "Tablet", category: "Diabetes Care", manufacturer: "USV", packSize: "Strip of 15 tablets", status: "low_stock", quantityNote: "Call before visiting", prescriptionRequired: true, updatedAt: SEEDED_EARLIER, isSample: true },
    { id: "med-014", name: "Glycomet 500 SR", genericName: "Metformin Sustained Release", strength: "500 mg", form: "Tablet", category: "Diabetes Care", manufacturer: "USV", packSize: "Strip of 20 tablets", status: "in_stock", quantityNote: "Regular monthly refill", prescriptionRequired: true, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-015", name: "Lantus SoloStar Pen", genericName: "Insulin Glargine", strength: "100 IU/ml", form: "Injection Pen", category: "Diabetes Care", manufacturer: "Sanofi", packSize: "3 ml prefilled pen", status: "out_of_stock", quantityNote: "Cold-chain order on request", prescriptionRequired: true, updatedAt: SEEDED_EARLIER, isSample: true },
    { id: "med-016", name: "Telma 40", genericName: "Telmisartan", strength: "40 mg", form: "Tablet", category: "Cardiac & BP", manufacturer: "Glenmark", packSize: "Strip of 15 tablets", status: "in_stock", quantityNote: "Regular stock", prescriptionRequired: true, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-017", name: "Ecosprin 75", genericName: "Aspirin (Gastro-resistant)", strength: "75 mg", form: "Tablet", category: "Cardiac & BP", manufacturer: "USV", packSize: "Strip of 14 tablets", status: "in_stock", quantityNote: "Available", prescriptionRequired: true, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-018", name: "Atorva 10", genericName: "Atorvastatin", strength: "10 mg", form: "Tablet", category: "Cardiac & BP", manufacturer: "Zydus", packSize: "Strip of 15 tablets", status: "in_stock", quantityNote: "Available", prescriptionRequired: true, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-019", name: "Amlokind 5", genericName: "Amlodipine", strength: "5 mg", form: "Tablet", category: "Cardiac & BP", manufacturer: "Mankind", packSize: "Strip of 15 tablets", status: "low_stock", quantityNote: "Limited strips left", prescriptionRequired: true, updatedAt: SEEDED_EARLIER, isSample: true },
    { id: "med-020", name: "Montair-LC", genericName: "Montelukast + Levocetirizine", strength: "10 mg / 5 mg", form: "Tablet", category: "Respiratory & Allergy", manufacturer: "Cipla", packSize: "Strip of 15 tablets", status: "in_stock", quantityNote: "Available", prescriptionRequired: true, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-021", name: "Allegra 120", genericName: "Fexofenadine", strength: "120 mg", form: "Tablet", category: "Respiratory & Allergy", manufacturer: "Sanofi", packSize: "Strip of 10 tablets", status: "in_stock", quantityNote: "Non-drowsy allergy relief", prescriptionRequired: false, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-022", name: "Asthalin Inhaler", genericName: "Salbutamol", strength: "100 mcg", form: "Inhaler", category: "Respiratory & Allergy", manufacturer: "Cipla", packSize: "1 MDI (200 doses)", status: "out_of_stock", quantityNote: "Awaiting distributor supply", prescriptionRequired: true, updatedAt: SEEDED_EARLIER, isSample: true },
    { id: "med-023", name: "Ascoril LS Syrup", genericName: "Ambroxol + Levosalbutamol", strength: "30 mg / 1 mg", form: "Syrup", category: "Respiratory & Allergy", manufacturer: "Glenmark", packSize: "100 ml bottle", status: "in_stock", quantityNote: "Available", prescriptionRequired: true, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-024", name: "Shelcal 500", genericName: "Calcium + Vitamin D3", strength: "500 mg / 250 IU", form: "Tablet", category: "Vitamins & Supplements", manufacturer: "Torrent", packSize: "Strip of 15 tablets", status: "in_stock", quantityNote: "OTC supplement", prescriptionRequired: false, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-025", name: "Becosules Capsules", genericName: "B-Complex Forte + Vitamin C", strength: "Standard", form: "Capsule", category: "Vitamins & Supplements", manufacturer: "Pfizer", packSize: "Strip of 20 capsules", status: "in_stock", quantityNote: "OTC available", prescriptionRequired: false, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-026", name: "Limcee 500", genericName: "Ascorbic Acid (Vitamin C)", strength: "500 mg", form: "Chewable Tablet", category: "Vitamins & Supplements", manufacturer: "Abbott", packSize: "Strip of 15 tablets", status: "in_stock", quantityNote: "Orange flavour", prescriptionRequired: false, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-027", name: "Evion 400", genericName: "Vitamin E", strength: "400 mg", form: "Softgel Capsule", category: "Vitamins & Supplements", manufacturer: "Procter & Gamble", packSize: "Strip of 10 capsules", status: "in_stock", quantityNote: "Available", prescriptionRequired: false, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-028", name: "Tenovate Cream", genericName: "Clobetasol Propionate", strength: "0.05% w/w", form: "Cream", category: "Dermatology & Topical", manufacturer: "GSK", packSize: "30 g tube", status: "low_stock", quantityNote: "Limited tubes left", prescriptionRequired: true, updatedAt: SEEDED_EARLIER, isSample: true },
    { id: "med-029", name: "Candid-B Cream", genericName: "Clotrimazole + Beclomethasone", strength: "1% / 0.025%", form: "Cream", category: "Dermatology & Topical", manufacturer: "Glenmark", packSize: "20 g tube", status: "in_stock", quantityNote: "Available", prescriptionRequired: true, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-030", name: "Betadine Solution", genericName: "Povidone-Iodine", strength: "5% w/v", form: "Topical Solution", category: "First Aid & Diagnostics", manufacturer: "Win-Medicare", packSize: "100 ml bottle", status: "in_stock", quantityNote: "OTC antiseptic", prescriptionRequired: false, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-031", name: "Accu-Chek Active Strips", genericName: "Blood Glucose Test Strips", strength: "Compatible", form: "Test Strips", category: "First Aid & Diagnostics", manufacturer: "Roche", packSize: "Box of 50 strips", status: "low_stock", quantityNote: "Confirm batch expiry", prescriptionRequired: false, updatedAt: SEEDED_EARLIER, isSample: true },
    { id: "med-032", name: "Volini Pain Relief Gel", genericName: "Diclofenac + Menthol", strength: "Standard", form: "Gel", category: "First Aid & Diagnostics", manufacturer: "Sun Pharma", packSize: "50 g tube", status: "in_stock", quantityNote: "OTC topical gel", prescriptionRequired: false, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-033", name: "Refresh Tears", genericName: "Carboxymethylcellulose", strength: "0.5% w/v", form: "Eye Drops", category: "Eye & ENT", manufacturer: "Allergan", packSize: "10 ml dropper", status: "in_stock", quantityNote: "Sealed pack available", prescriptionRequired: false, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-034", name: "Otrivin Oxy Fast Relief", genericName: "Oxymetazoline", strength: "0.05% w/v", form: "Nasal Spray", category: "Eye & ENT", manufacturer: "Haleon", packSize: "10 ml bottle", status: "out_of_stock", quantityNote: "Distributor restock expected", prescriptionRequired: false, updatedAt: SEEDED_EARLIER, isSample: true },
    { id: "med-035", name: "Calpol Paediatric Drops", genericName: "Paracetamol Suspension", strength: "100 mg/ml", form: "Oral Drops", category: "Women & Child Care", manufacturer: "GSK", packSize: "15 ml bottle", status: "in_stock", quantityNote: "Available", prescriptionRequired: false, updatedAt: SEEDED_DATE, isSample: true },
    { id: "med-036", name: "Orofer-XT", genericName: "Ferrous Ascorbate + Folic Acid", strength: "100 mg / 1.5 mg", form: "Tablet", category: "Women & Child Care", manufacturer: "Emcure", packSize: "Strip of 10 tablets", status: "in_stock", quantityNote: "Available", prescriptionRequired: true, updatedAt: SEEDED_DATE, isSample: true },
  ],
  uploadHistory: [
    {
      id: "upl-seed-default",
      fileName: "Akash-Medicals-Demo-Stock.xlsx (Seeded default)",
      uploadedAt: SEEDED_DATE,
      totalRows: 36,
      validRows: 36,
      invalidRows: 0,
      mode: "replace",
      summary: "Default illustrative inventory loaded for demonstration.",
      isSeeded: true,
    },
  ],
};
