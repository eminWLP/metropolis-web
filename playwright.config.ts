import { defineConfig } from "@playwright/test";

// E2E: dev sunucusunu otomatik başlatır; reuse sayesinde elle başlatılan 5173'e bağlanır.
export default defineConfig({
  testDir: "./tests/e2e",
  use: {
    baseURL: "http://localhost:5173"
  },
  webServer: {
    command: "npm run dev -- --port 5173 --strictPort",
    url: "http://localhost:5173",
    reuseExistingServer: true,
    timeout: 60000
  }
});
