// Professional invoice/quote PDF generation with pdf-lib.
// German layout: header with logo, addresses, line-item table, VAT breakdown,
// payment + legal footer. Pro builds a ZUGFeRD-style hybrid PDF by embedding
// the EN16931 XML as an attachment.

import {
  PDFDocument,
  StandardFonts,
  rgb,
  PDFFont,
  PDFPage,
  AFRelationship,
} from "pdf-lib";
import type { InvoiceDoc, SellerProfile } from "./types";
import { computeTotals } from "./totals";
import { fmtEur, fmtNum, fmtDate } from "./format";
import { buildUBL } from "./xml";
import { isPro } from "./pro";

// Color identity: warm amber/orange + slate.
const ORANGE = rgb(0.918, 0.451, 0.09); // #ea7317
const SLATE = rgb(0.118, 0.161, 0.231); // #1e293b
const SLATE_LIGHT = rgb(0.392, 0.455, 0.545);
const LINE = rgb(0.886, 0.91, 0.941);
const ZEBRA = rgb(0.976, 0.98, 0.984);

const A4 = { w: 595.28, h: 841.89 };
const M = 50; // page margin

interface Ctx {
  pdf: PDFDocument;
  page: PDFPage;
  font: PDFFont;
  bold: PDFFont;
  y: number;
}

function txt(
  ctx: Ctx,
  s: string,
  x: number,
  y: number,
  size: number,
  opts: { bold?: boolean; color?: any; align?: "left" | "right"; maxW?: number } = {}
) {
  const f = opts.bold ? ctx.bold : ctx.font;
  let str = s ?? "";
  if (opts.maxW) str = ellipsize(str, f, size, opts.maxW);
  let drawX = x;
  if (opts.align === "right") {
    const w = f.widthOfTextAtSize(str, size);
    drawX = x - w;
  }
  ctx.page.drawText(str, {
    x: drawX,
    y,
    size,
    font: f,
    color: opts.color || SLATE,
  });
}

function ellipsize(s: string, f: PDFFont, size: number, maxW: number): string {
  if (f.widthOfTextAtSize(s, size) <= maxW) return s;
  let out = s;
  while (out.length > 1 && f.widthOfTextAtSize(out + "…", size) > maxW) {
    out = out.slice(0, -1);
  }
  return out + "…";
}

