# Monetarisierung — Rechnungsfuchs

## Zielkunde

Kleinstunternehmen, Solo-Selbstständige, Freelancer und Handwerksbetriebe in
Deutschland (1–5 Personen), die **gesetzeskonforme Rechnungen und E-Rechnungen**
schreiben müssen, aber **keine schwere Buchhaltungs-Suite und kein Monatsabo**
wollen. Sekundär: Vereine, Nebenerwerbler und Kleinunternehmer nach § 19 UStG.

**Warum jetzt:** Die deutsche **E-Rechnungs-Pflicht** zwingt 3 Mio.+ Unternehmen
zu strukturierten XML-Rechnungen — Empfang seit 2025, Ausstellung gestaffelt bis
2028. Es entsteht ein akuter, gesetzlich erzwungener Bedarf.

## Wettbewerb & Preis-Anker

| Anbieter | Modell | Preis (ca.) |
|---|---|---|
| sevdesk | Abo, Cloud, Buchhaltung | **€8–20 / Monat** |
| Lexware Office | Abo, Cloud | **€7–17 / Monat** |
| WISO / Buhl | Abo | **€6–13 / Monat** |
| easybill / billomat | Abo, Cloud | **€9–19 / Monat** |

Alle sind **Cloud-Abos** und bündeln E-Rechnung in eine große Suite. Der Keil
von Rechnungsfuchs: **lokal, datenschutzfreundlich, ohne Konto, ohne Abo-Zwang** —
genau der Teil, den der Kunde wirklich braucht (Angebot → Rechnung → E-Rechnung).

## Preismodell

- **Free** — unbegrenzt Rechnungen, professionelles PDF, E-Rechnung als
  XRechnung/UBL-XML. Voll nutzbar, dauerhaft kostenlos.
- **Pro — 49 € einmalig** (Lifetime-Lizenz, Updates der 1.x-Reihe inklusive).
  - Alternativ **7 € / Monat** für Kunden, die lieber monatlich zahlen.
  - Einmalpreis ist bewusst gewählt: er unterbietet **ein einziges Abo-Jahr der
    Wettbewerber** (≈ €84–240/Jahr) und passt zur „kein-Abo“-Positionierung.

### Pro-Funktionen

1. **ZUGFeRD-Hybrid-PDF** — EN16931-XML eingebettet im PDF (ein Dokument, das
   maschinen- *und* menschenlesbar ist).
2. **DATEV-/CSV-Export** — Buchungsliste für Steuerberater/Buchhaltung.
3. **Logo & Branding** im PDF.
4. **Entfernung** der Fußzeile „Erstellt mit Rechnungsfuchs“.

## Lizenz-Durchsetzung (technisch)

Implementiert in [`src/pro.ts`](./src/pro.ts):

- `isPro()` liest den Lizenzschlüssel aus `localStorage` und prüft das Format.
- `activateLicense(key)` validiert das Format (`XXXX-XXXX-XXXX-XXXX`) und
  enthält einen **dokumentierten Integrationspunkt** für die Online-Verifikation:

  **Lemon Squeezy** (empfohlen, EU/MoSS-konform, kümmert sich um USt):
  ```http
  POST https://api.lemonsqueezy.com/v1/licenses/validate
  { "license_key": "<key>" }   ->  { "valid": true, ... }
  ```

  **Gumroad** (Alternative):
  ```http
  POST https://api.gumroad.com/v2/licenses/verify
  { "product_id": "<id>", "license_key": "<key>" }  ->  { "success": true, ... }
  ```

Da die App offline-first ist, ist die **Aktivierung der einzige** Netzwerk-Call —
und optional (Demo-Schlüssel `RFUCHS-PRO-DEMO` funktioniert offline zum Testen).

## Vertriebskanäle

1. **Web / PWA** — direkt nutzbar und installierbar; Hosting auf Netlify/Vercel
   (statisch, vernachlässigbare Kosten).
2. **Microsoft Store** und **Mac App Store** — als Tauri-Desktop-App
   (siehe `.github/workflows/release.yml` für den Multi-OS-Build).
3. **Direkter Download** der Installer von GitHub Releases (per Tag `v*`).
4. **Lizenzverkauf** über Lemon Squeezy / Gumroad (kein eigenes Backend nötig).

## 3-Schritte-Launch-Plan

1. **Vorbereiten (Woche 1–2):** Lemon-Squeezy-Produkt (49 € + 7 €/Monat) anlegen,
   `activateLicense` an die Verify-API anbinden, App auf eigener Domain
   (z. B. `rechnungsfuchs.app`) als PWA veröffentlichen, Screenshots erstellen.
2. **Sichtbarkeit (Woche 3–4):** SEO-Landingpage zu Keywords wie
   „E-Rechnung kostenlos erstellen“, „XRechnung Software lokal“, „ZUGFeRD PDF“;
   Beiträge in DE-Communities (r/Finanzen, Selbstständigen-Foren, LinkedIn) mit
   Fokus auf **Datenschutz + Pflicht 2025/2028**.
3. **Konvertieren (laufend):** Free großzügig halten, Pro gezielt dort bewerben,
   wo der Nutzen am größten ist (ZUGFeRD/DATEV beim Export). Feedback einsammeln,
   Desktop-Stores als zweite Akquise-Welle nachziehen.

---

_Made by Oskar Walluga._
