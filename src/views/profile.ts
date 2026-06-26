// Seller profile (Mein Profil) including logo upload.

import { h, clear, toast } from "../ui";
import { load, save } from "../store";
import type { SellerProfile } from "../types";
import { isPro } from "../pro";
import { showUpgrade } from "./upgrade";

export function renderProfile(root: HTMLElement, rerenderApp: () => void) {
  const data = load();
  const s = data.seller;
  clear(root);
  const pro = isPro();

  const bind = (k: keyof SellerProfile) => (e: any) =>
    ((s as any)[k] = e.target.value);

  root.appendChild(
    h("div", { class: "topbar" }, [
      h("div", {}, [
        h("h1", { class: "page-title" }, ["Mein Profil"]),
        h("p", { class: "page-sub" }, [
          "Ihre Absenderdaten erscheinen auf jeder Rechnung. Nur lokal gespeichert.",
        ]),
      ]),
    ])
  );

  const fld = (label: string, input: HTMLElement, hint?: string) =>
    h("div", { class: "field" }, [
      h("label", {}, [label]),
      input,
      hint ? h("div", { class: "hint" }, [hint]) : (null as any),
    ].filter(Boolean) as Node[]);

  // Company card
  root.appendChild(
    h("div", { class: "card" }, [
      h("h2", {}, [h("span", { class: "ico" }, ["🏢"]), "Unternehmen"]),
      h("div", { class: "grid grid-2" }, [
        fld("Name / Firma", h("input", { type: "text", value: s.name, onInput: bind("name") })),
        fld("Website", h("input", { type: "url", value: s.website, placeholder: "https://", onInput: bind("website") })),
        fld("Straße & Hausnr.", h("input", { type: "text", value: s.addressLine, onInput: bind("addressLine") })),
        fld("E-Mail", h("input", { type: "email", value: s.email, onInput: bind("email") })),
      ]),
      h("div", { class: "grid grid-3", style: "margin-top:14px;" }, [
        fld("PLZ", h("input", { type: "text", value: s.zip, onInput: bind("zip") })),
        fld("Ort", h("input", { type: "text", value: s.city, onInput: bind("city") })),
        fld("Land", h("input", { type: "text", value: s.country, onInput: bind("country") })),
      ]),
      h("div", { class: "grid grid-2", style: "margin-top:14px;" }, [
        fld("Telefon", h("input", { type: "tel", value: s.phone, onInput: bind("phone") })),
      ]),
    ])
  );

  // Tax & bank card
  root.appendChild(
    h("div", { class: "card" }, [
      h("h2", {}, [h("span", { class: "ico" }, ["🧾"]), "Steuer & Bankverbindung"]),
      h("div", { class: "grid grid-2" }, [
        fld("Steuernummer", h("input", { type: "text", value: s.taxNumber, placeholder: "12/345/67890", onInput: bind("taxNumber") })),
        fld("USt-IdNr.", h("input", { type: "text", value: s.vatId, placeholder: "DE123456789", onInput: bind("vatId") })),
        fld("Bank", h("input", { type: "text", value: s.bankName, onInput: bind("bankName") })),
        h("div", {}),
        fld("IBAN", h("input", { type: "text", value: s.iban, placeholder: "DE00 0000 0000 0000 0000 00", onInput: bind("iban") })),
        fld("BIC", h("input", { type: "text", value: s.bic, onInput: bind("bic") })),
      ]),
      h("div", { class: "divider" }),
      h("label", { class: "toggle" }, [
        h("input", {
          type: "checkbox",
          checked: s.kleinunternehmer,
          onChange: (e: any) => (s.kleinunternehmer = e.target.checked),
        }),
        h("span", { class: "track" }),
        h("div", {}, [
          h("div", { style: "font-weight:700;font-size:14px;" }, [
            "Standardmäßig Kleinunternehmer (§ 19 UStG)",
          ]),
          h("div", { class: "hint" }, [
            "Neue Belege starten dann ohne Umsatzsteuer.",
          ]),
        ]),
      ]),
    ])
  );

  // Logo card (Pro)
  const logoPreview = h("div", {}, [
    s.logoDataUrl
      ? h("img", { src: s.logoDataUrl, class: "logo-preview" })
      : h("div", { class: "muted" }, ["Noch kein Logo hochgeladen."]),
  ]);

  const fileInput = h("input", {
    type: "file",
    accept: "image/png,image/jpeg",
    style: "display:none;",
    onChange: (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 1_000_000) {
        toast("Bitte ein Logo unter 1 MB verwenden.", true);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        s.logoDataUrl = String(reader.result);
        save(load());
        toast("Logo gespeichert.");
        rerenderApp();
      };
      reader.readAsDataURL(file);
    },
  }) as HTMLInputElement;

  root.appendChild(
    h("div", { class: "card" }, [
      h("h2", {}, [
        h("span", { class: "ico" }, ["🖼️"]),
        "Logo & Branding ",
        h("span", { class: "pro-badge", style: "margin-left:6px;" }, ["Pro"]),
      ]),
      logoPreview,
      h("div", { class: "inline-actions" }, [
        h(
          "button",
          {
            class: "btn btn-sm",
            onClick: () => {
              if (!pro) return showUpgrade("Logo & Branding im PDF");
              fileInput.click();
            },
          },
          ["Logo hochladen (PNG/JPG)"]
        ),
        s.logoDataUrl
          ? h(
              "button",
              {
                class: "btn btn-sm btn-danger",
                onClick: () => {
                  s.logoDataUrl = "";
                  save(load());
                  rerenderApp();
                },
              },
              ["Entfernen"]
            )
          : (null as any),
        fileInput,
      ].filter(Boolean) as Node[]),
      !pro
        ? h("p", { class: "hint", style: "margin-top:10px;" }, [
            "Im PDF erscheint Ihr Logo nur mit Pro-Lizenz.",
          ])
        : (null as any),
    ].filter(Boolean) as Node[])
  );

  // Defaults card
  root.appendChild(
    h("div", { class: "card" }, [
      h("h2", {}, [h("span", { class: "ico" }, ["⚙️"]), "Standardtexte & Nummern"]),
      h("div", { class: "grid grid-2" }, [
        fld(
          "Rechnungsnummern-Präfix",
          h("input", {
            type: "text",
            value: data.invoicePrefix,
            onInput: (e: any) => (data.invoicePrefix = e.target.value),
          }),
          `Nächste: ${data.invoicePrefix}${String(data.nextInvoiceNo).padStart(3, "0")}`
        ),
        fld(
          "Angebotsnummern-Präfix",
          h("input", {
            type: "text",
            value: data.quotePrefix,
            onInput: (e: any) => (data.quotePrefix = e.target.value),
          }),
          `Nächste: ${data.quotePrefix}${String(data.nextQuoteNo).padStart(3, "0")}`
        ),
      ]),
      fld(
        "Standard-Zahlungsbedingungen",
        h("textarea", {
          value: s.defaultPaymentTerms,
          onInput: (e: any) => (s.defaultPaymentTerms = e.target.value),
        })
      ),
    ])
  );

  // Save bar
  root.appendChild(
    h("div", { class: "card", style: "position:sticky;bottom:0;" }, [
      h(
        "button",
        {
          class: "btn btn-primary",
          onClick: () => {
            save(data);
            toast("Profil gespeichert.");
            rerenderApp();
          },
        },
        ["💾 Profil speichern"]
      ),
    ])
  );
}
