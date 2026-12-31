import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import sharp from "sharp";

const DEFAULT_THRESHOLD = 0.1;

/**
 * Resize PNG buffer to exact width/height (cover then center-crop if aspect differs).
 * @param {Buffer} buffer
 * @param {number} width
 * @param {number} height
 */
async function fitToSize(buffer, width, height) {
  return sharp(buffer)
    .resize(width, height, { fit: "cover", position: "top" })
    .ensureAlpha()
    .png()
    .toBuffer();
}

/**
 * @param {Buffer} buffer
 * @param {{ left?: number, top?: number, width: number, height: number } | undefined} clip
 */
async function applyCompareClip(buffer, clip) {
  if (!clip) return buffer;
  const left = clip.left ?? 0;
  const top = clip.top ?? 0;
  return sharp(buffer)
    .extract({ left, top, width: clip.width, height: clip.height })
    .ensureAlpha()
    .png()
    .toBuffer();
}

/**
 * @param {Buffer} referencePng
 * @param {Buffer} actualPng
 * @param {{ threshold?: number, referenceClip?: object, actualClip?: object }} [options]
 */
export async function comparePngBuffers(referencePng, actualPng, options = {}) {
  const threshold = options.threshold ?? DEFAULT_THRESHOLD;
  let refPrepared = referencePng;
  let actualPrepared = actualPng;
  if (options.referenceClip) {
    refPrepared = await applyCompareClip(referencePng, options.referenceClip);
  }
  if (options.actualClip) {
    actualPrepared = await applyCompareClip(actualPng, options.actualClip);
  }

  const refMeta = await sharp(refPrepared).metadata();
  const refW = refMeta.width ?? 0;
  const refH = refMeta.height ?? 0;

  const actualNorm = await fitToSize(actualPrepared, refW, refH);
  const refNorm = await sharp(refPrepared).ensureAlpha().png().toBuffer();

  const img1 = PNG.sync.read(refNorm);
  const img2 = PNG.sync.read(actualNorm);
  const { width, height } = img1;
  const diff = new PNG({ width, height });

  const diffPixels = pixelmatch(img1.data, img2.data, diff.data, width, height, {
    threshold,
    includeAA: true,
  });

  const totalPixels = width * height;
  const diffPercent = totalPixels === 0 ? 0 : (diffPixels / totalPixels) * 100;

  return {
    diffPixels,
    diffPercent,
    width,
    height,
    diffPng: PNG.sync.write(diff),
    referencePng: refNorm,
    actualPng: actualNorm,
  };
}