// Invoice / Quote editor view.

import { h, clear, toast, modal } from "../ui";
import { load, save, takeNextNumber, peekNextNumber, uid } from "../store";
import type { InvoiceDoc, LineItem, Customer, VatRate } from "../types";
import { computeTotals } from "../totals";
import { fmtEur, fmtNum, parseNum, todayISO, addDaysISO } from "../format";
import { buildInvoicePdf, triggerDownload } from "../pdf";
import { buildUBL } from "../xml";
import { isPro } from "../pro";
import { showUpgrade } from "./upgrade";

let current: InvoiceDoc | null = null;

function emptyCustomer(): Customer {
  return {
    id: uid(),
    name: "",
    contact: "",
    addressLine: "",
    zip: "",
    city: "",
    country: "DE",
    email: "",
    vatId: "",
  };
}

function newItem(): LineItem {
  return {
    id: uid(),
    description: "",
    quantity: 1,
    unit: "Stk",
    unitPrice: 0,
    vatRate: 19,
  };
}

export function newDoc(kind: "invoice" | "quote"): InvoiceDoc {
  const d = load();
  const today = todayISO();
  return {
    id: uid(),
    kind,
    number: peekNextNumber(kind),
    issueDate: today,
    serviceDate: today,
    dueDate: kind === "invoice" ? addDaysISO(today, 14) : "",
    validUntil: kind === "quote" ? addDaysISO(today, 30) : "",
    customer: emptyCustomer(),
    items: [newItem()],
    paymentTerms: d.seller.defaultPaymentTerms,
    note: "",
    kleinunternehmer: d.seller.kleinunternehmer,
    currency: "EUR",
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function setCurrent(doc: InvoiceDoc) {
  current = doc;
}

export function getCurrent(): InvoiceDoc | null {
  return current;
}

let rerender: () => void = () => {};

export function renderEditor(root: HTMLElement, rerenderApp: () => void) {
  rerender = () => renderEditor(root, rerenderApp);
  if (!current) current = newDoc("invoice");
  const data = load();
  const doc = current;
  clear(root);

  const isQuote = doc.kind === "quote";
  const kindLabel = isQuote ? "Angebot" : "Rechnung";

  // ---- Topbar ----
  const topbar = h("div", { class: "topbar" }, [
    h("div", {}, [
      h("h1", { class: "page-title" }, [`${kindLabel} bearbeiten`]),
      h("p", { class: "page-sub" }, [
        `Nr. ${doc.number} · alle Eingaben bleiben lokal in Ihrem Browser`,
      ]),
    ]),
    h("div", { class: "topbar-actions" }, [
      h(
        "button",
        { class: "btn", onClick: () => { switchKind("invoice"); } },
        [(isQuote ? "" : "✓ ") + "Rechnung"]
      ),
      h(
        "button",
        { class: "btn", onClick: () => { switchKind("quote"); } },
        [(isQuote ? "✓ " : "") + "Angebot"]
      ),
    ]),
  ]);
  root.appendChild(topbar);

  function switchKind(k: "invoice" | "quote") {
    if (doc.kind === k) return;
    doc.kind = k;
    if (k === "invoice" && !doc.dueDate) doc.dueDate = addDaysISO(doc.issueDate, 14);
    if (k === "quote" && !doc.validUntil) doc.validUntil = addDaysISO(doc.issueDate, 30);
    // refresh number to the right counter if it's a fresh (unsaved) doc
    if (!data.documents.find((x) => x.id === doc.id)) {
      doc.number = peekNextNumber(k);
    }
    rerender();
  }

  // ---- §19 toggle banner ----
  const kuToggle = h("input", {
    type: "checkbox",
    checked: doc.kleinunternehmer,
    onChange: (e: any) => {
      doc.kleinunternehmer = e.target.checked;
      rerender();
    },
  });
  const kuCard = h("div", { class: "card" }, [
    h("label", { class: "toggle" }, [
      kuToggle,
      h("span", { class: "track" }),
      h("div", {}, [
        h("div", { style: "font-weight:700;font-size:14px;" }, [
          "Kleinunternehmer nach § 19 UStG",
        ]),
        h("div", { class: "hint" }, [
          doc.kleinunternehmer
            ? "Aktiv: keine Umsatzsteuer, gesetzlicher Hinweis wird automatisch ergänzt."
            : "Aus: Umsatzsteuer wird pro Position berechnet (0 / 7 / 19 %).",
        ]),
      ]),
    ]),
  ]);
  root.appendChild(kuCard);

  // ---- Customer card ----
  root.appendChild(customerCard(doc, data));

  // ---- Document meta card ----
  root.appendChild(metaCard(doc, isQuote));

  // ---- Line items ----
  root.appendChild(itemsCard(doc, data));

  // ---- Totals ----
  root.appendChild(totalsCard(doc));

  // ---- Notes / payment terms ----
  root.appendChild(notesCard(doc, isQuote));

  // ---- Action bar ----
  root.appendChild(actionBar(doc, rerenderApp));
}

function field(
  label: string,
  input: HTMLElement,
  hint?: string
): HTMLElement {
  return h("div", { class: "field" }, [
    h("label", {}, [label]),
    input,
    hint ? h("div", { class: "hint" }, [hint]) : (null as any),
  ].filter(Boolean) as Node[]);
}

function customerCard(doc: InvoiceDoc, data: any): HTMLElement {
  const c = doc.customer;
  const bind =
    (key: keyof Customer) => (e: any) => {
      (c as any)[key] = e.target.value;
    };

  const savedSelect = h("select", {
    onChange: (e: any) => {
      const id = e.target.value;
      if (!id) return;
      const found = data.customers.find((x: Customer) => x.id === id);
      if (found) {
        doc.customer = { ...found };
        rerender();
      }
    },
  }, [
    h("option", { value: "" }, ["— gespeicherten Kunden wählen —"]),
    ...data.customers.map((cu: Customer) =>
      h("option", { value: cu.id }, [cu.name || "(ohne Name)"])
    ),
  ]);

  const saveBtn = h(
    "button",
    {
      class: "btn btn-sm",
      onClick: () => {
        if (!c.name) return toast("Bitte zuerst einen Kundennamen eingeben.", true);
        const d = load();
        const existing = d.customers.find((x: Customer) => x.id === c.id);
        if (existing) Object.assign(existing, c);
        else d.customers.push({ ...c });
        save(d);
        toast("Kunde gespeichert.");
        rerender();
      },
    },
    ["💾 Kunde speichern"]
  );

  return h("div", { class: "card" }, [
    h("h2", {}, [h("span", { class: "ico" }, ["👤"]), "Kunde / Rechnungsempfänger"]),
    data.customers.length
      ? h("div", { class: "field", style: "margin-bottom:14px;" }, [savedSelect])
      : (null as any),
    h("div", { class: "grid grid-2" }, [
      field("Name / Firma", h("input", { type: "text", value: c.name, placeholder: "Muster GmbH", onInput: bind("name") })),
      field("Ansprechpartner (optional)", h("input", { type: "text", value: c.contact, placeholder: "z. B. Frau Müller", onInput: bind("contact") })),
      field("Straße & Hausnr.", h("input", { type: "text", value: c.addressLine, placeholder: "Musterstraße 1", onInput: bind("addressLine") })),
      field("E-Mail", h("input", { type: "email", value: c.email, placeholder: "kontakt@kunde.de", onInput: bind("email") })),
    ]),
    h("div", { class: "grid grid-3", style: "margin-top:14px;" }, [
      field("PLZ", h("input", { type: "text", value: c.zip, placeholder: "10115", onInput: bind("zip") })),
      field("Ort", h("input", { type: "text", value: c.city, placeholder: "Berlin", onInput: bind("city") })),
      field("Land", h("input", { type: "text", value: c.country, placeholder: "DE", onInput: bind("country") })),
    ]),
    h("div", { class: "grid grid-2", style: "margin-top:14px;" }, [
      field("USt-IdNr. des Kunden (optional)", h("input", { type: "text", value: c.vatId, placeholder: "DE123456789", onInput: bind("vatId") })),
      h("div", { class: "field", style: "justify-content:flex-end;" }, [saveBtn]),
    ]),
  ].filter(Boolean) as Node[]);
}

function metaCard(doc: InvoiceDoc, isQuote: boolean): HTMLElement {
  return h("div", { class: "card" }, [
    h("h2", {}, [h("span", { class: "ico" }, ["📅"]), "Belegdaten"]),
    h("div", { class: "grid grid-3" }, [
      field(
        `${isQuote ? "Angebots" : "Rechnungs"}nummer`,
        h("input", {
          type: "text",
          value: doc.number,
          onInput: (e: any) => (doc.number = e.target.value),
        }),
        "Wird beim Speichern automatisch fortgezählt."
      ),
      field(
        `${isQuote ? "Angebots" : "Rechnungs"}datum`,
        h("input", {
          type: "date",
          value: doc.issueDate,
          onInput: (e: any) => (doc.issueDate = e.target.value),
        })
      ),
      field(
        "Leistungs-/Lieferdatum",
        h("input", {
          type: "date",
          value: doc.serviceDate,
          onInput: (e: any) => (doc.serviceDate = e.target.value),
        })
      ),
      isQuote
        ? field(
            "Gültig bis",
            h("input", {
              type: "date",
              value: doc.validUntil,
              onInput: (e: any) => (doc.validUntil = e.target.value),
            })
          )
        : field(
            "Fällig am",
            h("input", {
              type: "date",
              value: doc.dueDate,
              onInput: (e: any) => (doc.dueDate = e.target.value),
            })
          ),
    ]),
  ]);
}

function itemsCard(doc: InvoiceDoc, data: any): HTMLElement {
  const t = computeTotals(doc);
  const body = h("tbody");

  const buildRows = () => {
    clear(body);
    doc.items.forEach((it, i) => {
      const netCell = h("td", { class: "right" }, [fmtEur(t.lineNets[i] ?? 0)]);
      const row = h("tr", {}, [
        h("td", { class: "col-pos" }, [String(i + 1)]),
        h("td", {}, [
          h("input", {
            type: "text",
            value: it.description,
            placeholder: "Leistung / Artikel",
            onInput: (e: any) => {
              it.description = e.target.value;
            },
          }),
        ]),
        h("td", { class: "col-qty" }, [
          h("input", {
            type: "text",
            class: "num",
            value: fmtNum(it.quantity),
            onInput: (e: any) => {
              it.quantity = parseNum(e.target.value);
            },
            onBlur: recalc,
          }),
        ]),
        h("td", { class: "col-unit" }, [
          h("input", {
            type: "text",
            value: it.unit,
            placeholder: "Stk",
            onInput: (e: any) => (it.unit = e.target.value),
          }),
        ]),
        h("td", { class: "col-price" }, [
          h("input", {
            type: "text",
            class: "num",
            value: fmtNum(it.unitPrice),
            onInput: (e: any) => {
              it.unitPrice = parseNum(e.target.value);
            },
            onBlur: recalc,
          }),
        ]),
        h("td", { class: "col-vat" }, [
          doc.kleinunternehmer
            ? h("input", { type: "text", value: "0 % (§19)", disabled: true })
            : h(
                "select",
                {
                  onChange: (e: any) => {
                    it.vatRate = Number(e.target.value) as VatRate;
                    recalc();
                  },
                },
                [0, 7, 19].map((r) =>
                  h(
                    "option",
                    { value: r, selected: it.vatRate === r },
                    [`${r} %`]
                  )
                )
              ),
        ]),
        h("td", { class: "col-sum" }, [netCell]),
        h("td", { class: "col-x" }, [
          h(
            "button",
            {
              class: "row-del",
              title: "Position löschen",
              "aria-label": "Position löschen",
              onClick: () => {
                doc.items.splice(i, 1);
                if (!doc.items.length) doc.items.push(newItem());
                recalc(true);
              },
            },
            ["×"]
          ),
        ]),
      ]);
      body.appendChild(row);
    });
  };

  function recalc(full = false) {
    const nt = computeTotals(doc);
    // update net cells + totals card without full re-render to keep focus
    const cells = body.querySelectorAll("td.right");
    cells.forEach((c, idx) => {
      c.textContent = fmtEur(nt.lineNets[idx] ?? 0);
    });
    updateTotalsCard(doc);
    if (full) rerender();
  }

  buildRows();

  const table = h("table", { class: "items" }, [
    h("thead", {}, [
      h("tr", {}, [
        h("th", { class: "col-pos" }, ["#"]),
        h("th", {}, ["Beschreibung"]),
        h("th", { class: "col-qty num" }, ["Menge"]),
        h("th", { class: "col-unit" }, ["Einheit"]),
        h("th", { class: "col-price num" }, ["Einzelpreis"]),
        h("th", { class: "col-vat" }, ["USt"]),
        h("th", { class: "col-sum num" }, ["Netto"]),
        h("th", { class: "col-x" }, [""]),
      ]),
    ]),
    body,
  ]);

  const addBtn = h(
    "button",
    {
      class: "btn btn-sm",
      style: "margin-top:12px;",
      onClick: () => {
        doc.items.push(newItem());
        rerender();
      },
    },
    ["+ Position hinzufügen"]
  );

  const catalogBtn = data.catalog.length
    ? h(
        "button",
        {
          class: "btn btn-sm",
          style: "margin-top:12px;margin-left:8px;",
          onClick: () => openCatalogPicker(doc, data),
        },
        ["📚 Aus Katalog"]
      )
    : (null as any);

  const saveItemBtn = h(
    "button",
    {
      class: "btn btn-sm",
      style: "margin-top:12px;margin-left:8px;",
      onClick: () => {
        const last = doc.items[doc.items.length - 1];
        if (!last || !last.description)
          return toast("Letzte Position hat keine Beschreibung.", true);
        const d = load();
        d.catalog.push({
          id: uid(),
          description: last.description,
          unit: last.unit,
          unitPrice: last.unitPrice,
          vatRate: last.vatRate,
        });
        save(d);
        toast("Position im Katalog gespeichert.");
        rerender();
      },
    },
    ["💾 Letzte in Katalog"]
  );

  return h("div", { class: "card" }, [
    h("h2", {}, [h("span", { class: "ico" }, ["🧾"]), "Positionen"]),
    h("div", { style: "overflow-x:auto;" }, [table]),
    h("div", {}, [addBtn, catalogBtn, saveItemBtn].filter(Boolean) as Node[]),
  ]);
}

function openCatalogPicker(doc: InvoiceDoc, data: any) {
  modal((close) =>
    h("div", {}, [
      h("h2", {}, ["Aus Katalog hinzufügen"]),
      h(
        "div",
        { class: "list" },
        data.catalog.map((ci: any) =>
          h("div", { class: "list-item" }, [
            h("div", { class: "li-main" }, [
              h("div", { class: "li-title" }, [ci.description]),
              h("div", { class: "li-sub" }, [
                `${fmtEur(ci.unitPrice)} / ${ci.unit} · ${ci.vatRate} % USt`,
              ]),
            ]),
            h(
              "button",
              {
                class: "btn btn-sm btn-primary",
                onClick: () => {
                  doc.items.push({
                    id: uid(),
                    description: ci.description,
                    quantity: 1,
                    unit: ci.unit,
                    unitPrice: ci.unitPrice,
                    vatRate: ci.vatRate,
                  });
                  close();
                  rerender();
                },
              },
              ["+ Hinzufügen"]
            ),
          ])
        )
      ),
      h(
        "div",
        { style: "margin-top:16px;text-align:right;" },
        [h("button", { class: "btn", onClick: close }, ["Schließen"])]
      ),
    ])
  );
}

let totalsCardEl: HTMLElement | null = null;
function totalsCard(doc: InvoiceDoc): HTMLElement {
  totalsCardEl = h("div", { class: "card" });
  renderTotalsInto(totalsCardEl, doc);
  return totalsCardEl;
}
function updateTotalsCard(doc: InvoiceDoc) {
  if (totalsCardEl) renderTotalsInto(totalsCardEl, doc);
}
function renderTotalsInto(el: HTMLElement, doc: InvoiceDoc) {
  const t = computeTotals(doc);
  clear(el);
  const rows: HTMLElement[] = [
    h("div", { class: "row" }, [
      h("span", {}, ["Nettobetrag"]),
      h("span", { class: "val" }, [fmtEur(t.net)]),
    ]),
  ];
  if (!doc.kleinunternehmer) {
    for (const b of t.vatBuckets) {
      rows.push(
        h("div", { class: "row" }, [
          h("span", {}, [`zzgl. ${fmtNum(b.rate)} % USt`]),
          h("span", { class: "val" }, [fmtEur(b.vat)]),
        ])
      );
    }
  } else {
    rows.push(
      h("div", { class: "row" }, [
        h("span", {}, ["USt (§ 19 UStG)"]),
        h("span", { class: "val" }, ["entfällt"]),
      ])
    );
  }
  rows.push(
    h("div", { class: "row grand" }, [
      h("span", {}, [doc.kind === "quote" ? "Angebotssumme" : "Gesamtbetrag"]),
      h("span", { class: "val" }, [fmtEur(t.gross)]),
    ])
  );
  el.appendChild(
    h("div", { class: "totals" }, rows)
  );
}

function notesCard(doc: InvoiceDoc, isQuote: boolean): HTMLElement {
  return h("div", { class: "card" }, [
    h("h2", {}, [h("span", { class: "ico" }, ["✍️"]), "Texte"]),
    h("div", { class: "grid grid-2" }, [
      field(
        isQuote ? "Einleitungstext" : "Anmerkung (optional)",
        h("textarea", {
          value: doc.note,
          placeholder: isQuote
            ? "Vielen Dank für Ihre Anfrage. Gerne unterbreiten wir Ihnen folgendes Angebot:"
            : "Vielen Dank für Ihren Auftrag.",
          onInput: (e: any) => (doc.note = e.target.value),
        })
      ),
      field(
        isQuote ? "Hinweis / Konditionen" : "Zahlungsbedingungen",
        h("textarea", {
          value: doc.paymentTerms,
          onInput: (e: any) => (doc.paymentTerms = e.target.value),
        })
      ),
    ]),
  ]);
}

function actionBar(doc: InvoiceDoc, rerenderApp: () => void): HTMLElement {
  const pro = isPro();

  const saveBtn = h(
    "button",
    {
      class: "btn btn-primary",
      onClick: () => {
        const d = load();
        const existing = d.documents.find((x) => x.id === doc.id);
        doc.updatedAt = Date.now();
        if (existing) {
          Object.assign(existing, doc);
        } else {
          // consume the counter now
          doc.number = takeNextNumber(doc.kind);
          d.documents.unshift({ ...doc });
        }
        save(d);
        toast(`${doc.kind === "quote" ? "Angebot" : "Rechnung"} gespeichert.`);
        rerenderApp();
      },
    },
    ["💾 Speichern"]
  );

  const pdfBtn = h(
    "button",
    {
      class: "btn",
      onClick: async () => {
        try {
          const bytes = await buildInvoicePdf(doc, load().seller, {});
          triggerDownload(
            bytes,
            `${doc.kind === "quote" ? "Angebot" : "Rechnung"}_${doc.number}.pdf`,
            "application/pdf"
          );
          toast("PDF erstellt.");
        } catch (e: any) {
          console.error(e);
          toast("PDF-Fehler: " + (e?.message || e), true);
        }
      },
    },
    ["📄 PDF herunterladen"]
  );

  const xmlBtn = h(
    "button",
    {
      class: "btn",
      onClick: () => {
        try {
          const xml = buildUBL(doc, load().seller);
          triggerDownload(
            xml,
            `${doc.kind === "quote" ? "Angebot" : "XRechnung"}_${doc.number}.xml`,
            "application/xml"
          );
          toast("E-Rechnung (XML) erstellt.");
        } catch (e: any) {
          console.error(e);
          toast("XML-Fehler: " + (e?.message || e), true);
        }
      },
    },
    ["🔖 E-Rechnung (XML)"]
  );

  const zugferdBtn = h(
    "button",
    {
      class: "btn",
      onClick: async () => {
        if (!pro) return showUpgrade("ZUGFeRD-PDF (XML im PDF eingebettet)");
        try {
          const bytes = await buildInvoicePdf(doc, load().seller, {
            embedXml: true,
          });
          triggerDownload(
            bytes,
            `ZUGFeRD_${doc.number}.pdf`,
            "application/pdf"
          );
          toast("ZUGFeRD-PDF mit eingebetteter XML erstellt.");
        } catch (e: any) {
          console.error(e);
          toast("ZUGFeRD-Fehler: " + (e?.message || e), true);
        }
      },
    },
    [
      "🧬 ZUGFeRD-PDF ",
      h("span", { class: "pro-badge" }, ["Pro"]),
    ]
  );

  const actions: HTMLElement[] = [saveBtn, pdfBtn, xmlBtn, zugferdBtn];

  // Quote -> convert to invoice
  if (doc.kind === "quote") {
    actions.push(
      h(
        "button",
        {
          class: "btn",
          onClick: () => {
            const inv = { ...doc };
            inv.id = uid();
            inv.kind = "invoice";
            inv.number = peekNextNumber("invoice");
            inv.issueDate = todayISO();
            inv.dueDate = addDaysISO(inv.issueDate, 14);
            inv.validUntil = "";
            inv.note = "";
            inv.items = doc.items.map((x) => ({ ...x }));
            inv.customer = { ...doc.customer };
            inv.createdAt = Date.now();
            inv.updatedAt = Date.now();
            setCurrent(inv);
            toast("Angebot in Rechnung umgewandelt — bitte speichern.");
            rerenderApp();
          },
        },
        ["➡️ In Rechnung umwandeln"]
      )
    );
  }

  return h(
    "div",
    {
      class: "card",
      style: "position:sticky;bottom:0;z-index:5;",
    },
    [h("div", { class: "inline-actions" }, actions)]
  );
}
