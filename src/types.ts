// Core domain types for Rechnungsfuchs.

export type VatRate = 0 | 7 | 19;

export type DocKind = "invoice" | "quote";

export interface SellerProfile {
  name: string;
  addressLine: string;
  zip: string;
  city: string;
  country: string; // ISO code, e.g. "DE"
  email: string;
  phone: string;
  website: string;
  taxNumber: string; // Steuernummer
  vatId: string; // USt-IdNr (BT-31)
  iban: string;
  bic: string;
  bankName: string;
  logoDataUrl: string; // base64 data URL (Pro feature for PDF)
  // §19 UStG Kleinunternehmer
  kleinunternehmer: boolean;
  // Free text default for payment terms
  defaultPaymentTerms: string;
}

export interface Customer {
  id: string;
  name: string;
  contact: string; // contact person (optional)
  addressLine: string;
  zip: string;
  city: string;
  country: string;
  email: string;
  vatId: string; // buyer VAT id (BT-48), optional
}

export interface CatalogItem {
  id: string;
  description: string;
  unit: string;
  unitPrice: number;
  vatRate: VatRate;
}

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  vatRate: VatRate;
}

export interface InvoiceDoc {
  id: string;
  kind: DocKind;
  number: string;
  // dates as ISO yyyy-mm-dd
  issueDate: string;
  serviceDate: string; // Leistungsdatum
  dueDate: string; // Fälligkeitsdatum (invoice)
  validUntil: string; // Gültig bis (quote)
  // snapshot of customer (so history stays stable if customer edited later)
  customer: Customer;
  items: LineItem[];
  paymentTerms: string;
  note: string; // free intro / closing note
  kleinunternehmer: boolean; // snapshot of §19 mode at creation
  currency: string; // EUR
  createdAt: number;
  updatedAt: number;
}

export interface AppData {
  seller: SellerProfile;
  customers: Customer[];
  catalog: CatalogItem[];
  documents: InvoiceDoc[];
  nextInvoiceNo: number;
  nextQuoteNo: number;
  invoicePrefix: string;
  quotePrefix: string;
  settings: {
    theme: "light" | "dark" | "system";
    lang: "de" | "en";
  };
}

// Computed totals
export interface VatBucket {
  rate: VatRate;
  net: number;
  vat: number;
}

export interface Totals {
  lineNets: number[]; // net per line (aligned to items)
  net: number;
  vatBuckets: VatBucket[];
  vatTotal: number;
  gross: number;
}
