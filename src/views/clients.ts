// Saved clients (Kunden) management.

import { h, clear, toast, modal } from "../ui";
import { load, save, uid } from "../store";
import type { Customer } from "../types";

export function renderClients(root: HTMLElement, rerenderApp: () => void) {
  const data = load();
  clear(root);

  root.appendChild(
    h("div", { class: "topbar" }, [
      h("div", {}, [
        h("h1", { class: "page-title" }, ["Kunden"]),
        h("p", { class: "page-sub" }, [
          `${data.customers.length} gespeicherte Kunden`,
        ]),
      ]),
      h("div", { class: "topbar-actions" }, [
        h(
          "button",
          { class: "btn btn-primary", onClick: () => editClient(null, rerenderApp) },
          ["+ Neuer Kunde"]
        ),
      ]),
    ])
  );

  if (!data.customers.length) {
    root.appendChild(
      h("div", { class: "card" }, [
        h("div", { class: "empty" }, [
          h("div", { class: "big" }, ["👥"]),
          h("h3", {}, ["Noch keine Kunden"]),
          h("p", {}, [
            "Speichern Sie Kunden einmal und wählen Sie sie beim Erstellen einer Rechnung schnell aus.",
          ]),
        ]),
      ])
    );
    return;
  }

  const list = h("div", { class: "list" });
  for (const c of data.customers) {
    list.appendChild(
      h("div", { class: "list-item" }, [
        h("div", { class: "li-main" }, [
          h("div", { class: "li-title" }, [c.name || "(ohne Name)"]),
          h("div", { class: "li-sub" }, [
            [c.addressLine, `${c.zip} ${c.city}`.trim(), c.email]
              .filter(Boolean)
              .join(" · "),
          ]),
        ]),
        h("div", { class: "li-actions" }, [
          h(
            "button",
            { class: "btn btn-sm", onClick: () => editClient(c, rerenderApp) },
            ["Bearbeiten"]
          ),
          h(
            "button",
            {
              class: "btn btn-sm btn-danger",
              onClick: () => {
                const d = load();
                d.customers = d.customers.filter((x) => x.id !== c.id);
                save(d);
                toast("Kunde gelöscht.");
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

function editClient(existing: Customer | null, rerenderApp: () => void) {
  const c: Customer = existing
    ? { ...existing }
    : {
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
  const bind = (k: keyof Customer) => (e: any) => ((c as any)[k] = e.target.value);

  modal((close) =>
    h("div", {}, [
      h("h2", {}, [existing ? "Kunde bearbeiten" : "Neuer Kunde"]),
      h("div", { class: "grid" }, [
        fld("Name / Firma", h("input", { type: "text", value: c.name, onInput: bind("name") })),
        fld("Ansprechpartner", h("input", { type: "text", value: c.contact, onInput: bind("contact") })),
        fld("Straße & Hausnr.", h("input", { type: "text", value: c.addressLine, onInput: bind("addressLine") })),
        h("div", { class: "grid grid-3" }, [
          fld("PLZ", h("input", { type: "text", value: c.zip, onInput: bind("zip") })),
          fld("Ort", h("input", { type: "text", value: c.city, onInput: bind("city") })),
          fld("Land", h("input", { type: "text", value: c.country, onInput: bind("country") })),
        ]),
        fld("E-Mail", h("input", { type: "email", value: c.email, onInput: bind("email") })),
        fld("USt-IdNr.", h("input", { type: "text", value: c.vatId, onInput: bind("vatId") })),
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
                if (!c.name) return toast("Name ist erforderlich.", true);
                const d = load();
                const ex = d.customers.find((x) => x.id === c.id);
                if (ex) Object.assign(ex, c);
                else d.customers.push(c);
                save(d);
                close();
                toast("Kunde gespeichert.");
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
