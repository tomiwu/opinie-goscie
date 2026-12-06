import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

export default defineConfig({
  publicDir: "static",
  plugins: [svelte()],
  build: { outDir: "dist/web-endpoint", emptyOutDir: true },
});
