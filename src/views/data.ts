// Data & privacy: JSON backup import/export, DATEV/CSV (Pro), wipe, license.

import { h, clear, toast, modal } from "../ui";
import { load, exportJSON, importJSON, wipeAll } from "../store";
import { triggerDownload } from "../pdf";
import { buildDatevCsv } from "../datev";
import { isPro } from "../pro";
import { showUpgrade, showLicenseStatus } from "./upgrade";

export function renderData(root: HTMLElement, rerenderApp: () => void) {
  clear(root);
  const data = load();
  const pro = isPro();

  root.appendChild(
    h("div", { class: "topbar" }, [
      h("div", {}, [
        h("h1", { class: "page-title" }, ["Daten & Datenschutz"]),
        h("p", { class: "page-sub" }, [
          "Ihre Daten gehören Ihnen — sichern, übertragen oder löschen.",
        ]),
      ]),
    ])
  );

  // Privacy statement
  root.appendChild(
    h("div", { class: "card" }, [
      h("h2", {}, [h("span", { class: "ico" }, ["🔒"]), "Datenschutz auf einen Blick"]),
      h("ul", { style: "line-height:1.9;padding-left:18px;margin:0;" }, [
        h("li", {}, [
          "Alle Rechnungen, Kunden und Profildaten werden ",
          h("strong", {}, ["ausschließlich lokal"]),
          " in Ihrem Browser (localStorage) gespeichert.",
        ]),
        h("li", {}, ["Keine Cloud, kein Server, kein Benutzerkonto, kein Tracking."]),
        h("li", {}, ["PDF & XML werden direkt auf Ihrem Gerät erzeugt."]),
        h("li", {}, [
          "Die einzige optionale Netzwerkaktion ist die Lizenzprüfung beim Pro-Kauf.",
        ]),
      ]),
    ])
  );

  // Backup
  root.appendChild(
    h("div", { class: "card" }, [
      h("h2", {}, [h("span", { class: "ico" }, ["💾"]), "Backup (JSON)"]),
      h("p", { class: "muted", style: "margin-top:0;" }, [
        `Aktuell gespeichert: ${data.documents.length} Belege, ${data.customers.length} Kunden, ${data.catalog.length} Katalogeinträge.`,
      ]),
      h("div", { class: "inline-actions" }, [
        h(
          "button",
          {
            class: "btn",
            onClick: () => {
              triggerDownload(
                exportJSON(),
                `rechnungsfuchs-backup-${new Date().toISOString().slice(0, 10)}.json`,
                "application/json"
              );
              toast("Backup exportiert.");
            },
          },
          ["⬇️ Alle Daten exportieren"]
        ),
        h(
          "button",
          { class: "btn", onClick: () => doImport(rerenderApp) },
          ["⬆️ Backup importieren"]
        ),
      ]),
    ])
  );

  // DATEV / CSV (Pro)
  root.appendChild(
    h("div", { class: "card" }, [
      h("h2", {}, [
        h("span", { class: "ico" }, ["📊"]),
        "DATEV / CSV-Export ",
        h("span", { class: "pro-badge", style: "margin-left:6px;" }, ["Pro"]),
      ]),
      h("p", { class: "muted", style: "margin-top:0;" }, [
        "Buchungsliste aller Rechnungen für Steuerberater & Buchhaltung (Semikolon-getrennt, Komma-Dezimal, mit BOM).",
      ]),
      h("div", { class: "inline-actions" }, [
        h(
          "button",
          {
            class: "btn",
            onClick: () => {
              if (!pro) return showUpgrade("DATEV/CSV-Export");
              const csv = buildDatevCsv(load(), true);
              triggerDownload(
                csv,
                `datev-export-${new Date().toISOString().slice(0, 10)}.csv`,
                "text/csv"
              );
              toast("DATEV/CSV exportiert.");
            },
          },
          ["⬇️ DATEV/CSV erzeugen"]
        ),
      ]),
    ])
  );

  // License
  root.appendChild(
    h("div", { class: "card" }, [
      h("h2", {}, [h("span", { class: "ico" }, ["🦊"]), "Lizenz"]),
      h("p", { class: "muted", style: "margin-top:0;" }, [
        pro ? "Pro-Lizenz aktiv. Danke für Ihre Unterstützung!" : "Kostenlose Version aktiv.",
      ]),
      h("div", { class: "inline-actions" }, [
        pro
          ? h("button", { class: "btn", onClick: showLicenseStatus }, ["Lizenzstatus"])
          : h(
              "button",
              { class: "btn btn-primary", onClick: () => showUpgrade() },
              ["Pro freischalten"]
            ),
      ]),
    ])
  );

  // Danger zone
  root.appendChild(
    h("div", { class: "card" }, [
      h("h2", {}, [h("span", { class: "ico" }, ["⚠️"]), "Alles löschen"]),
      h("p", { class: "muted", style: "margin-top:0;" }, [
        "Entfernt sämtliche lokal gespeicherten Daten unwiderruflich. Bitte vorher ein Backup exportieren.",
      ]),
      h(
        "button",
        {
          class: "btn btn-danger",
          onClick: () =>
            modal((close) =>
              h("div", {}, [
                h("h2", {}, ["Wirklich alles löschen?"]),
                h("p", { class: "muted" }, [
                  "Alle Belege, Kunden, Katalogeinträge und das Profil werden entfernt.",
                ]),
                h(
                  "div",
                  {
                    style:
                      "display:flex;gap:8px;justify-content:flex-end;margin-top:16px;",
                  },
                  [
                    h("button", { class: "btn", onClick: close }, ["Abbrechen"]),
                    h(
                      "button",
                      {
                        class: "btn btn-danger",
                        onClick: () => {
                          wipeAll();
                          close();
                          toast("Alle Daten gelöscht.");
                          rerenderApp();
                        },
                      },
                      ["Endgültig löschen"]
                    ),
                  ]
                ),
              ])
            ),
        },
        ["Alle lokalen Daten löschen"]
      ),
    ])
  );
}

function doImport(rerenderApp: () => void) {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "application/json,.json";
  input.onchange = () => {
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importJSON(String(reader.result));
      if (res.ok) {
        toast("Backup importiert.");
        rerenderApp();
      } else {
        toast("Import fehlgeschlagen: " + res.error, true);
      }
    };
    reader.readAsText(file);
  };
  input.click();
}
