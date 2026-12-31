# Golden references

Lossless PNG captures of the [Doce Bagunça Canva preview](https://canva.link/gl4oyrvpbtibzf2), pages **1–7**, at **1400×900 CSS pixels** (`deviceScaleFactor: 1`).

| File | Canva pager |
|------|-------------|
| `page-01.png` | 1/7 — início / hero |
| `page-02.png` | 2/7 — sobre |
| `page-03.png` | 3/7 — acervo |
| `page-04.png` | 4/7 — galeria (upper) |
| `page-05.png` | 5/7 — galeria (lower) |
| `page-06.png` | 6/7 — orçamentos |
| `page-07.png` | 7/7 — footer |

Regenerate with `pnpm visual:capture-refs` (`scripts/capture-canva-references.mjs`). Committed PNGs must come from Playwright capture at 1400px width — do not substitute Library preview files unless you re-capture and verify dimensions.

**Do not edit references to make visual compare pass** — fix site CSS/HTML instead.

## Playwright capture method (Worker A, 2026-12-31)

The committed `page-*.png` set was captured with Chromium (Playwright), not copied from Project Library assets.

1. **Viewport:** `{ width: 1400, height: 900 }`, `deviceScaleFactor: 1`.
2. **URL:** `https://canva.link/gl4oyrvpbtibzf2` — accept cookies (`#onetrust-accept-btn-handler` or “Accept all cookies”).
3. **Paging:** Navigate pager **1/7** … **7/7** via **Next page** / **Previous page** (read `n/7` label); ~2.5s settle after each change.
4. **Chrome:** Optional CSS injection to hide viewer chrome; screenshot targets the design canvas.
5. **Screenshot:** `page.screenshot({ clip })` on `[data-testid="design-canvas"]` (fallback: `main` / `[role="main"]`) when width ≥ 1200px, else clip `{ x: 0, y: 52, width: 1400, height: 848 }` below the toolbar.

Each output file is **1400×900** RGB PNG (`file page-0N.png`).