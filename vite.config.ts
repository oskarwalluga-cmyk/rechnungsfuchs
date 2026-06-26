import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "./",
  server: {
    port: Number(process.env.PORT) || 5173,
    strictPort: false,
  },
  build: {
    target: "es2020",
    outDir: "dist",
  },
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "icon.svg"],
      manifest: {
        name: "Rechnungsfuchs — Rechnungen & E-Rechnungen",
        short_name: "Rechnungsfuchs",
        description:
          "Rechnungen & E-Rechnungen (ZUGFeRD/XRechnung) erstellen — komplett lokal, DSGVO-sicher, ohne Cloud.",
        theme_color: "#ea7317",
        background_color: "#0f172a",
        display: "standalone",
        lang: "de",
        start_url: "./",
        scope: "./",
        icons: [
          {
            src: "icon.svg",
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2}"],
        navigateFallback: "index.html",
      },
    }),
  ],
});
