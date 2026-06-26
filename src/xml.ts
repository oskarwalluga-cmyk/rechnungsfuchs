// EN16931 / XRechnung XML generation (UBL 2.1 Invoice syntax).
//
// Hand-built template string — no heavy dependencies. Produces a structured
// e-invoice carrying the core business terms required by EN16931:
//   BT-1 invoice number, BT-2 issue date, BT-9 due date, BT-3 type code,
//   BT-5 currency, seller/buyer postal + tax registration, line items
//   (BT-126..), VAT breakdown (BG-23) and document totals (BG-22).
//
// The CustomizationID targets the German XRechnung CIUS so the output is
// recognised by German receiving systems / validators.

import type { InvoiceDoc, SellerProfile } from "./types";
import { computeTotals } from "./totals";
import { round2 } from "./format";

function esc(s: string): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function n2(n: number): string {
  return round2(n || 0).toFixed(2);
}

// UNTDID 1001 type codes: 380 = commercial invoice. For quotes we still emit
// a syntactically valid UBL Invoice but mark it as a proforma (325).
function typeCode(doc: InvoiceDoc): string {
  return doc.kind === "quote" ? "325" : "380";
}

// UNCL5305 VAT category: S = standard rate, Z = zero rated, E = exempt (§19).
function categoryFor(doc: InvoiceDoc, rate: number): string {
  if (doc.kleinunternehmer) return "E";
  if (rate === 0) return "Z";
  return "S";
}

