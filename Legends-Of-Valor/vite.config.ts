import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.png"],
      manifest: {
        name: "Legends of Valor",
        short_name: "LoV",
        description: "An epic dark fantasy browser RPG adventure",
        theme_color: "#1a0a2e",
        background_color: "#0d0118",
        display: "standalone",
        orientation: "landscape",
        start_url: "/",
        icons: [
          { src: "/favicon.png", sizes: "192x192", type: "image/png" },
          { src: "/favicon.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        // Large art assets (battle art, world map, skins) exceed Workbox's
        // 2 MiB default and would otherwise fail the production build.
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: "CacheFirst",
            options: { cacheName: "google-fonts-cache", expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
          {
            urlPattern: /^\/api\/.*/,
            handler: "NetworkFirst",
            options: { cacheName: "api-cache", networkTimeoutSeconds: 10 },
          },
        ],
      },
    }),
    // Replit-only dev tools — skipped automatically outside Replit.
    // Wrapped in try/catch so a missing optional package never breaks the build.
    ...(process.env.NODE_ENV !== "production" &&
    process.env.REPL_ID !== undefined
      ? await (async () => {
          try {
            return [
              // @ts-ignore — optional Replit dev plugin, types not bundled
              await import("@replit/vite-plugin-runtime-error-modal").then((m) => m.default()),
              // @ts-ignore — optional Replit dev plugin, types not bundled
              await import("@replit/vite-plugin-cartographer").then((m) => m.cartographer()),
              // @ts-ignore — optional Replit dev plugin, types not bundled
              await import("@replit/vite-plugin-dev-banner").then((m) => m.devBanner()),
            ];
          } catch {
            return [];
          }
        })()
      : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
  },
  server: {
    host: "0.0.0.0",
    port: 5000,
    strictPort: true,
    allowedHosts: true,
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
});
