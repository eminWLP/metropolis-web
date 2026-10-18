import { defineConfig } from "@playwright/test";

// M0 iskele: test dosyası yok; tarayıcı kurulumu ayrı yapılır ("npx playwright install").
export default defineConfig({
  testDir: "./tests/e2e",
  use: {
    baseURL: "http://localhost:5173"
  }
});
