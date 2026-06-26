// Invoice/quote history with re-open, duplicate, delete.

import { h, clear, toast, modal } from "../ui";
import { load, save, uid } from "../store";
import type { InvoiceDoc } from "../types";
import { computeTotals } from "../totals";
import { fmtEur, fmtDate } from "../format";
import { setCurrent, newDoc } from "./editor";

export function renderHistory(
  root: HTMLElement,
  goEditor: () => void,
  rerenderApp: () => void
) {
  const data = load();
  clear(root);

  root.appendChild(
    h("div", { class: "topbar" }, [
      h("div", {}, [
        h("h1", { class: "page-title" }, ["Verlauf"]),
        h("p", { class: "page-sub" }, [
          `${data.documents.length} Belege · lokal gespeichert`,
        ]),
      ]),
      h("div", { class: "topbar-actions" }, [
        h(
          "button",
          {
            class: "btn btn-primary",
            onClick: () => {
              setCurrent(newDoc("invoice"));
              goEditor();
            },
          },
          ["+ Neue Rechnung"]
        ),
      ]),
    ])
  );

  if (!data.documents.length) {
    root.appendChild(
      h("div", { class: "card" }, [
        h("div", { class: "empty" }, [
          h("div", { class: "big" }, ["🧾"]),
          h("h3", {}, ["Noch keine Belege"]),
          h("p", {}, [
            "Erstellen Sie Ihre erste Rechnung oder ein Angebot. Alles bleibt lokal auf diesem Gerät.",
          ]),
        ]),
      ])
    );
    return;
  }

  const list = h("div", { class: "list" });
  for (const doc of data.documents) {
    list.appendChild(historyRow(doc, goEditor, rerenderApp));
  }
  root.appendChild(h("div", { class: "card" }, [list]));
}

function historyRow(
  doc: InvoiceDoc,
  goEditor: () => void,
  rerenderApp: () => void
): HTMLElement {
  const t = computeTotals(doc);
  const isQuote = doc.kind === "quote";

  const open = () => {
    setCurrent(JSON.parse(JSON.stringify(doc)));
    goEditor();
  };

  const duplicate = () => {
    const d = load();
    const copy: InvoiceDoc = JSON.parse(JSON.stringify(doc));
    copy.id = uid();
    copy.number = doc.number + "-Kopie";
    copy.createdAt = Date.now();
    copy.updatedAt = Date.now();
    d.documents.unshift(copy);
    save(d);
    toast("Beleg dupliziert.");
    rerenderApp();
  };

  const del = () => {
    modal((close) =>
      h("div", {}, [
        h("h2", {}, ["Beleg löschen?"]),
        h("p", { class: "muted" }, [
          `${isQuote ? "Angebot" : "Rechnung"} ${doc.number} wird endgültig entfernt.`,
        ]),
        h(
          "div",
          { style: "display:flex;gap:8px;justify-content:flex-end;margin-top:16px;" },
          [
            h("button", { class: "btn", onClick: close }, ["Abbrechen"]),
            h(
              "button",
              {
                class: "btn btn-danger",
                onClick: () => {
                  const d = load();
                  d.documents = d.documents.filter((x) => x.id !== doc.id);
                  save(d);
                  close();
                  toast("Beleg gelöscht.");
                  rerenderApp();
                },
              },
              ["Löschen"]
            ),
          ]
        ),
      ])
    );
  };

  return h("div", { class: "list-item" }, [
    h(
      "span",
      { class: `tag ${isQuote ? "tag-quote" : "tag-invoice"}` },
      [isQuote ? "Angebot" : "Rechnung"]
    ),
    h("div", { class: "li-main", style: "cursor:pointer;", onClick: open }, [
      h("div", { class: "li-title" }, [
        `${doc.number} — ${doc.customer.name || "(ohne Kunde)"}`,
      ]),
      h("div", { class: "li-sub" }, [
        `${fmtDate(doc.issueDate)}${
          doc.kleinunternehmer ? " · §19 UStG" : ""
        }`,
      ]),
    ]),
    h("div", { class: "li-amount" }, [fmtEur(t.gross)]),
    h("div", { class: "li-actions" }, [
      h("button", { class: "btn btn-sm", title: "Öffnen", onClick: open }, ["Öffnen"]),
      h("button", { class: "btn btn-sm", title: "Duplizieren", onClick: duplicate }, ["⧉"]),
      h("button", { class: "btn btn-sm btn-danger", title: "Löschen", onClick: del }, ["🗑"]),
    ]),
  ]);
}
