import sharp from "sharp";

/**
 * @param {import('playwright').Page} page
 * @param {string} selector
 */
async function screenshotElement(page, selector) {
  const loc = page.locator(selector).first();
  await loc.waitFor({ state: "visible", timeout: 30_000 });
  return loc.screenshot({ animations: "disabled" });
}

/**
 * @param {Buffer[]} buffers
 */
async function stitchVertical(buffers) {
  const images = await Promise.all(
    buffers.map((b) => sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true })),
  );
  const width = Math.max(...images.map((i) => i.info.width));
  let height = 0;
  for (const img of images) {
    height += img.info.height;
  }
  const canvas = sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  });
  const composites = [];
  let top = 0;
  for (const img of images) {
    const { data, info } = img;
    const padded =
      info.width === width
        ? data
        : await sharp(data, {
            raw: { width: info.width, height: info.height, channels: 4 },
          })
            .extend({
              left: 0,
              right: width - info.width,
              background: { r: 0, g: 0, b: 0, alpha: 0 },
            })
            .raw()
            .toBuffer();
    composites.push({
      input: padded,
      raw: { width, height: info.height, channels: 4 },
      top,
      left: 0,
    });
    top += info.height;
  }
  return canvas.composite(composites).png().toBuffer();
}

/**
 * @param {Buffer} buffer
 * @param {{ region?: 'topHalf' | 'bottomHalf', x?: number, y?: number, width?: number, height?: number }} clip
 */
export async function applyClip(buffer, clip) {
  if (!clip) return buffer;
  const meta = await sharp(buffer).metadata();
  const w = meta.width ?? 0;
  const h = meta.height ?? 0;
  if (clip.region === "topHalf") {
    return sharp(buffer).extract({ left: 0, top: 0, width: w, height: Math.floor(h / 2) }).png().toBuffer();
  }
  if (clip.region === "bottomHalf") {
    const half = Math.floor(h / 2);
    return sharp(buffer)
      .extract({ left: 0, top: h - half, width: w, height: half })
      .png()
      .toBuffer();
  }
  if (
    typeof clip.x === "number" &&
    typeof clip.y === "number" &&
    typeof clip.width === "number" &&
    typeof clip.height === "number"
  ) {
    return sharp(buffer).extract(clip).png().toBuffer();
  }
  return buffer;
}

const STYLE_ID = "visual-compare-injected";

async function resetCaptureStyles(page) {
  await page.evaluate((id) => document.getElementById(id)?.remove(), STYLE_ID);
}

async function applyCaptureStyles(page, entry) {
  await resetCaptureStyles(page);
  const rules = [
    "* { animation: none !important; transition: none !important; scroll-behavior: auto !important; }",
    ".skip-link { display: none !important; }",
  ];
  if (entry.hideHeader) {
    rules.push(".site-header { display: none !important; }");
  }
  if (rules.length) {
    await page.addStyleTag({ content: rules.join("\n"), id: STYLE_ID });
  }
}

async function scrollForEntry(page, entry) {
  if (typeof entry.scrollY === "number") {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), entry.scrollY);
    return;
  }
  if (!entry.scrollSelector) return;

  if (entry.scrollBlock === "galeria-bottom") {
    await page.evaluate((sel) => {
      const el = document.querySelector(sel || "#galeria");
      if (!el) return;
      const y = el.getBoundingClientRect().top + window.scrollY + el.offsetHeight - window.innerHeight;
      window.scrollTo({ top: Math.max(0, y), behavior: "instant" });
    }, entry.scrollSelector);
    return;
  }

  if (entry.scrollBlock === "section-bottom") {
    await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return;
      const y = el.getBoundingClientRect().top + window.scrollY + el.offsetHeight - window.innerHeight;
      window.scrollTo({ top: Math.max(0, y), behavior: "instant" });
    }, entry.scrollSelector);
    return;
  }

  if (entry.scrollBlock === "section-top") {
    await page.evaluate(
      ({ sel, offset }) => {
        const el = document.querySelector(sel);
        if (!el) return;
        const y = el.getBoundingClientRect().top + window.scrollY + (offset ?? 0);
        window.scrollTo({ top: Math.round(y), behavior: "instant" });
      },
      { sel: entry.scrollSelector, offset: entry.scrollYOffset ?? 0 },
    );
    await page.waitForTimeout(120);
    return;
  }

  await page.evaluate(
    ({ sel, block }) => {
      document.querySelector(sel)?.scrollIntoView({ block: block || "start", inline: "nearest" });
    },
    { sel: entry.scrollSelector, block: entry.scrollBlock ?? "start" },
  );
}

/**
 * @param {import('playwright').Page} page
 * @param {{ capture?: string, selector?: string, selectors?: string[], clip?: object, hideHeader?: boolean, scrollY?: number, scrollSelector?: string, scrollBlock?: string }} entry
 */
export async function captureManifestEntry(page, entry) {
  const useViewport = entry.capture === "viewport" || (!entry.selector && !entry.selectors?.length);

  if (useViewport) {
    await applyCaptureStyles(page, entry);
    await scrollForEntry(page, entry);
    await page.waitForTimeout(200);
    const buffer = await page.screenshot({ type: "png", animations: "disabled" });
    await resetCaptureStyles(page);
    return buffer;
  }

  await applyCaptureStyles(page, entry);
  let buffer;
  if (entry.selectors?.length) {
    const parts = [];
    for (const sel of entry.selectors) {
      parts.push(await screenshotElement(page, sel));
    }
    buffer = await stitchVertical(parts);
  } else if (entry.selector) {
    buffer = await screenshotElement(page, entry.selector);
  } else {
    throw new Error(`Entry ${entry.id} needs capture viewport or selector(s)`);
  }
  await resetCaptureStyles(page);
  return applyClip(buffer, entry.clip);
}