function wrap(s: string, f: PDFFont, size: number, maxW: number): string[] {
  const words = (s || "").split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (f.widthOfTextAtSize(test, size) > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

export interface PdfOptions {
  embedXml?: boolean; // ZUGFeRD-style hybrid (Pro)
}

export async function buildInvoicePdf(
  doc: InvoiceDoc,
  seller: SellerProfile,
  opts: PdfOptions = {}
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${labelKind(doc)} ${doc.number}`);
  pdf.setProducer("Rechnungsfuchs");
  pdf.setCreator("Rechnungsfuchs");

  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([A4.w, A4.h]);
  const ctx: Ctx = { pdf, page, font, bold, y: A4.h - M };
  const t = computeTotals(doc);
  const pro = isPro();

  // ---- Header band ------------------------------------------------------
  let headerLeft = M;
  if (pro && seller.logoDataUrl) {
    try {
      const img = await embedLogo(pdf, seller.logoDataUrl);
      if (img) {
        const maxH = 46;
        const scale = Math.min(maxH / img.height, 150 / img.width);
        page.drawImage(img, {
          x: M,
          y: A4.h - M - img.height * scale,
          width: img.width * scale,
          height: img.height * scale,
        });
        headerLeft = M;
      }
    } catch {
      /* ignore logo errors */
    }
  } else {
    txt(ctx, seller.name || "Ihr Unternehmen", M, A4.h - M - 4, 18, {
      bold: true,
      color: ORANGE,
    });
  }

  // Document title block (right)
  const titleY = A4.h - M;
  txt(ctx, labelKind(doc).toUpperCase(), A4.w - M, titleY, 22, {
    bold: true,
    color: SLATE,
    align: "right",
  });
  txt(ctx, `Nr. ${doc.number}`, A4.w - M, titleY - 20, 11, {
    color: SLATE_LIGHT,
    align: "right",
  });

  ctx.y = A4.h - M - 64;
  page.drawRectangle({
    x: M,
    y: ctx.y,
    width: A4.w - 2 * M,
    height: 3,
    color: ORANGE,
  });
  ctx.y -= 24;

  // ---- Sender small line + addresses -----------------------------------
  const senderLine = [
    seller.name,
    seller.addressLine,
    `${seller.zip} ${seller.city}`.trim(),
  ]
    .filter(Boolean)
    .join(" · ");
  txt(ctx, senderLine, M, ctx.y + 4, 7.5, { color: SLATE_LIGHT });
  ctx.y -= 6;

  // Customer address (left)
  const custTop = ctx.y;
  let cy = custTop;
  const custLines = [
    doc.customer.name,
    doc.customer.contact,
    doc.customer.addressLine,
    `${doc.customer.zip} ${doc.customer.city}`.trim(),
    doc.customer.country && doc.customer.country !== "DE"
      ? doc.customer.country
      : "",
  ].filter(Boolean);
  for (const l of custLines) {
    txt(ctx, l, M, cy, 10.5, { color: SLATE });
    cy -= 14;
  }

  // Meta box (right)
  const lang = "de";
  const meta: [string, string][] = [];
  meta.push([`${labelKind(doc)}sdatum`, fmtDate(doc.issueDate, lang)]);
  if (doc.serviceDate)
    meta.push(["Leistungsdatum", fmtDate(doc.serviceDate, lang)]);
  if (doc.kind === "invoice" && doc.dueDate)
    meta.push(["Fällig am", fmtDate(doc.dueDate, lang)]);
  if (doc.kind === "quote" && doc.validUntil)
    meta.push(["Gültig bis", fmtDate(doc.validUntil, lang)]);
  if (doc.customer.vatId) meta.push(["USt-IdNr. Kunde", doc.customer.vatId]);

  let my = custTop;
  const metaLabelX = A4.w - M - 200;
  const metaValX = A4.w - M;
  for (const [k, v] of meta) {
    txt(ctx, k, metaLabelX, my, 9.5, { color: SLATE_LIGHT });
    txt(ctx, v, metaValX, my, 9.5, { bold: true, align: "right" });
    my -= 15;
  }

  ctx.y = Math.min(cy, my) - 14;

  // Intro note
  if (doc.note && !doc.kleinunternehmer) {
    for (const line of wrap(doc.note, font, 10, A4.w - 2 * M)) {
      txt(ctx, line, M, ctx.y, 10, { color: SLATE });
      ctx.y -= 14;
    }
    ctx.y -= 6;
  }

  // ---- Line item table --------------------------------------------------
  const cols = {
    pos: M,
    desc: M + 28,
    qty: A4.w - M - 250,
    unit: A4.w - M - 195,
    price: A4.w - M - 110,
    sum: A4.w - M,
  };

  const drawTableHead = () => {
    page.drawRectangle({
      x: M,
      y: ctx.y - 6,
      width: A4.w - 2 * M,
      height: 22,
      color: SLATE,
    });
    const hy = ctx.y;
    const white = rgb(1, 1, 1);
    txt(ctx, "Pos", cols.pos + 2, hy, 9, { bold: true, color: white });
    txt(ctx, "Beschreibung", cols.desc, hy, 9, { bold: true, color: white });
    txt(ctx, "Menge", cols.qty + 40, hy, 9, {
      bold: true,
      color: white,
      align: "right",
    });
    txt(ctx, "Einheit", cols.unit + 40, hy, 9, {
      bold: true,
      color: white,
      align: "right",
    });
    txt(ctx, "Einzel €", cols.price + 50, hy, 9, {
      bold: true,
      color: white,
      align: "right",
    });
    txt(ctx, "Gesamt €", cols.sum, hy, 9, {
      bold: true,
      color: white,
      align: "right",
    });
    ctx.y -= 28;
  };

  const ensureSpace = (need: number) => {
    if (ctx.y - need < M + 140) {
      page = pdf.addPage([A4.w, A4.h]);
      ctx.page = page;
      ctx.y = A4.h - M;
      drawTableHead();
    }
  };

  drawTableHead();

  doc.items.forEach((it, i) => {
    const descLines = wrap(it.description || "—", font, 9.5, cols.qty - cols.desc - 10);
    const rowH = Math.max(20, descLines.length * 12 + 8);
    ensureSpace(rowH);
    if (i % 2 === 1) {
      page.drawRectangle({
        x: M,
        y: ctx.y - rowH + 14,
        width: A4.w - 2 * M,
        height: rowH,
        color: ZEBRA,
      });
    }
    const net = t.lineNets[i] ?? 0;
    const rate = doc.kleinunternehmer ? 0 : it.vatRate;
    txt(ctx, String(i + 1), cols.pos + 2, ctx.y, 9.5, { color: SLATE_LIGHT });
    descLines.forEach((dl, di) => {
      txt(ctx, dl, cols.desc, ctx.y - di * 12, 9.5, { color: SLATE });
    });
    // VAT note per line
    if (!doc.kleinunternehmer) {
      txt(ctx, `inkl. ${fmtNum(rate)} % USt`, cols.desc, ctx.y - descLines.length * 12, 7.5, {
        color: SLATE_LIGHT,
      });
    }
    txt(ctx, fmtNum(it.quantity), cols.qty + 40, ctx.y, 9.5, { align: "right" });
    txt(ctx, it.unit || "Stk", cols.unit + 40, ctx.y, 9.5, {
      align: "right",
      color: SLATE_LIGHT,
    });
    txt(ctx, fmtNum(it.unitPrice), cols.price + 50, ctx.y, 9.5, { align: "right" });
    txt(ctx, fmtNum(net), cols.sum, ctx.y, 9.5, { align: "right", bold: true });
    ctx.y -= rowH;
  });

  page.drawLine({
    start: { x: M, y: ctx.y + 8 },
    end: { x: A4.w - M, y: ctx.y + 8 },
    thickness: 1,
    color: LINE,
  });
  ctx.y -= 8;

  // ---- Totals block (right) --------------------------------------------
  ensureSpace(120);
  const totX = A4.w - M;
  const totLabelX = A4.w - M - 230;
  const row = (label: string, val: string, b = false, big = false) => {
    txt(ctx, label, totLabelX, ctx.y, big ? 11 : 9.5, {
      bold: b,
      color: b ? SLATE : SLATE_LIGHT,
    });
    txt(ctx, val, totX, ctx.y, big ? 11 : 9.5, { bold: b, align: "right" });
    ctx.y -= big ? 18 : 15;
  };

  row("Nettobetrag", fmtEur(t.net), false);
  if (!doc.kleinunternehmer) {
    for (const b of t.vatBuckets) {
      row(`zzgl. ${fmtNum(b.rate)} % USt (auf ${fmtEur(b.net)})`, fmtEur(b.vat));
    }
  }
  ctx.y -= 2;
  page.drawRectangle({
    x: totLabelX - 10,
    y: ctx.y - 4,
    width: totX - totLabelX + 10,
    height: 24,
    color: rgb(1, 0.953, 0.91), // light amber
  });
  ctx.y += 4;
  row(
    doc.kind === "quote" ? "Angebotssumme" : "Gesamtbetrag",
    fmtEur(t.gross),
    true,
    true
  );
  ctx.y -= 12;

  // ---- Kleinunternehmer legal note --------------------------------------
  if (doc.kleinunternehmer) {
    ensureSpace(40);
    for (const line of wrap(
      "Gemäß § 19 UStG wird keine Umsatzsteuer berechnet (Kleinunternehmerregelung).",
      font,
      9,
      A4.w - 2 * M
    )) {
      txt(ctx, line, M, ctx.y, 9, { color: SLATE_LIGHT });
      ctx.y -= 12;
    }
    ctx.y -= 6;
  }

  // ---- Payment terms ----------------------------------------------------
  ensureSpace(80);
  const terms =
    doc.kind === "quote"
      ? doc.note ||
        "Dieses Angebot ist freibleibend. Wir freuen uns auf Ihren Auftrag."
      : doc.paymentTerms || seller.defaultPaymentTerms;
  if (terms) {
    txt(ctx, doc.kind === "quote" ? "Hinweis" : "Zahlungsbedingungen", M, ctx.y, 9, {
      bold: true,
      color: SLATE,
    });
    ctx.y -= 13;
    for (const line of wrap(terms, font, 9, A4.w - 2 * M)) {
      txt(ctx, line, M, ctx.y, 9, { color: SLATE_LIGHT });
      ctx.y -= 12;
    }
    ctx.y -= 4;
  }

  // ---- Footer (bank + legal) -------------------------------------------
  drawFooter(ctx, seller, pro);

  // ---- ZUGFeRD-style embedding (Pro) -----------------------------------
  if (opts.embedXml && pro) {
    const xml = buildUBL(doc, seller);
    const bytes = new TextEncoder().encode(xml);
    await pdf.attach(bytes, "xrechnung.xml", {
      mimeType: "application/xml",
      description: "EN16931 / XRechnung e-invoice (Rechnungsfuchs)",
      creationDate: new Date(),
      modificationDate: new Date(),
      afRelationship: AFRelationship.Alternative,
    });
  }

  return pdf.save();
}

function drawFooter(ctx: Ctx, seller: SellerProfile, pro: boolean) {
  const { page } = ctx;
  const fy = M + 56;
  page.drawLine({
    start: { x: M, y: fy + 8 },
    end: { x: A4.w - M, y: fy + 8 },
    thickness: 0.5,
    color: LINE,
  });
  const colW = (A4.w - 2 * M) / 3;
  const c1: string[] = [seller.name, seller.addressLine, `${seller.zip} ${seller.city}`].filter(Boolean);
  const c2: string[] = [];
  if (seller.email) c2.push(seller.email);
  if (seller.phone) c2.push(seller.phone);
  if (seller.website) c2.push(seller.website);
  if (seller.vatId) c2.push("USt-IdNr.: " + seller.vatId);
  if (seller.taxNumber) c2.push("Steuernr.: " + seller.taxNumber);
  const c3: string[] = [];
  if (seller.bankName) c3.push(seller.bankName);
  if (seller.iban) c3.push("IBAN: " + seller.iban);
  if (seller.bic) c3.push("BIC: " + seller.bic);

  const drawCol = (lines: string[], x: number) => {
    let y = fy;
    for (const l of lines.slice(0, 5)) {
      txt(ctx, l, x, y, 7.5, { color: SLATE_LIGHT, maxW: colW - 8 });
      y -= 10;
    }
  };
  drawCol(c1, M);
  drawCol(c2, M + colW);
  drawCol(c3, M + 2 * colW);

  if (!pro) {
    txt(ctx, "Erstellt mit Rechnungsfuchs — rechnungsfuchs.app", A4.w / 2, M - 6, 7, {
      color: rgb(0.7, 0.74, 0.79),
      align: "left",
    });
    // center it
    const s = "Erstellt mit Rechnungsfuchs — rechnungsfuchs.app";
    const w = ctx.font.widthOfTextAtSize(s, 7);
    page.drawText(s, {
      x: A4.w / 2 - w / 2,
      y: M - 6,
      size: 7,
      font: ctx.font,
      color: rgb(0.7, 0.74, 0.79),
    });
  }
}

async function embedLogo(pdf: PDFDocument, dataUrl: string) {
  if (dataUrl.startsWith("data:image/png")) {
    return pdf.embedPng(dataUrl);
  }
  if (dataUrl.startsWith("data:image/jpeg") || dataUrl.startsWith("data:image/jpg")) {
    return pdf.embedJpg(dataUrl);
  }
  // SVG / other not directly embeddable by pdf-lib
  return null;
}

function labelKind(doc: InvoiceDoc): string {
  return doc.kind === "quote" ? "Angebot" : "Rechnung";
}

export function triggerDownload(bytes: Uint8Array | string, filename: string, mime: string) {
  const blob =
    typeof bytes === "string"
      ? new Blob([bytes], { type: mime })
      : new Blob([bytes], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
