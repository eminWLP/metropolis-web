import { defineConfig } from "vite";

// M0 iskele: base "./" — çıktı herhangi bir statik sunucudan çalışsın.
export default defineConfig({
  base: "./",
  build: {
    target: "es2022",
    sourcemap: false
  },
  server: {
    port: 5173,
    strictPort: true
  }
});
