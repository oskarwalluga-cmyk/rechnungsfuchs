<div align="center">

# 🦊 Rechnungsfuchs

**Rechnungen & E-Rechnungen erstellen — komplett lokal, DSGVO-sicher, ohne Cloud.**

_Invoices & German e-invoices (ZUGFeRD/XRechnung), fully on-device. No account, no cloud, no tracking._

</div>

---

## Was ist das? / What is this?

Rechnungsfuchs ist eine schlanke, datenschutzfreundliche App zum Erstellen von
**Angeboten, Rechnungen und gesetzeskonformen E-Rechnungen** (ZUGFeRD / XRechnung,
EN16931). Alles läuft **lokal im Browser** — keine Anmeldung, keine Cloud, keine
Daten verlassen Ihr Gerät. Als PWA installierbar und per Tauri als Desktop-App.

> Ab dem **E-Rechnungs-Pflicht** in Deutschland müssen Unternehmen strukturierte
> XML-Rechnungen empfangen (seit 2025) und ausstellen (gestaffelt bis 2028).
> Rechnungsfuchs ist der einfache, lokale Weg dorthin — ohne schwere
> Buchhaltungs-Suite und ohne Monatsabo-Zwang.

---

## ✨ Funktionen / Features

- **Editor** für Rechnungen *und* Angebote (Kostenvoranschläge) mit Umschalter.
- **Verkäuferprofil**: Name, Adresse, USt-IdNr./Steuernummer, IBAN/BIC, Logo (Pro).
- **Kunden**: Adresse, USt-IdNr.; wiederverwendbar & lokal gespeichert.
- **Positionen**: Beschreibung, Menge, Einheit, Einzelpreis, **USt pro Position** (0/7/19 %).
- **Live-Summen**: Netto pro Position, Nettosumme, **USt-Aufschlüsselung pro Satz**, Bruttobetrag.
- **§ 19 UStG Kleinunternehmer-Modus**: schaltet die USt ab und ergänzt den Pflichthinweis.
- **Professionelles PDF** (via `pdf-lib`): Kopf mit Logo, Adressfeld, Positionstabelle,
  Summen, Zahlungs- & Pflichtangaben-Fuß. Deutsche Zahlen-/Währungsformatierung (1.234,56 €).
- **E-Rechnung als XML** (EN16931 / **XRechnung** UBL 2.1): BT-1 Rechnungsnummer, Datumsangaben,
  Verkäufer/Käufer, Positionen, USt-Aufschlüsselung, Zahlbetrag — als `.xml` herunterladbar.
- **ZUGFeRD-Hybrid-PDF (Pro)**: die XML wird als Anhang **in das PDF eingebettet**.
- **Angebot → Rechnung umwandeln** per Klick, mit Gültigkeitsdatum.
- **Katalog** für wiederkehrende Leistungen; **Verlauf** mit Öffnen / Duplizieren / Löschen.
- **Backup**: alle Daten als JSON exportieren/importieren. **DATEV/CSV-Export (Pro)**.
- **Hell- & Dunkelmodus**, Deutsch/Englisch-Umschalter, vollständig **offline**.

### Kostenlos vs. Pro

| | Free | Pro |
|---|:---:|:---:|
| Unbegrenzt Rechnungen + PDF | ✅ | ✅ |
| E-Rechnung (XRechnung/UBL-XML) | ✅ | ✅ |
| ZUGFeRD-Hybrid-PDF (XML eingebettet) | — | ✅ |
| DATEV-/CSV-Export | — | ✅ |
| Eigenes Logo & Branding im PDF | — | ✅ |
| Fußzeile „Erstellt mit Rechnungsfuchs“ entfernen | — | ✅ |

Details & Preise: siehe **[MONETIZATION.md](./MONETIZATION.md)**.
Pro testen: Lizenzschlüssel `RFUCHS-PRO-DEMO` unter „Daten & Datenschutz → Lizenz“.

---

## 🖼️ Screenshot

![Rechnungsfuchs](docs/screenshot.png)

> _Platzhalter — `docs/screenshot.png` nach dem ersten Start hinzufügen._

---

## 🛠️ Tech-Stack

- **Vite** + **Vanilla TypeScript** (kein Framework-Ballast)
- **pdf-lib** für die PDF-Erzeugung inkl. eingebetteter Anhänge (ZUGFeRD)
- Handgebaute XML-Templates für EN16931 / XRechnung (keine schweren Abhängigkeiten)
- **vite-plugin-pwa** (Manifest + Service Worker, offline, Auto-Update)
- **Tauri 2** für native Desktop-Builds (Windows/macOS/Linux)
- Speicherung in `localStorage` — keine Server, keine Datenbank

---

## 🚀 Loslegen / Getting started

```bash
npm install
npm run dev      # Entwicklung (http://localhost:5173)
npm run build    # Produktions-Build nach dist/
npm run preview  # gebauten Build lokal testen
```

### Desktop-App (Tauri)

Ein Tauri-2-Scaffold liegt unter `src-tauri/`. Mit installierter Rust-Toolchain
und der Tauri-CLI:

```bash
npm install -g @tauri-apps/cli   # einmalig
npm run build                    # Web-App bauen
tauri build                      # native Installer erzeugen
```

Die CI (`.github/workflows/release.yml`) baut bei einem Git-Tag `v*` automatisch
Web-Build und native Installer für Windows, macOS und Linux.

---

## 🔒 Datenschutz

Alle Rechnungen, Kunden- und Profildaten bleiben **ausschließlich lokal** in
Ihrem Browser. Keine Cloud, kein Konto, kein Tracking. Die einzige optionale
Netzwerkaktion ist die Lizenzprüfung beim Pro-Kauf.

> ⚠️ Rechnungsfuchs ersetzt keine Steuerberatung. Pflichtangaben bitte mit
> Ihrem Steuerberater abstimmen.

---

## 📄 Lizenz

MIT © 2026 Oskar Walluga — siehe [LICENSE](./LICENSE).

Made by **Oskar Walluga**.
