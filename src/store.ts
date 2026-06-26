// localStorage-backed app state. Everything stays on-device.

import type { AppData, SellerProfile } from "./types";
import { uid } from "./format";

const KEY = "rechnungsfuchs.data.v1";

function emptySeller(): SellerProfile {
  return {
    name: "",
    addressLine: "",
    zip: "",
    city: "",
    country: "DE",
    email: "",
    phone: "",
    website: "",
    taxNumber: "",
    vatId: "",
    iban: "",
    bic: "",
    bankName: "",
    logoDataUrl: "",
    kleinunternehmer: false,
    defaultPaymentTerms:
      "Zahlbar innerhalb von 14 Tagen ohne Abzug auf das unten genannte Konto.",
  };
}

export function defaultData(): AppData {
  return {
    seller: emptySeller(),
    customers: [],
    catalog: [],
    documents: [],
    nextInvoiceNo: 1,
    nextQuoteNo: 1,
    invoicePrefix: "RE-2026-",
    quotePrefix: "AN-2026-",
    settings: { theme: "system", lang: "de" },
  };
}

let cache: AppData | null = null;

export function load(): AppData {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppData;
      cache = { ...defaultData(), ...parsed };
      // Ensure nested defaults exist
      cache.seller = { ...emptySeller(), ...(parsed.seller || {}) };
      cache.settings = { ...defaultData().settings, ...(parsed.settings || {}) };
      return cache;
    }
  } catch (e) {
    console.warn("Konnte gespeicherte Daten nicht laden:", e);
  }
  cache = defaultData();
  return cache;
}

export function save(data: AppData): void {
  cache = data;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch (e) {
    console.error("Speichern fehlgeschlagen (Speicher voll?):", e);
    alert(
      "Daten konnten nicht gespeichert werden. Eventuell ist der lokale Speicher voll."
    );
  }
}

export function update(mut: (d: AppData) => void): AppData {
  const d = load();
  mut(d);
  d.seller && (d.seller = d.seller);
  save(d);
  return d;
}

/** Reserve and return the next document number, incrementing the counter. */
export function takeNextNumber(kind: "invoice" | "quote"): string {
  const d = load();
  if (kind === "invoice") {
    const n = d.invoicePrefix + String(d.nextInvoiceNo).padStart(3, "0");
    d.nextInvoiceNo += 1;
    save(d);
    return n;
  } else {
    const n = d.quotePrefix + String(d.nextQuoteNo).padStart(3, "0");
    d.nextQuoteNo += 1;
    save(d);
    return n;
  }
}

/** Peek the next number without consuming it. */
export function peekNextNumber(kind: "invoice" | "quote"): string {
  const d = load();
  return kind === "invoice"
    ? d.invoicePrefix + String(d.nextInvoiceNo).padStart(3, "0")
    : d.quotePrefix + String(d.nextQuoteNo).padStart(3, "0");
}

export function exportJSON(): string {
  return JSON.stringify(load(), null, 2);
}

export function importJSON(text: string): { ok: boolean; error?: string } {
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object")
      return { ok: false, error: "Ungültiges Format." };
    const merged: AppData = { ...defaultData(), ...parsed };
    merged.seller = { ...emptySeller(), ...(parsed.seller || {}) };
    merged.settings = { ...defaultData().settings, ...(parsed.settings || {}) };
    save(merged);
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message || "Konnte JSON nicht lesen." };
  }
}

export function wipeAll(): void {
  localStorage.removeItem(KEY);
  cache = null;
}

export { uid };
