import { defineConfig } from "@playwright/test";

// Noonshift runs on port 3100.
const PORT = 3100;

export default defineConfig({
  testDir: ".",
  timeout: 120_000,
  workers: 1,
  use: { baseURL: `http://localhost:${PORT}`, viewport: { width: 1440, height: 900 }, launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } },
  webServer: { command: `npx next start -p ${PORT}`, cwd: "..", url: `http://localhost:${PORT}`, reuseExistingServer: true, timeout: 120_000 },
});
