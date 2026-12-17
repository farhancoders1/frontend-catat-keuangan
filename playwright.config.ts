import path from "node:path";
import { defineConfig } from "@playwright/test";

/**
 * E2E butuh: backend (repo sebelah, default ../backend) dan PostgreSQL khusus tes.
 *   E2E_DATABASE_URL="postgresql://user:pass@localhost:5432/catat_e2e" npm run e2e
 * PERINGATAN: database akan di-RESET setiap kali tes dimulai (nama DB wajib mengandung "e2e" atau "test").
 */
export const BACKEND_DIR = path.resolve(process.env.E2E_BACKEND_DIR ?? "../backend");
export const DATABASE_URL = process.env.E2E_DATABASE_URL ?? "postgresql://postgres@localhost:5432/catat_e2e?schema=public";
export const MAIL_LOG = path.join(BACKEND_DIR, "mail.e2e.log");
const API_PORT = 4010;
const WEB_PORT = 5180;

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["html", { open: "never", outputFolder: "e2e-report" }]],
  outputDir: "e2e-results",
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    channel: process.env.E2E_BROWSER ?? "msedge", // pakai browser terpasang; ganti ke "chrome" bila perlu
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "id-ID",
    timezoneId: "Asia/Jakarta",
    acceptDownloads: true,
  },
  webServer: [
    {
      command: "npx tsx src/server.ts",
      cwd: BACKEND_DIR,
      url: `http://localhost:${API_PORT}/health`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: { PORT: String(API_PORT), DATABASE_URL, NODE_ENV: "development", AUTH_RATE_LIMIT: "1000", MAIL_LOG_FILE: MAIL_LOG,
        JWT_ACCESS_SECRET: "e2e-secret-e2e-secret-e2e-secret-123", APP_URL: `http://localhost:${WEB_PORT}`, CORS_ORIGIN: `http://localhost:${WEB_PORT}` },
    },
    {
      command: `npx vite --port ${WEB_PORT} --strictPort`,
      url: `http://localhost:${WEB_PORT}`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: { VITE_PROXY_TARGET: `http://localhost:${API_PORT}` },
    },
  ],
});
