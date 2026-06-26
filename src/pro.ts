// License gating for Rechnungsfuchs Pro.
//
// Free tier: unlimited invoices, PDF export, plain XML (XRechnung/UBL) export.
// Pro tier:  ZUGFeRD-style hybrid PDF (XML embedded in PDF), DATEV/CSV export,
//            logo + custom branding in the PDF, and removal of the small
//            "erstellt mit Rechnungsfuchs" footer line.
//
// License keys are validated locally for format, then (in production) verified
// against a license API. The integration point is documented below so it can
// be wired to Gumroad or Lemon Squeezy without touching the rest of the app.

const LICENSE_KEY = "rechnungsfuchs.license.v1";

export interface LicenseState {
  key: string;
  activatedAt: number;
  // In production this would also store the verified email / order id.
}

/** True when a valid Pro license is stored locally. */
export function isPro(): boolean {
  try {
    const raw = localStorage.getItem(LICENSE_KEY);
    if (!raw) return false;
    const st = JSON.parse(raw) as LicenseState;
    return !!st && isValidFormat(st.key);
  } catch {
    return false;
  }
}

export function getLicense(): LicenseState | null {
  try {
    const raw = localStorage.getItem(LICENSE_KEY);
    return raw ? (JSON.parse(raw) as LicenseState) : null;
  } catch {
    return null;
  }
}

/**
 * Accepts keys shaped like XXXX-XXXX-XXXX-XXXX (Gumroad/Lemon Squeezy style),
 * 4 groups of 4 alphanumerics. Demo override: "RFUCHS-PRO-DEMO".
 */
export function isValidFormat(key: string): boolean {
  if (!key) return false;
  const k = key.trim().toUpperCase();
  if (k === "RFUCHS-PRO-DEMO") return true;
  return /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(k);
}

/**
 * Activate a license.
 *
 * PRODUCTION INTEGRATION POINT
 * ----------------------------
 * Replace the local check below with a call to your storefront's verify API.
 *
 *   Lemon Squeezy:
 *     POST https://api.lemonsqueezy.com/v1/licenses/validate
 *     body: { license_key: key }
 *     -> { valid: true, license_key: { status: "active" }, meta: {...} }
 *
 *   Gumroad:
 *     POST https://api.gumroad.com/v2/licenses/verify
 *     body: { product_id: "<id>", license_key: key }
 *     -> { success: true, purchase: {...} }
 *
 * Because Rechnungsfuchs is offline-first, activation is the *only* moment we
 * touch the network, and it is fully optional (the demo key works offline).
 */
export async function activateLicense(
  key: string
): Promise<{ ok: boolean; error?: string }> {
  const k = (key || "").trim().toUpperCase();
  if (!isValidFormat(k)) {
    return {
      ok: false,
      error:
        "Ungültiges Lizenzformat. Erwartet wird XXXX-XXXX-XXXX-XXXX.",
    };
  }

  // --- BEGIN production verify stub (network) -----------------------------
  // try {
  //   const res = await fetch("https://api.lemonsqueezy.com/v1/licenses/validate", {
  //     method: "POST",
  //     headers: { "Content-Type": "application/json", Accept: "application/json" },
  //     body: JSON.stringify({ license_key: k }),
  //   });
  //   const data = await res.json();
  //   if (!data?.valid) return { ok: false, error: "Lizenz nicht gültig." };
  // } catch {
  //   return { ok: false, error: "Lizenzserver nicht erreichbar." };
  // }
  // --- END production verify stub -----------------------------------------

  const state: LicenseState = { key: k, activatedAt: Date.now() };
  localStorage.setItem(LICENSE_KEY, JSON.stringify(state));
  return { ok: true };
}

export function deactivateLicense(): void {
  localStorage.removeItem(LICENSE_KEY);
}
