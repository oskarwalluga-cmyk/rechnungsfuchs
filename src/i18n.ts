// Tiny i18n. German is the default; English is a toggle.

import { load, save } from "./store";

type Dict = Record<string, string>;

const de: Dict = {
  "app.tagline": "Rechnungen & E-Rechnungen — komplett lokal, DSGVO-sicher, ohne Cloud.",
  "nav.editor": "Editor",
  "nav.history": "Verlauf",
  "nav.clients": "Kunden",
  "nav.catalog": "Katalog",
  "nav.profile": "Mein Profil",
  "nav.data": "Daten & Datenschutz",
  "doc.invoice": "Rechnung",
  "doc.quote": "Angebot",
  "btn.newInvoice": "Neue Rechnung",
  "btn.newQuote": "Neues Angebot",
  "btn.pdf": "PDF herunterladen",
  "btn.xml": "E-Rechnung (XML)",
  "btn.zugferd": "ZUGFeRD-PDF (Pro)",
  "btn.datev": "DATEV/CSV (Pro)",
  "btn.save": "Speichern",
  "btn.duplicate": "Duplizieren",
  "btn.convert": "In Rechnung umwandeln",
  "btn.delete": "Löschen",
  "btn.addItem": "Position hinzufügen",
  "label.upgrade": "Pro freischalten",
  "privacy.badge": "100 % lokal — keine Cloud, kein Konto",
  "footer.made": "Erstellt mit Rechnungsfuchs",
  "footer.by": "Made by Oskar Walluga",
};

const en: Dict = {
  "app.tagline": "Invoices & e-invoices — fully local, GDPR-safe, no cloud.",
  "nav.editor": "Editor",
  "nav.history": "History",
  "nav.clients": "Clients",
  "nav.catalog": "Catalog",
  "nav.profile": "My profile",
  "nav.data": "Data & privacy",
  "doc.invoice": "Invoice",
  "doc.quote": "Quote",
  "btn.newInvoice": "New invoice",
  "btn.newQuote": "New quote",
  "btn.pdf": "Download PDF",
  "btn.xml": "E-invoice (XML)",
  "btn.zugferd": "ZUGFeRD PDF (Pro)",
  "btn.datev": "DATEV/CSV (Pro)",
  "btn.save": "Save",
  "btn.duplicate": "Duplicate",
  "btn.convert": "Convert to invoice",
  "btn.delete": "Delete",
  "btn.addItem": "Add line item",
  "label.upgrade": "Unlock Pro",
  "privacy.badge": "100% local — no cloud, no account",
  "footer.made": "Created with Rechnungsfuchs",
  "footer.by": "Made by Oskar Walluga",
};

const dicts: Record<string, Dict> = { de, en };

export function lang(): "de" | "en" {
  return load().settings.lang || "de";
}

export function setLang(l: "de" | "en"): void {
  const d = load();
  d.settings.lang = l;
  save(d);
}

export function t(key: string): string {
  const l = lang();
  return dicts[l]?.[key] ?? de[key] ?? key;
}
