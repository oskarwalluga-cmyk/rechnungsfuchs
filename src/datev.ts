// DATEV-flavoured CSV export (Pro). Produces a semicolon-separated booking
// list compatible with German bookkeeping import workflows (DATEV-Format
// "Buchungsstapel"-style columns, simplified). Also a plain CSV of the
// document list for spreadsheets.

import type { AppData, InvoiceDoc, SellerProfile } from "./types";
import { computeTotals } from "./totals";
import { fmtDate } from "./format";

function csvCell(v: string | number): string {
  const s = String(v ?? "");
  if (/[";\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function num(n: number): string {
  // DATEV expects comma decimal
  return (Math.round((n + Number.EPSILON) * 100) / 100).toFixed(2).replace(".", ",");
}

/** One booking row per VAT bucket per invoice (revenue split by rate). */
export function buildDatevCsv(data: AppData, onlyInvoices = true): string {
  const header = [
    "Belegdatum",
    "Belegnummer",
    "Kunde",
    "Umsatz (Brutto)",
    "Netto",
    "USt-Satz",
    "USt-Betrag",
    "Konto (Erlöse)",
    "Gegenkonto",
    "Buchungstext",
  ];
  const rows: string[] = [header.map(csvCell).join(";")];

  const docs = data.documents.filter((d) =>
    onlyInvoices ? d.kind === "invoice" : true
  );

  for (const doc of docs) {
    const t = computeTotals(doc);
    for (const b of t.vatBuckets) {
      const gross = b.net + b.vat;
      // Conventional SKR03/04 revenue accounts by rate.
      const erloes =
        b.rate === 19 ? "8400" : b.rate === 7 ? "8300" : "8200";
      rows.push(
        [
          fmtDate(doc.issueDate, "de"),
          doc.number,
          doc.customer.name,
          num(gross),
          num(b.net),
          (doc.kleinunternehmer ? "§19" : b.rate + "%"),
          num(b.vat),
          erloes,
          "10000", // Debitor placeholder
          `${doc.kind === "quote" ? "Angebot" : "Rechnung"} ${doc.number}`,
        ]
          .map(csvCell)
          .join(";")
      );
    }
  }
  // BOM for Excel/DATEV German locale
  return "﻿" + rows.join("\r\n");
}
