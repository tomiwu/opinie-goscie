import { defineConfig, devices } from "@playwright/test";
import {
  ENDPOINT_PREVIEW_BASE,
  ENDPOINT_PREVIEW_PORT,
  FEEDBACK_ENDPOINT,
} from "./e2e/feedbackEndpoint";

const PREVIEW_PORT = 4173;
const PREVIEW_BASE = `http://localhost:${PREVIEW_PORT}`;

const mobileChrome = {
  ...devices["Desktop Chrome"],
  viewport: { width: 390, height: 844 },
};

export default defineConfig({
  testDir: "e2e",
  reporter: [["list"], ["html", { open: "never" }]],
  use: { ...mobileChrome, baseURL: PREVIEW_BASE },
  webServer: [
    {
      name: "guest",
      command: `npx vite preview --port ${PREVIEW_PORT} --strictPort --bypass-lock`,
      url: PREVIEW_BASE,
      reuseExistingServer: !process.env["CI"],
    },
    {
      name: "endpoint",
      command: [
        "npx vite build --outDir dist/web-endpoint --bypass-lock",
        `npx vite preview --outDir dist/web-endpoint --host 127.0.0.1 --port ${ENDPOINT_PREVIEW_PORT} --strictPort --bypass-lock`,
      ].join(" && "),
      url: ENDPOINT_PREVIEW_BASE,
      reuseExistingServer: false,
      timeout: 120_000,
      env: { VITE_FEEDBACK_ENDPOINT: FEEDBACK_ENDPOINT },
    },
  ],
  projects: [
    { name: "guest", grepInvert: /@endpoint/ },
    {
      name: "guest-endpoint",
      grep: /@endpoint/,
      use: { baseURL: ENDPOINT_PREVIEW_BASE },
    },
  ],
});
