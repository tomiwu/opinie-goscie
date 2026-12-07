import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

describe("GitHub Pages base path", () => {
  let outDir = "";

  afterEach(async () => {
    if (outDir) await rm(outDir, { recursive: true, force: true });
  });

  it("writes asset URLs under /opinie-goscie/ when BASE_PATH is set", async () => {
    outDir = await mkdtemp(join(tmpdir(), "pages-base-"));
    execFileSync("npx", ["vite", "build", "--outDir", outDir, "--emptyOutDir"], {
      env: { ...process.env, BASE_PATH: "/opinie-goscie/" },
      stdio: "pipe",
    });
    const html = await readFile(join(outDir, "index.html"), "utf8");
    expect(html).toContain("/opinie-goscie/assets/");
    expect(html).not.toMatch(/(?:src|href)="\/assets\//);
  });
});