export function buildUBL(doc: InvoiceDoc, seller: SellerProfile): string {
  const t = computeTotals(doc);
  const cur = doc.currency || "EUR";

  const lines = doc.items
    .map((it, i) => {
      const net = t.lineNets[i] ?? 0;
      const rate = doc.kleinunternehmer ? 0 : it.vatRate;
      const cat = categoryFor(doc, rate);
      return `  <cac:InvoiceLine>
    <cbc:ID>${i + 1}</cbc:ID>
    <cbc:InvoicedQuantity unitCode="${esc(unitCode(it.unit))}">${n2(
        it.quantity
      )}</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="${cur}">${n2(net)}</cbc:LineExtensionAmount>
    <cac:Item>
      <cbc:Name>${esc(it.description || "Position")}</cbc:Name>
      <cac:ClassifiedTaxCategory>
        <cbc:ID>${cat}</cbc:ID>
        <cbc:Percent>${n2(rate)}</cbc:Percent>
        <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
      </cac:ClassifiedTaxCategory>
    </cac:Item>
    <cac:Price>
      <cbc:PriceAmount currencyID="${cur}">${n2(it.unitPrice)}</cbc:PriceAmount>
    </cac:Price>
  </cac:InvoiceLine>`;
    })
    .join("\n");

  const taxSubtotals = t.vatBuckets
    .map((b) => {
      const cat = categoryFor(doc, b.rate);
      const reason = doc.kleinunternehmer
        ? `      <cbc:TaxExemptionReason>Steuerbefreit nach §19 UStG (Kleinunternehmer)</cbc:TaxExemptionReason>`
        : "";
      return `    <cac:TaxSubtotal>
      <cbc:TaxableAmount currencyID="${cur}">${n2(b.net)}</cbc:TaxableAmount>
      <cbc:TaxAmount currencyID="${cur}">${n2(b.vat)}</cbc:TaxAmount>
      <cac:TaxCategory>
        <cbc:ID>${cat}</cbc:ID>
        <cbc:Percent>${n2(b.rate)}</cbc:Percent>
${reason}
        <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
      </cac:TaxCategory>
    </cac:TaxSubtotal>`;
    })
    .join("\n");

  const sellerTaxScheme = seller.vatId
    ? `      <cac:PartyTaxScheme>
        <cbc:CompanyID>${esc(seller.vatId)}</cbc:CompanyID>
        <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
      </cac:PartyTaxScheme>`
    : "";

  const buyerTaxScheme = doc.customer.vatId
    ? `      <cac:PartyTaxScheme>
        <cbc:CompanyID>${esc(doc.customer.vatId)}</cbc:CompanyID>
        <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
      </cac:PartyTaxScheme>`
    : "";

  const payment =
    seller.iban && !doc.kleinunternehmer
      ? `  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>58</cbc:PaymentMeansCode>
    <cac:PayeeFinancialAccount>
      <cbc:ID>${esc(seller.iban)}</cbc:ID>
      <cbc:Name>${esc(seller.name)}</cbc:Name>
      ${seller.bic ? `<cac:FinancialInstitutionBranch><cbc:ID>${esc(seller.bic)}</cbc:ID></cac:FinancialInstitutionBranch>` : ""}
    </cac:PayeeFinancialAccount>
  </cac:PaymentMeans>`
      : seller.iban
      ? `  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>58</cbc:PaymentMeansCode>
    <cac:PayeeFinancialAccount>
      <cbc:ID>${esc(seller.iban)}</cbc:ID>
      <cbc:Name>${esc(seller.name)}</cbc:Name>
    </cac:PayeeFinancialAccount>
  </cac:PaymentMeans>`
      : "";

  const note = doc.kleinunternehmer
    ? "Gemäß §19 UStG wird keine Umsatzsteuer berechnet."
    : doc.note || "";

  const dueOrValid = doc.kind === "quote" ? doc.validUntil : doc.dueDate;

  return `<?xml version="1.0" encoding="UTF-8"?>
<ubl:Invoice xmlns:ubl="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
  xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
  xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0</cbc:CustomizationID>
  <cbc:ProfileID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</cbc:ProfileID>
  <cbc:ID>${esc(doc.number)}</cbc:ID>
  <cbc:IssueDate>${esc(doc.issueDate)}</cbc:IssueDate>
  ${dueOrValid ? `<cbc:DueDate>${esc(dueOrValid)}</cbc:DueDate>` : ""}
  <cbc:InvoiceTypeCode>${typeCode(doc)}</cbc:InvoiceTypeCode>
  ${note ? `<cbc:Note>${esc(note)}</cbc:Note>` : ""}
  <cbc:DocumentCurrencyCode>${cur}</cbc:DocumentCurrencyCode>
  ${doc.serviceDate ? `<cac:InvoicePeriod><cbc:EndDate>${esc(doc.serviceDate)}</cbc:EndDate></cac:InvoicePeriod>` : ""}
  <cac:AccountingSupplierParty>
    <cac:Party>
      <cac:PostalAddress>
        <cbc:StreetName>${esc(seller.addressLine)}</cbc:StreetName>
        <cbc:CityName>${esc(seller.city)}</cbc:CityName>
        <cbc:PostalZone>${esc(seller.zip)}</cbc:PostalZone>
        <cac:Country><cbc:IdentificationCode>${esc(seller.country || "DE")}</cbc:IdentificationCode></cac:Country>
      </cac:PostalAddress>
${sellerTaxScheme}
      <cac:PartyLegalEntity>
        <cbc:RegistrationName>${esc(seller.name)}</cbc:RegistrationName>
        ${seller.taxNumber ? `<cbc:CompanyID>${esc(seller.taxNumber)}</cbc:CompanyID>` : ""}
      </cac:PartyLegalEntity>
      <cac:Contact>
        <cbc:ElectronicMail>${esc(seller.email)}</cbc:ElectronicMail>
        ${seller.phone ? `<cbc:Telephone>${esc(seller.phone)}</cbc:Telephone>` : ""}
      </cac:Contact>
    </cac:Party>
  </cac:AccountingSupplierParty>
  <cac:AccountingCustomerParty>
    <cac:Party>
      <cac:PostalAddress>
        <cbc:StreetName>${esc(doc.customer.addressLine)}</cbc:StreetName>
        <cbc:CityName>${esc(doc.customer.city)}</cbc:CityName>
        <cbc:PostalZone>${esc(doc.customer.zip)}</cbc:PostalZone>
        <cac:Country><cbc:IdentificationCode>${esc(doc.customer.country || "DE")}</cbc:IdentificationCode></cac:Country>
      </cac:PostalAddress>
${buyerTaxScheme}
      <cac:PartyLegalEntity>
        <cbc:RegistrationName>${esc(doc.customer.name)}</cbc:RegistrationName>
      </cac:PartyLegalEntity>
      ${doc.customer.email ? `<cac:Contact><cbc:ElectronicMail>${esc(doc.customer.email)}</cbc:ElectronicMail></cac:Contact>` : ""}
    </cac:Party>
  </cac:AccountingCustomerParty>
${payment}
  <cac:TaxTotal>
    <cbc:TaxAmount currencyID="${cur}">${n2(t.vatTotal)}</cbc:TaxAmount>
${taxSubtotals}
  </cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="${cur}">${n2(t.net)}</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="${cur}">${n2(t.net)}</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="${cur}">${n2(t.gross)}</cbc:TaxInclusiveAmount>
    <cbc:PayableAmount currencyID="${cur}">${n2(t.gross)}</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
${lines}
</ubl:Invoice>
`;
}

// UN/ECE Recommendation 20 unit codes (subset). Falls back to C62 (piece).
function unitCode(unit: string): string {
  const u = (unit || "").trim().toLowerCase();
  const map: Record<string, string> = {
    stk: "C62",
    stück: "C62",
    stueck: "C62",
    stunde: "HUR",
    stunden: "HUR",
    std: "HUR",
    h: "HUR",
    tag: "DAY",
    tage: "DAY",
    kg: "KGM",
    g: "GRM",
    m: "MTR",
    "m²": "MTK",
    qm: "MTK",
    l: "LTR",
    pauschal: "C62",
    "": "C62",
  };
  return map[u] || "C62";
}
