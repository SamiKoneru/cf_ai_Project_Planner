import { cloudflare } from "@cloudflare/vite-plugin";
import babel from "@rolldown/plugin-babel";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

function decoratorPreset() {
  return {
    preset: () => ({
      plugins: [["@babel/plugin-proposal-decorators", { version: "2023-11" }]],
    }),
    rolldown: {
      filter: { code: "@" },
    },
  };
}

export default defineConfig({
  plugins: [
    babel({ presets: [decoratorPreset()] }),
    react(),
    cloudflare(),
  ],
});
