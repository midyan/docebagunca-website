#!/usr/bin/env node
import { chromium } from "playwright";
import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import path from "node:path";
import { captureManifestEntry } from "./lib/screenshot-section.mjs";
import { comparePngBuffers } from "./lib/pixel-diff.mjs";
import { repoRoot, startStaticServer } from "./lib/static-server.mjs";

const root = repoRoot();
const manifestPath = path.join(root, "visual/compare-manifest.json");
const outputLatest = path.join(root, "visual/output/latest");
const outputRoot = path.join(root, "visual/output");

function parseArgs(argv) {
  const args = { mode: null, failOnDiff: false, page: null };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--fail-on-diff") args.failOnDiff = true;
    else if (a === "--page") args.page = argv[++i];
    else if (!a.startsWith("-")) positional.push(a);
  }
  args.mode = positional[0] ?? "compare";
  return args;
}

async function loadManifest() {
  const raw = await readFile(manifestPath, "utf8");
  return JSON.parse(raw);
}

function filterEntries(manifest, pageFilter) {
  if (!pageFilter) return manifest.entries;
  const id = pageFilter.startsWith("page-") ? pageFilter : `page-${String(pageFilter).padStart(2, "0")}`;
  return manifest.entries.filter((e) => e.id === id);
}

async function fileExists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function runShot(manifest, entries) {
  const server = await startStaticServer(root, 4173);
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: manifest.viewport ?? { width: 1400, height: 900 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  try {
    await page.goto(manifest.baseUrl ?? server.url, { waitUntil: "networkidle", timeout: 60_000 });
    await page.evaluate(() => document.fonts?.ready);
    await mkdir(outputLatest, { recursive: true });

    const written = [];
    for (const entry of entries) {
      const buffer = await captureManifestEntry(page, entry);
      const outPath = path.join(outputLatest, `${entry.id}.png`);
      await writeFile(outPath, buffer);
      written.push(outPath);
      console.log(`shot ${entry.id} → ${path.relative(root, outPath)}`);
    }
    return written;
  } finally {
    await browser.close();
    await server.close();
  }
}

async function runCompare(manifest, entries, failOnDiff) {
  const threshold = manifest.pixelmatchThreshold ?? 0.1;
  await mkdir(outputRoot, { recursive: true });
  const diffDir = path.join(outputRoot, "diffs");
  await mkdir(diffDir, { recursive: true });

  const latestDir = outputLatest;
  const needShot = [];
  for (const entry of entries) {
    const actualPath = path.join(latestDir, `${entry.id}.png`);
    if (!(await fileExists(actualPath))) needShot.push(entry);
  }

  if (needShot.length) {
    console.log(`Missing ${needShot.length} screenshot(s) in latest/ — capturing…`);
    await runShot(manifest, needShot.length === entries.length ? entries : needShot);
  }

  const results = [];
  let anyOver = false;
  let anyError = false;

  for (const entry of entries) {
    const refPath = path.join(root, entry.reference);
    const actualPath = path.join(latestDir, `${entry.id}.png`);
    const paths = {
      reference: path.relative(root, refPath),
      actual: path.relative(root, actualPath),
      diff: path.relative(root, path.join(diffDir, `${entry.id}-diff.png`)),
    };

    if (!(await fileExists(refPath))) {
      anyError = true;
      results.push({
        id: entry.id,
        error: `missing reference: ${paths.reference}`,
        maxDiffPercent: entry.maxDiffPercent,
        paths,
      });
      console.warn(`✗ ${entry.id}: missing reference ${paths.reference}`);
      continue;
    }

    const referencePng = await readFile(refPath);
    const actualPng = await readFile(actualPath);
    const diff = await comparePngBuffers(referencePng, actualPng, {
      threshold,
      referenceClip: entry.referenceCompareClip ?? manifest.referenceCompareClip,
      actualClip: entry.actualCompareClip ?? manifest.actualCompareClip,
    });

    const pass = diff.diffPercent <= entry.maxDiffPercent;
    if (!pass) anyOver = true;

    await writeFile(path.join(diffDir, `${entry.id}-diff.png`), diff.diffPng);
    await writeFile(path.join(latestDir, `${entry.id}-normalized.png`), diff.actualPng);

    results.push({
      id: entry.id,
      diffPixels: diff.diffPixels,
      diffPercent: Number(diff.diffPercent.toFixed(4)),
      maxDiffPercent: entry.maxDiffPercent,
      pass,
      paths,
    });

    const mark = pass ? "✓" : "✗";
    console.log(
      `${mark} ${entry.id}: ${diff.diffPercent.toFixed(2)}% (max ${entry.maxDiffPercent}%) — ${paths.diff}`,
    );
  }

  const report = {
    generatedAt: new Date().toISOString(),
    viewport: manifest.viewport,
    pixelmatchThreshold: threshold,
    results,
    summary: {
      total: results.length,
      passed: results.filter((r) => r.pass).length,
      failed: results.filter((r) => r.pass === false).length,
      errors: results.filter((r) => r.error).length,
    },
  };

  const reportPath = path.join(outputRoot, "report.json");
  await writeFile(reportPath, JSON.stringify(report, null, 2));
  console.log(`\nReport: ${path.relative(root, reportPath)}`);

  if (anyError) process.exitCode = 2;
  else if (failOnDiff && anyOver) process.exitCode = 1;

  return report;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const manifest = await loadManifest();
  const entries = filterEntries(manifest, args.page);

  if (!entries.length) {
    console.error(`No manifest entries for page filter: ${args.page}`);
    process.exit(1);
  }

  if (args.mode === "shot") {
    await runShot(manifest, entries);
    return;
  }

  if (args.mode === "compare") {
    await runCompare(manifest, entries, args.failOnDiff);
    return;
  }

  console.error(`Unknown mode: ${args.mode}. Use shot or compare.`);
  process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});