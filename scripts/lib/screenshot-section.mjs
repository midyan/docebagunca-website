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

/**
 * @param {import('playwright').Page} page
 * @param {{ selector?: string, selectors?: string[], clip?: object }} entry
 */
export async function captureManifestEntry(page, entry) {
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
    throw new Error(`Entry ${entry.id} needs selector or selectors`);
  }
  return applyClip(buffer, entry.clip);
}