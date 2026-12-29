import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tailwindcss(), react()],
  // Development only: use the team's hosted auth API. No privileged
  // Google Cloud credentials or approval-list copies on developer machines.
  server: {
    host: "localhost",
    port: 5173,
    strictPort: true,
    proxy: {
      "/api/access": {
        target: "https://safehouse-team-preview.vercel.app",
        changeOrigin: true,
        configure(proxy) {
          proxy.on("proxyReq", (outgoing, incoming) => {
            if (incoming.method === "POST" && incoming.headers.origin === "http://localhost:5173") {
              outgoing.setHeader("origin", "https://safehouse-team-preview.vercel.app");
            }
          });
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});
