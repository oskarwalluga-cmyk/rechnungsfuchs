// Pro upgrade modal + license activation.

import { h, modal, toast } from "../ui";
import { activateLicense, isPro, getLicense, deactivateLicense } from "../pro";

const PRO_FEATURES = [
  "ZUGFeRD-PDF: E-Rechnungs-XML eingebettet im PDF (hybrid)",
  "DATEV- & CSV-Export für Steuerberater / Buchhaltung",
  "Eigenes Logo & Branding im PDF",
  "Entfernt die Fußzeile „Erstellt mit Rechnungsfuchs“",
  "Einmalzahlung — keine Abos, keine Cloud",
];

export function showUpgrade(reason?: string) {
  modal((close) => {
    const keyInput = h("input", {
      type: "text",
      placeholder: "XXXX-XXXX-XXXX-XXXX",
      style: "letter-spacing:1px;text-transform:uppercase;",
    }) as HTMLInputElement;

    const activate = async () => {
      const res = await activateLicense(keyInput.value);
      if (res.ok) {
        toast("Pro freigeschaltet — danke! 🎉");
        close();
        location.reload();
      } else {
        toast(res.error || "Aktivierung fehlgeschlagen.", true);
      }
    };

    return h("div", {}, [
      h("h2", {}, ["🦊 Rechnungsfuchs Pro"]),
      reason
        ? h(
            "p",
            { class: "muted", style: "margin-top:-6px;" },
            [`„${reason}“ ist eine Pro-Funktion.`]
          )
        : (null as any),
      h(
        "ul",
        { style: "padding-left:18px;line-height:1.9;font-size:14px;" },
        PRO_FEATURES.map((f) => h("li", {}, [f]))
      ),
      h(
        "div",
        {
          style:
            "background:var(--accent-soft);border-radius:10px;padding:12px 14px;margin:8px 0 16px;font-size:14px;",
        },
        [
          h("strong", { style: "font-size:22px;" }, ["49 € "]),
          h("span", { class: "muted" }, ["einmalig · lebenslange Updates der 1.x-Reihe"]),
        ]
      ),
      h("div", { class: "field" }, [
        h("label", {}, ["Lizenzschlüssel eingeben"]),
        keyInput,
        h("div", { class: "hint" }, [
          "Demo-Schlüssel zum Testen: RFUCHS-PRO-DEMO",
        ]),
      ]),
      h(
        "div",
        { style: "display:flex;gap:8px;margin-top:16px;justify-content:flex-end;" },
        [
          h("button", { class: "btn", onClick: close }, ["Später"]),
          h(
            "button",
            { class: "btn btn-primary", onClick: activate },
            ["Freischalten"]
          ),
        ]
      ),
    ].filter(Boolean) as Node[]);
  });
}

export function showLicenseStatus() {
  const lic = getLicense();
  modal((close) =>
    h("div", {}, [
      h("h2", {}, ["Lizenzstatus"]),
      isPro()
        ? h("div", {}, [
            h("p", {}, [
              "✅ ",
              h("strong", {}, ["Pro aktiv"]),
              ` — Schlüssel ${lic?.key}`,
            ]),
            h(
              "button",
              {
                class: "btn btn-danger",
                onClick: () => {
                  deactivateLicense();
                  toast("Lizenz entfernt.");
                  close();
                  location.reload();
                },
              },
              ["Lizenz auf diesem Gerät entfernen"]
            ),
          ])
        : h("p", {}, ["Aktuell: kostenlose Version."]),
      h(
        "div",
        { style: "margin-top:16px;text-align:right;" },
        [h("button", { class: "btn", onClick: close }, ["Schließen"])]
      ),
    ])
  );
}
