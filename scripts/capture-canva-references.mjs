#!/usr/bin/env node
/**
 * Optional: refresh visual/reference/page-*.png from the Canva public preview.
 * Requires CANVA_PREVIEW_URL or pass as first argument.
 *
 * pnpm visual:capture-refs -- "https://canva.link/..."
 */
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { repoRoot } from "./lib/static-server.mjs";

const CANVA_DEFAULT = "https://canva.link/gl4oyrvpbtibzf2";
const VIEWPORT = { width: 1400, height: 900 };

const root = repoRoot();
const outDir = path.join(root, "visual/reference");

async function main() {
  const url = process.argv[2] ?? process.env.CANVA_PREVIEW_URL ?? CANVA_DEFAULT;
  await mkdir(outDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
  });

  try {
    await page.goto(url, { waitUntil: "networkidle", timeout: 120_000 });

    // Dismiss common cookie banners (best-effort).
    for (const label of [/accept/i, /aceitar/i, /got it/i]) {
      const btn = page.getByRole("button", { name: label });
      if (await btn.count()) {
        await btn.first().click({ timeout: 3000 }).catch(() => {});
        break;
      }
    }

    await page.addStyleTag({
      content: `
        [class*="chrome"], [data-testid*="banner"] { opacity: 0 !important; pointer-events: none !important; }
      `,
    });

    for (let n = 1; n <= 7; n++) {
      if (n > 1) {
        await page.keyboard.press("ArrowRight");
        await page.waitForTimeout(800);
      }
      const file = path.join(outDir, `page-${String(n).padStart(2, "0")}.png`);
      await page.screenshot({ path: file, fullPage: true, animations: "disabled" });
      console.log(`wrote ${path.relative(root, file)}`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});