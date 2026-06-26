// Totals engine: net per line, VAT breakdown per rate, gross.
// In Kleinunternehmer mode all VAT is forced to 0.

import type { InvoiceDoc, Totals, VatBucket, VatRate } from "./types";
import { round2 } from "./format";

export function computeTotals(doc: InvoiceDoc): Totals {
  const lineNets: number[] = [];
  const buckets = new Map<VatRate, VatBucket>();

  for (const it of doc.items) {
    const net = round2((it.quantity || 0) * (it.unitPrice || 0));
    lineNets.push(net);
    const rate: VatRate = doc.kleinunternehmer ? 0 : it.vatRate;
    const b = buckets.get(rate) || { rate, net: 0, vat: 0 };
    b.net = round2(b.net + net);
    buckets.set(rate, b);
  }

  // VAT per bucket computed on the bucket net (standard EN16931 approach)
  let vatTotal = 0;
  for (const b of buckets.values()) {
    b.vat = round2((b.net * b.rate) / 100);
    vatTotal = round2(vatTotal + b.vat);
  }

  const net = round2(lineNets.reduce((a, b) => a + b, 0));
  const gross = round2(net + vatTotal);

  const vatBuckets = [...buckets.values()].sort((a, b) => a.rate - b.rate);

  return { lineNets, net, vatBuckets, vatTotal, gross };
}
