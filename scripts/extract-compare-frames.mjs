#!/usr/bin/env node
/**
 * Crop manifest compare regions from golden references → assets/visual-frames/.
 */
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { repoRoot } from "./lib/static-server.mjs";

const root = repoRoot();
const manifest = JSON.parse(
  await readFile(path.join(root, "visual/compare-manifest.json"), "utf8"),
);
const clip = manifest.referenceCompareClip ?? {
  left: 0,
  top: 60,
  width: 1400,
  height: 775,
};
const outDir = path.join(root, "assets/visual-frames");
await mkdir(outDir, { recursive: true });

for (const entry of manifest.entries) {
  const refPath = path.join(root, entry.reference);
  const outPath = path.join(outDir, `${entry.id}-compare.png`);
  await sharp(refPath)
    .extract({
      left: clip.left,
      top: clip.top,
      width: clip.width,
      height: clip.height,
    })
    .png()
    .toFile(outPath);
  console.log(`${entry.id} → ${path.relative(root, outPath)}`);
}