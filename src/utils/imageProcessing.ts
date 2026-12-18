import { rgbToHex, rgbToHsv } from '../data/palettes';

/**
 * Converts any photo/image into crisp black-and-white line art via
 * grayscale conversion -> light smoothing -> Sobel edge magnitude -> cleanup threshold.
 * Pure client-side Canvas processing, works 100% offline.
 */
export function convertPhotoToLineArt(
  source: HTMLImageElement | HTMLCanvasElement,
  options: {
    detail: number; // 0 (Simple) -> 100 (Detailed)
    cleanup: number; // 0 (Soft) -> 100 (Ultra clean white background)
    maxDim?: number;
  }
): HTMLCanvasElement {
  const natW = source instanceof HTMLImageElement ? source.naturalWidth || source.width : source.width;
  const natH = source instanceof HTMLImageElement ? source.naturalHeight || source.height : source.height;
  const maxDim = options.maxDim ?? 1200;
  const scale = Math.min(1, maxDim / Math.max(natW, natH));
  const w = Math.max(160, Math.round(natW * scale));
  const h = Math.max(160, Math.round(natH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(source, 0, 0, w, h);

  const srcData = ctx.getImageData(0, 0, w, h);
  const sd = srcData.data;

  // Step 1: Grayscale
  const gray = new Float32Array(w * h);
  for (let i = 0, p = 0; i < sd.length; i += 4, p++) {
    gray[p] = sd[i] * 0.299 + sd[i + 1] * 0.587 + sd[i + 2] * 0.114;
  }

  // Step 2: Light blur to remove sensor noise so lines stay clean
  const smoothPasses = options.detail < 45 ? 2 : 1;
  let current = gray;
  for (let pass = 0; pass < smoothPasses; pass++) {
    const next = new Float32Array(w * h);
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const i = row + x;
        next[i] =
          (current[i - w - 1] +
            current[i - w] * 2 +
            current[i - w + 1] +
            current[i - 1] * 2 +
            current[i] * 4 +
            current[i + 1] * 2 +
            current[i + w - 1] +
            current[i + w] * 2 +
            current[i + w + 1]) /
          16;
      }
    }
    current = next;
  }

  // Step 3: Sobel gradient magnitude
  const out = ctx.createImageData(w, h);
  const od = out.data;

  // Higher detail lowers the edge threshold so finer textures appear
  const threshold = 115 - (options.detail / 100) * 84;
  // Higher cleanup pushes weak grays straight to pure white
  const contrastGain = 1.6 + (options.cleanup / 100) * 4.5;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const o = i * 4;

      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
        od[o] = 28;
        od[o + 1] = 26;
        od[o + 2] = 23;
        od[o + 3] = 255;
        continue;
      }

      const tl = current[i - w - 1];
      const tc = current[i - w];
      const tr = current[i - w + 1];
      const ml = current[i - 1];
      const mr = current[i + 1];
      const bl = current[i + w - 1];
      const bc = current[i + w];
      const br = current[i + w + 1];

      const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      const mag = Math.sqrt(gx * gx + gy * gy);

      let edge = 0;
      if (mag > threshold) {
        edge = Math.min(1, ((mag - threshold) / 95) * contrastGain);
      } else if (options.cleanup < 75) {
        const softFloor = threshold * (0.52 + (options.cleanup / 100) * 0.42);
        if (mag > softFloor) {
          edge = ((mag - softFloor) / Math.max(1, threshold - softFloor)) * 0.35;
        }
      }

      const shade = Math.round(255 - edge * 227);
      od[o] = shade;
      od[o + 1] = Math.max(0, shade - 1);
      od[o + 2] = Math.max(0, shade - 3);
      od[o + 3] = 255;
    }
  }

  ctx.putImageData(out, 0, 0);
  return canvas;
}

/**
 * Extracts dominant distinct colors from any photo using lightweight k-means clustering.
 */
export function extractPaletteFromImage(
  source: HTMLImageElement | HTMLCanvasElement,
  count = 8
): string[] {
  const sampleSize = 84;
  const c = document.createElement('canvas');
  c.width = sampleSize;
  c.height = sampleSize;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(source, 0, 0, sampleSize, sampleSize);
  const data = ctx.getImageData(0, 0, sampleSize, sampleSize).data;

  const pixels: [number, number, number][] = [];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 120) continue;
    pixels.push([data[i], data[i + 1], data[i + 2]]);
  }
  if (pixels.length === 0) return ['#0e7c6b', '#e86f51', '#e9c46a', '#264653'];

  // Prefer colorful mid-tone pixels when initializing centroids
  const colorful = pixels.filter(([r, g, b]) => {
    const hsv = rgbToHsv(r, g, b);
    return hsv.s > 0.14 && hsv.v > 0.12 && hsv.v < 0.96;
  });
  const pool = colorful.length >= count * 6 ? colorful : pixels;

  const centroids: [number, number, number][] = [];
  const step = Math.max(1, Math.floor(pool.length / count));
  for (let i = 0; i < count; i++) {
    const px = pool[(i * step) % pool.length];
    centroids.push([px[0], px[1], px[2]]);
  }

  // Run 7 fast k-means iterations
  for (let iter = 0; iter < 7; iter++) {
    const sums = Array.from({ length: count }, () => [0, 0, 0, 0]);
    for (let i = 0; i < pool.length; i += 2) {
      const p = pool[i];
      let best = 0;
      let bestDist = Infinity;
      for (let k = 0; k < count; k++) {
        const ctr = centroids[k];
        const dr = p[0] - ctr[0];
        const dg = p[1] - ctr[1];
        const db = p[2] - ctr[2];
        const d = dr * dr + dg * dg + db * db;
        if (d < bestDist) {
          bestDist = d;
          best = k;
        }
      }
      sums[best][0] += p[0];
      sums[best][1] += p[1];
      sums[best][2] += p[2];
      sums[best][3] += 1;
    }
    for (let k = 0; k < count; k++) {
      if (sums[k][3] > 0) {
        centroids[k] = [
          sums[k][0] / sums[k][3],
          sums[k][1] / sums[k][3],
          sums[k][2] / sums[k][3],
        ];
      }
    }
  }

  // Deduplicate close colors & sort smoothly by hue then lightness
  const unique: [number, number, number][] = [];
  for (const ctr of centroids) {
    const tooClose = unique.some((u) => {
      const dist = Math.hypot(u[0] - ctr[0], u[1] - ctr[1], u[2] - ctr[2]);
      return dist < 24;
    });
    if (!tooClose) unique.push(ctr);
  }

  unique.sort((a, b) => {
    const ha = rgbToHsv(a[0], a[1], a[2]);
    const hb = rgbToHsv(b[0], b[1], b[2]);
    return ha.h - hb.h || hb.v - ha.v;
  });

  return unique.map(([r, g, b]) => rgbToHex(r, g, b));
}
