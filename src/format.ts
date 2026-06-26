// German-first number, currency and date formatting helpers.

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

const deNumber = new Intl.NumberFormat("de-DE", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const deCurrency = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
});

/** 1234.56 -> "1.234,56" */
export function fmtNum(n: number): string {
  return deNumber.format(round2(n || 0));
}

/** 1234.56 -> "1.234,56 €" */
export function fmtEur(n: number): string {
  return deCurrency.format(round2(n || 0));
}

/** Parse a German or plain decimal input ("1.234,56" or "1234.56") */
export function parseNum(s: string): number {
  if (typeof s === "number") return s;
  if (!s) return 0;
  let v = String(s).trim().replace(/\s|€/g, "");
  if (v.includes(",") && v.includes(".")) {
    // assume "." thousands, "," decimal
    v = v.replace(/\./g, "").replace(",", ".");
  } else if (v.includes(",")) {
    v = v.replace(",", ".");
  }
  const n = parseFloat(v);
  return isNaN(n) ? 0 : n;
}

/** ISO yyyy-mm-dd -> "dd.mm.yyyy" */
export function fmtDate(iso: string, lang: "de" | "en" = "de"): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return lang === "de" ? `${d}.${m}.${y}` : `${y}-${m}-${d}`;
}

export function todayISO(): string {
  const d = new Date();
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60000);
  return local.toISOString().slice(0, 10);
}

export function addDaysISO(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + days);
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60000);
  return local.toISOString().slice(0, 10);
}

export function uid(): string {
  return (
    Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  );
}
