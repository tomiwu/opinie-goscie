import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

export default defineConfig({
  base: process.env["BASE_PATH"] ?? "/",
  publicDir: "static",
  plugins: [svelte()],
  build: { outDir: "dist/web", emptyOutDir: true },
});
