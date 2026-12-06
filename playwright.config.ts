import { defineConfig, devices } from "@playwright/test";
import {
  ENDPOINT_PREVIEW_BASE,
  ENDPOINT_PREVIEW_PORT,
  FEEDBACK_ENDPOINT,
} from "./e2e/feedbackEndpoint";

const PREVIEW_PORT = 4173;
export default defineConfig({
  testDir: "e2e",
  reporter: [["list"], ["html", { open: "never" }]],
  fullyParallel: false,
  workers: 1,
  use: { baseURL: `http://localhost:${PREVIEW_PORT}` },
  projects: [
    {
      name: "guest",
      grepInvert: /@endpoint/,
      use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 } },
      // @ts-expect-error Playwright 1.65 supports project webServer; svelte-check types lag.
      webServer: {
        command: `npx vite preview --port ${PREVIEW_PORT} --strictPort --bypass-lock`,
        url: `http://localhost:${PREVIEW_PORT}`,
        reuseExistingServer: !process.env["CI"],
      },
    },
    {
      name: "guest-endpoint",
      grep: /@endpoint/,
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        baseURL: ENDPOINT_PREVIEW_BASE,
      },
      dependencies: ["guest"],
      // @ts-expect-error Playwright 1.65 supports project webServer; svelte-check types lag.
      webServer: {
        command: `VITE_FEEDBACK_ENDPOINT=${FEEDBACK_ENDPOINT} npx vite build --config vite.e2e-endpoint.config.ts && VITE_FEEDBACK_ENDPOINT=${FEEDBACK_ENDPOINT} npx vite preview --config vite.e2e-endpoint.config.ts --host 127.0.0.1 --port ${ENDPOINT_PREVIEW_PORT} --strictPort --bypass-lock`,
        url: ENDPOINT_PREVIEW_BASE,
        reuseExistingServer: false,
        timeout: 120_000,
      },
    },
  ],
});
