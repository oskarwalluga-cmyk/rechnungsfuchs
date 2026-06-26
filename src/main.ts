import "./styles.css";
import { h, clear, applyTheme, cycleTheme } from "./ui";
import { load, save } from "./store";
import { isPro } from "./pro";
import { renderEditor, newDoc, setCurrent, getCurrent } from "./views/editor";
import { renderHistory } from "./views/history";
import { renderClients } from "./views/clients";
import { renderCatalog } from "./views/catalog";
import { renderProfile } from "./views/profile";
import { renderData } from "./views/data";
import { showUpgrade } from "./views/upgrade";

type Route = "editor" | "history" | "clients" | "catalog" | "profile" | "data";
let route: Route = "editor";

applyTheme();

const NAV: { id: Route; label: string; ico: string }[] = [
  { id: "editor", label: "Editor", ico: "✏️" },
  { id: "history", label: "Verlauf", ico: "🗂️" },
  { id: "clients", label: "Kunden", ico: "👥" },
  { id: "catalog", label: "Katalog", ico: "📚" },
  { id: "profile", label: "Mein Profil", ico: "🏢" },
  { id: "data", label: "Daten & Datenschutz", ico: "🔒" },
];

function go(r: Route) {
  route = r;
  render();
}

function render() {
  const app = document.getElementById("app")!;
  clear(app);

  const sidebar = buildSidebar();
  const main = h("main", { class: "main", id: "main-content" });
  const content = h("div", { id: "view-root" });
  main.appendChild(content);
  main.appendChild(buildFooter());

  app.appendChild(h("div", { class: "app" }, [sidebar, main]));

  renderView(content);
}

function buildSidebar(): HTMLElement {
  const navButtons = NAV.map((item) =>
    h(
      "button",
      {
        class: "nav-btn" + (route === item.id ? " active" : ""),
        onClick: () => go(item.id),
        "aria-current": route === item.id ? "page" : undefined,
      },
      [h("span", { class: "ico" }, [item.ico]), h("span", {}, [item.label])]
    )
  );

  const theme = load().settings.theme;
  const themeIco = theme === "dark" ? "🌙" : theme === "light" ? "☀️" : "🖥️";
  const themeBtn = h(
    "button",
    {
      class: "nav-btn",
      title: "Design wechseln (Hell / Dunkel / System)",
      onClick: () => {
        cycleTheme();
        render();
      },
    },
    [
      h("span", { class: "ico" }, [themeIco]),
      h("span", {}, [
        `Design: ${theme === "dark" ? "Dunkel" : theme === "light" ? "Hell" : "System"}`,
      ]),
    ]
  );

  const proBtn = isPro()
    ? h("div", { class: "privacy-badge", style: "color:var(--accent);font-weight:700;" }, [
        h("span", { class: "lock" }, ["🦊"]),
        h("span", {}, ["Pro aktiv — danke!"]),
      ])
    : h(
        "button",
        {
          class: "nav-btn",
          style: "color:var(--accent);font-weight:700;",
          onClick: () => showUpgrade(),
        },
        [h("span", { class: "ico" }, ["⭐"]), h("span", {}, ["Pro freischalten"])]
      );

  return h("aside", { class: "sidebar" }, [
    h("div", { class: "brand" }, [
      h("img", { src: "./icon.svg", alt: "Rechnungsfuchs Logo" }),
      h("div", {}, [
        h("div", { class: "brand-name" }, ["Rechnungsfuchs"]),
        h("div", { class: "brand-sub" }, ["lokal · DSGVO-sicher"]),
      ]),
    ]),
    ...navButtons,
    h("div", { class: "divider" }),
    themeBtn,
    proBtn,
    h("div", { class: "sidebar-spacer" }),
    h("div", { class: "privacy-badge" }, [
      h("span", { class: "lock" }, ["🔒"]),
      h("span", {}, ["100 % lokal — keine Cloud, kein Konto, kein Tracking."]),
    ]),
  ]);
}

function buildFooter(): HTMLElement {
  return h("footer", { class: "app-footer" }, [
    h("div", {}, [
      "Rechnungsfuchs · E-Rechnungen (ZUGFeRD/XRechnung) komplett lokal · ",
      h("strong", {}, ["Made by Oskar Walluga"]),
    ]),
    h("div", { class: "muted", style: "margin-top:4px;font-size:11.5px;" }, [
      "Hinweis: keine Steuerberatung. Bitte Pflichtangaben mit Ihrem Steuerberater abstimmen.",
    ]),
  ]);
}

function renderView(content: HTMLElement) {
  const rerenderApp = () => render();
  switch (route) {
    case "editor":
      if (!getCurrent()) setCurrent(newDoc("invoice"));
      renderEditor(content, rerenderApp);
      break;
    case "history":
      renderHistory(content, () => go("editor"), rerenderApp);
      break;
    case "clients":
      renderClients(content, rerenderApp);
      break;
    case "catalog":
      renderCatalog(content, rerenderApp);
      break;
    case "profile":
      renderProfile(content, rerenderApp);
      break;
    case "data":
      renderData(content, rerenderApp);
      break;
  }
}

// First-run: ensure data object exists.
load();
render();

// PWA service worker registration (vite-plugin-pwa virtual module).
if ("serviceWorker" in navigator) {
  import("virtual:pwa-register")
    .then(({ registerSW }) => {
      registerSW({ immediate: true });
    })
    .catch(() => {
      /* dev / unsupported — ignore */
    });
}
