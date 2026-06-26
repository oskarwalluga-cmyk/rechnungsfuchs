// Shared small UI helpers: element factory, icons, toast, modal, theme.

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, any> = {},
  children: (Node | string)[] = []
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "html") el.innerHTML = v;
    else if (k.startsWith("on") && typeof v === "function") {
      el.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (k === "dataset") {
      Object.assign(el.dataset, v);
    } else if (k in el && k !== "list") {
      try {
        (el as any)[k] = v;
      } catch {
        el.setAttribute(k, String(v));
      }
    } else {
      el.setAttribute(k, String(v));
    }
  }
  for (const c of children) {
    el.append(typeof c === "string" ? document.createTextNode(c) : c);
  }
  return el;
}

export function clear(el: HTMLElement) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

let toastEl: HTMLElement | null = null;
let toastTimer: any = null;
export function toast(msg: string, isError = false) {
  if (!toastEl) {
    toastEl = h("div", { class: "toast" });
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = msg;
  toastEl.className = "toast show" + (isError ? " error" : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    if (toastEl) toastEl.className = "toast";
  }, 2600);
}

export function modal(content: (close: () => void) => HTMLElement) {
  const backdrop = h("div", { class: "modal-backdrop" });
  const close = () => backdrop.remove();
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });
  document.addEventListener(
    "keydown",
    function esc(e) {
      if (e.key === "Escape") {
        close();
        document.removeEventListener("keydown", esc);
      }
    }
  );
  const box = h("div", { class: "modal" }, [content(close)]);
  backdrop.appendChild(box);
  document.body.appendChild(backdrop);
  return close;
}

// ---- Theme handling ----
import { load, save } from "./store";

export function applyTheme() {
  const t = load().settings.theme;
  const sysDark =
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = t === "dark" || (t === "system" && sysDark);
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
}

export function cycleTheme(): "light" | "dark" | "system" {
  const d = load();
  const order: ("light" | "dark" | "system")[] = ["light", "dark", "system"];
  const idx = order.indexOf(d.settings.theme);
  d.settings.theme = order[(idx + 1) % order.length];
  save(d);
  applyTheme();
  return d.settings.theme;
}

if (window.matchMedia) {
  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", () => applyTheme());
}
