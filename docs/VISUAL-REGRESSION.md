# Visual regression

Pixel-compare the static site against Canva preview references at **1400px** width.

## Prerequisites

```bash
pnpm install
pnpm exec playwright install chromium
```

Golden PNGs live in `visual/reference/page-01.png` … `page-07.png` (see `visual/reference/README.md`).

## Commands

| Script | What it does |
|--------|----------------|
| `pnpm visual:shot` | Screenshots each manifest section from `http://127.0.0.1:4173` → `visual/output/latest/` |
| `pnpm visual:compare` | Diffs `latest/` vs `reference/`; writes `visual/output/report.json` and `visual/output/diffs/*` |
| `pnpm visual:compare -- --fail-on-diff` | Exit code `1` if any page exceeds its threshold (CI) |
| `pnpm visual:compare -- --page 3` | Only run entry `page-03` |
| `pnpm visual:capture-refs` | Optional regen from Canva URL |

The compare script starts a local static server on port **4173** when capturing.

## Manifest

`visual/compare-manifest.json` maps each Canva page to a DOM selector (and optional clip for galeria pages 4–5). Default tolerance: **10%** (`maxDiffPercent` per entry).

Optional `referenceCompareClip` / `actualCompareClip` (and per-entry overrides) crop screenshots before diff so committed references that still include Canva viewer chrome are compared against the site content region only.

## Diff algorithm

- [pixelmatch](https://github.com/mapbox/pixelmatch) with **`threshold: 0.1`** for anti-aliasing tolerance (see `pixelmatchThreshold` in the manifest).
- Actual screenshots are resized to match reference dimensions (top-aligned cover) before compare.
- Diff heatmaps: `visual/output/diffs/page-NN-diff.png`.

## Gitignored output

`visual/output/latest/` is not committed. Commit optional snapshots under `visual/output/last-pass/` when the site passes all thresholds.

## Fix loop

1. `pnpm visual:compare -- --page N`
2. Adjust `css/styles.css` / `index.html` — **never** edit reference PNGs to pass.
3. Repeat until `diffPercent ≤ maxDiffPercent`.

Text may stay above 0% until webfonts match Canva; prioritize layout, color, and imagery.