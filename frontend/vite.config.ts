import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tailwindcss(), react()],
  // Keep third-party runtime code in its own cacheable chunk. Static imports
  // stay synchronous; no change to the Firebase guard or route mounting.
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: { groups: [{ name: 'vendor', test: /[\\/]node_modules[\\/]/ }] },
      },
    },
  },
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
