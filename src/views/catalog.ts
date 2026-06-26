// Reusable item catalog (Leistungen/Artikel).

import { h, clear, toast, modal } from "../ui";
import { load, save, uid } from "../store";
import type { CatalogItem, VatRate } from "../types";
import { fmtEur, parseNum, fmtNum } from "../format";

export function renderCatalog(root: HTMLElement, rerenderApp: () => void) {
  const data = load();
  clear(root);

  root.appendChild(
    h("div", { class: "topbar" }, [
      h("div", {}, [
        h("h1", { class: "page-title" }, ["Katalog"]),
        h("p", { class: "page-sub" }, [
          `${data.catalog.length} gespeicherte Leistungen / Artikel`,
        ]),
      ]),
      h("div", { class: "topbar-actions" }, [
        h(
          "button",
          { class: "btn btn-primary", onClick: () => editItem(null, rerenderApp) },
          ["+ Neuer Eintrag"]
        ),
      ]),
    ])
  );

  if (!data.catalog.length) {
    root.appendChild(
      h("div", { class: "card" }, [
        h("div", { class: "empty" }, [
          h("div", { class: "big" }, ["📚"]),
          h("h3", {}, ["Katalog ist leer"]),
          h("p", {}, [
            "Häufig genutzte Leistungen einmal anlegen und beim Schreiben einer Rechnung per Klick einfügen.",
          ]),
        ]),
      ])
    );
    return;
  }

  const list = h("div", { class: "list" });
  for (const ci of data.catalog) {
    list.appendChild(
      h("div", { class: "list-item" }, [
        h("div", { class: "li-main" }, [
          h("div", { class: "li-title" }, [ci.description]),
          h("div", { class: "li-sub" }, [
            `${fmtEur(ci.unitPrice)} / ${ci.unit} · ${ci.vatRate} % USt`,
          ]),
        ]),
        h("div", { class: "li-actions" }, [
          h(
            "button",
            { class: "btn btn-sm", onClick: () => editItem(ci, rerenderApp) },
            ["Bearbeiten"]
          ),
          h(
            "button",
            {
              class: "btn btn-sm btn-danger",
              onClick: () => {
                const d = load();
                d.catalog = d.catalog.filter((x) => x.id !== ci.id);
                save(d);
                toast("Eintrag gelöscht.");
                rerenderApp();
              },
            },
            ["🗑"]
          ),
        ]),
      ])
    );
  }
  root.appendChild(h("div", { class: "card" }, [list]));
}

function fld(label: string, input: HTMLElement) {
  return h("div", { class: "field" }, [h("label", {}, [label]), input]);
}

function editItem(existing: CatalogItem | null, rerenderApp: () => void) {
  const ci: CatalogItem = existing
    ? { ...existing }
    : { id: uid(), description: "", unit: "Stk", unitPrice: 0, vatRate: 19 };

  modal((close) =>
    h("div", {}, [
      h("h2", {}, [existing ? "Eintrag bearbeiten" : "Neuer Eintrag"]),
      h("div", { class: "grid" }, [
        fld(
          "Beschreibung",
          h("input", {
            type: "text",
            value: ci.description,
            onInput: (e: any) => (ci.description = e.target.value),
          })
        ),
        h("div", { class: "grid grid-3" }, [
          fld(
            "Einheit",
            h("input", {
              type: "text",
              value: ci.unit,
              onInput: (e: any) => (ci.unit = e.target.value),
            })
          ),
          fld(
            "Einzelpreis (netto)",
            h("input", {
              type: "text",
              value: fmtNum(ci.unitPrice),
              onInput: (e: any) => (ci.unitPrice = parseNum(e.target.value)),
            })
          ),
          fld(
            "USt-Satz",
            h(
              "select",
              {
                onChange: (e: any) => (ci.vatRate = Number(e.target.value) as VatRate),
              },
              [0, 7, 19].map((r) =>
                h("option", { value: r, selected: ci.vatRate === r }, [`${r} %`])
              )
            )
          ),
        ]),
      ]),
      h(
        "div",
        { style: "display:flex;gap:8px;justify-content:flex-end;margin-top:18px;" },
        [
          h("button", { class: "btn", onClick: close }, ["Abbrechen"]),
          h(
            "button",
            {
              class: "btn btn-primary",
              onClick: () => {
                if (!ci.description)
                  return toast("Beschreibung ist erforderlich.", true);
                const d = load();
                const ex = d.catalog.find((x) => x.id === ci.id);
                if (ex) Object.assign(ex, ci);
                else d.catalog.push(ci);
                save(d);
                close();
                toast("Eintrag gespeichert.");
                rerenderApp();
              },
            },
            ["Speichern"]
          ),
        ]
      ),
    ])
  );
}
