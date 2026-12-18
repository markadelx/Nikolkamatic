import {
  AmbientLighting,
  BrushType,
  HistoryDelta,
  LayerItem,
  MetallicFinish,
  PaperTexture,
  ReplayFrame,
  SymmetryMode,
} from '../types';
import { RainbowTheme } from '../types';
import {
  hexToRgb,
  METALLIC_FINISHES,
  RAINBOW_THEMES,
  sampleGradientRamp,
} from '../data/palettes';

interface StrokeOptions {
  brush: BrushType;
  color: string;
  secondaryColor: string;
  size: number;
  opacity: number;
  stayInLines: boolean;
  lineTolerance: number; // 0-255 luminance threshold
  symmetry: SymmetryMode;
  metallicFinish: MetallicFinish;
  rainbowTheme: RainbowTheme;
  blendWetness: number; // 0.1 - 1
}

interface Point {
  x: number;
  y: number;
  pressure: number;
}

const MAX_HISTORY = 40;
const MAX_REPLAY_FRAMES = 220;
const HIGHLIGHT_DURATION = 580;

export class ColoringEngine {
  private displayCanvas: HTMLCanvasElement;
  private displayCtx: CanvasRenderingContext2D;

  private width = 1200;
  private height = 1440;

  private layerCanvases = new Map<string, HTMLCanvasElement>();
  private lineArtRawCanvas: HTMLCanvasElement;
  private lineArtCanvas: HTMLCanvasElement;
  private strokeCanvas: HTMLCanvasElement;
  private strokeCtx: CanvasRenderingContext2D;
  private regionMaskCanvas: HTMLCanvasElement;
  private regionMaskCtx: CanvasRenderingContext2D;
  private highlightCanvas: HTMLCanvasElement;
  private highlightCtx: CanvasRenderingContext2D;
  private smudgeBeforeCanvas: HTMLCanvasElement;
  private smudgeBeforeCtx: CanvasRenderingContext2D;
  private smudgeBrushCanvas: HTMLCanvasElement;
  private smudgeBrushCtx: CanvasRenderingContext2D;
  private compositeTempCanvas: HTMLCanvasElement;
  private compositeTempCtx: CanvasRenderingContext2D;
  private maskedPreviewCanvas: HTMLCanvasElement;
  private maskedPreviewCtx: CanvasRenderingContext2D;

  // Cached line-art grayscale buffer for instant flood fill
  private lineLuma: Uint8Array | null = null;
  private lineContrast = 0;

  // Cached procedural grain textures
  private grainCanvas: HTMLCanvasElement;
  private grainMaskCanvas: HTMLCanvasElement;
  private grainMaskCtx: CanvasRenderingContext2D;
  private paperPatternCanvases = new Map<PaperTexture, HTMLCanvasElement>();

  // Ambient Finish State
  private paperTexture: PaperTexture = 'none';
  private ambientLighting: AmbientLighting = 'none';
  private symmetryGuide: SymmetryMode = 1;

  // Current stroke state
  private isDrawing = false;
  private activeLayerId: string | null = null;
  private activeStroke: StrokeOptions | null = null;
  private lastPoint: Point | null = null;
  private startPoint: Point | null = null;
  private currentPoint: Point | null = null;
  private strokeAccumDist = 0;
  private totalStrokeDist = 0;
  private hasRegionMask = false;
  private regionLockedBounds: { minX: number; minY: number; maxX: number; maxY: number } | null = null;

  // Smudge state
  private smudgePickupCanvas: HTMLCanvasElement;
  private smudgePickupCtx: CanvasRenderingContext2D;
  private smudgeInitialized = false;

  // Dirty rect for compact Undo/Redo
  private dirtyMinX = 0;
  private dirtyMinY = 0;
  private dirtyMaxX = 0;
  private dirtyMaxY = 0;
  private strokeLayerBefore: ImageData | null = null;

  // History stacks
  private undoStack: HistoryDelta[] = [];
  private redoStack: HistoryDelta[] = [];

  // Time-lapse recording
  private replayFrames: ReplayFrame[] = [];
  private replayCanvas: HTMLCanvasElement;
  private replayCtx: CanvasRenderingContext2D;

  // Layer metadata snapshot mirrored from React
  private layers: LayerItem[] = [];
  private lineArtVisible = true;
  private lineArtOpacity = 1;

  // Render & highlight animation loop
  private rafPending = false;
  private highlightStart = 0;
  private onHistoryChange?: (canUndo: boolean, canRedo: boolean) => void;
  private onRegionLockChange?: (locked: boolean) => void;
  private onThumbnailDirty?: (layerId: string) => void;
  private onReplayCountChange?: (count: number) => void;

  constructor(
    displayCanvas: HTMLCanvasElement,
    callbacks?: {
      onHistoryChange?: (canUndo: boolean, canRedo: boolean) => void;
      onRegionLockChange?: (locked: boolean) => void;
      onThumbnailDirty?: (layerId: string) => void;
      onReplayCountChange?: (count: number) => void;
    }
  ) {
    this.displayCanvas = displayCanvas;
    const dCtx = displayCanvas.getContext('2d', { alpha: false });
    if (!dCtx) throw new Error('Could not initialize display canvas context');
    this.displayCtx = dCtx;

    this.onHistoryChange = callbacks?.onHistoryChange;
    this.onRegionLockChange = callbacks?.onRegionLockChange;
    this.onThumbnailDirty = callbacks?.onThumbnailDirty;
    this.onReplayCountChange = callbacks?.onReplayCountChange;

    this.lineArtRawCanvas = document.createElement('canvas');
    this.lineArtCanvas = document.createElement('canvas');
    this.strokeCanvas = document.createElement('canvas');
    this.strokeCtx = this.strokeCanvas.getContext('2d')!;
    this.regionMaskCanvas = document.createElement('canvas');
    this.regionMaskCtx = this.regionMaskCanvas.getContext('2d')!;
    this.highlightCanvas = document.createElement('canvas');
    this.highlightCtx = this.highlightCanvas.getContext('2d')!;
    this.smudgeBeforeCanvas = document.createElement('canvas');
    this.smudgeBeforeCtx = this.smudgeBeforeCanvas.getContext('2d')!;
    this.smudgeBrushCanvas = document.createElement('canvas');
    this.smudgeBrushCtx = this.smudgeBrushCanvas.getContext('2d')!;
    this.smudgePickupCanvas = document.createElement('canvas');
    this.smudgePickupCtx = this.smudgePickupCanvas.getContext('2d')!;
    this.compositeTempCanvas = document.createElement('canvas');
    this.compositeTempCtx = this.compositeTempCanvas.getContext('2d')!;
    this.maskedPreviewCanvas = document.createElement('canvas');
    this.maskedPreviewCtx = this.maskedPreviewCanvas.getContext('2d')!;
    this.replayCanvas = document.createElement('canvas');
    this.replayCtx = this.replayCanvas.getContext('2d')!;

    this.grainCanvas = this.createPaperGrainCanvas(256);
    this.grainMaskCanvas = document.createElement('canvas');
    this.grainMaskCanvas.width = 180;
    this.grainMaskCanvas.height = 180;
    this.grainMaskCtx = this.grainMaskCanvas.getContext('2d')!;

    this.buildOverlayPaperTextures();
    this.resizeWorkspace(this.width, this.height, false);
  }

  private createPaperGrainCanvas(size: number): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(size, size);
    const data = img.data;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const idx = (y * size + x) * 4;
        const n1 = Math.sin(x * 0.42 + y * 0.17) * Math.cos(y * 0.38 - x * 0.21);
        const n2 = Math.sin(x * 1.15 - y * 0.9) * Math.cos(y * 1.25 + x * 0.63);
        const rand = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
        const grain = 0.52 + 0.18 * n1 + 0.15 * n2 + 0.35 * (Math.abs(rand) - 0.5);
        const alpha = grain > 0.36 ? Math.min(255, Math.round((grain - 0.32) * 390)) : 0;
        data[idx] = 0;
        data[idx + 1] = 0;
        data[idx + 2] = 0;
        data[idx + 3] = alpha;
      }
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  private buildOverlayPaperTextures(): void {
    // Cold-Press Watercolor Paper
    const cp = document.createElement('canvas');
    cp.width = 240;
    cp.height = 240;
    const cpCtx = cp.getContext('2d')!;
    const cpImg = cpCtx.createImageData(240, 240);
    for (let y = 0; y < 240; y++) {
      for (let x = 0; x < 240; x++) {
        const i = (y * 240 + x) * 4;
        const n =
          Math.sin(x * 0.33 + y * 0.21) * Math.cos(y * 0.29 - x * 0.17) * 0.4 +
          Math.sin(x * 0.95 - y * 0.85) * 0.25 +
          (((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1) - 0.5) * 0.65;
        const v = Math.max(0, Math.min(255, Math.round(234 + n * 28)));
        cpImg.data[i] = v;
        cpImg.data[i + 1] = Math.max(0, v - 3);
        cpImg.data[i + 2] = Math.max(0, v - 8);
        cpImg.data[i + 3] = 255;
      }
    }
    cpCtx.putImageData(cpImg, 0, 0);
    this.paperPatternCanvases.set('coldpress', cp);

    // Sketchbook Tooth (fine diagonal grain)
    const sb = document.createElement('canvas');
    sb.width = 160;
    sb.height = 160;
    const sbCtx = sb.getContext('2d')!;
    const sbImg = sbCtx.createImageData(160, 160);
    for (let y = 0; y < 160; y++) {
      for (let x = 0; x < 160; x++) {
        const i = (y * 160 + x) * 4;
        const streak = Math.sin((x + y * 0.35) * 1.4) * 0.25;
        const speck = (((Math.sin(x * 39.3 + y * 17.7) * 29831.1) % 1) - 0.5) * 0.6;
        const v = Math.max(0, Math.min(255, Math.round(240 + (streak + speck) * 24)));
        sbImg.data[i] = v;
        sbImg.data[i + 1] = v;
        sbImg.data[i + 2] = Math.max(0, v - 4);
        sbImg.data[i + 3] = 255;
      }
    }
    sbCtx.putImageData(sbImg, 0, 0);
    this.paperPatternCanvases.set('sketchbook', sb);

    // Woven Canvas Weave
    const cv = document.createElement('canvas');
    cv.width = 48;
    cv.height = 48;
    const cvCtx = cv.getContext('2d')!;
    cvCtx.fillStyle = '#f2f0ec';
    cvCtx.fillRect(0, 0, 48, 48);
    cvCtx.fillStyle = 'rgba(28, 26, 23, 0.08)';
    for (let i = 0; i < 48; i += 6) {
      cvCtx.fillRect(i, 0, 2, 48);
      cvCtx.fillRect(0, i, 48, 2);
    }
    cvCtx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    for (let i = 2; i < 48; i += 6) {
      cvCtx.fillRect(i, 0, 1, 48);
      cvCtx.fillRect(0, i, 48, 1);
    }
    this.paperPatternCanvases.set('canvas', cv);
  }

  public setFinish(paper: PaperTexture, lighting: AmbientLighting): void {
    this.paperTexture = paper;
    this.ambientLighting = lighting;
    this.requestRender();
  }

  public setSymmetryGuide(symmetry: SymmetryMode): void {
    this.symmetryGuide = symmetry;
    this.requestRender();
  }

  public getSize(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }

  public resizeWorkspace(width: number, height: number, clearLayers = true): void {
    this.width = Math.max(100, Math.round(width));
    this.height = Math.max(100, Math.round(height));

    const allCanvases = [
      this.displayCanvas,
      this.lineArtRawCanvas,
      this.lineArtCanvas,
      this.strokeCanvas,
      this.regionMaskCanvas,
      this.highlightCanvas,
      this.smudgeBeforeCanvas,
      this.compositeTempCanvas,
      this.maskedPreviewCanvas,
    ];
    for (const c of allCanvases) {
      c.width = this.width;
      c.height = this.height;
    }

    if (clearLayers) {
      for (const layerCanvas of this.layerCanvases.values()) {
        layerCanvas.width = this.width;
        layerCanvas.height = this.height;
      }
      this.clearHistory();
      this.resetReplay();
    } else {
      for (const layer of this.layers) {
        if (!this.layerCanvases.has(layer.id)) {
          this.ensureLayerCanvas(layer.id);
        }
      }
    }

    this.lineLuma = null;
    this.requestRender();
  }

  public ensureLayerCanvas(layerId: string): HTMLCanvasElement {
    let canvas = this.layerCanvases.get(layerId);
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.width = this.width;
      canvas.height = this.height;
      this.layerCanvases.set(layerId, canvas);
    }
    return canvas;
  }

  public syncLayers(layers: LayerItem[], lineArtVisible: boolean, lineArtOpacity: number): void {
    this.layers = layers;
    this.lineArtVisible = lineArtVisible;
    this.lineArtOpacity = lineArtOpacity;

    const activeIds = new Set(layers.map((l) => l.id));
    for (const id of Array.from(this.layerCanvases.keys())) {
      if (!activeIds.has(id)) {
        this.layerCanvases.delete(id);
      }
    }
    for (const layer of layers) {
      this.ensureLayerCanvas(layer.id);
    }
    this.requestRender();
  }

  public duplicateLayerCanvas(sourceId: string, targetId: string): void {
    const src = this.layerCanvases.get(sourceId);
    const dst = this.ensureLayerCanvas(targetId);
    const ctx = dst.getContext('2d')!;
    ctx.clearRect(0, 0, this.width, this.height);
    if (src) ctx.drawImage(src, 0, 0);
    this.requestRender();
    this.onThumbnailDirty?.(targetId);
  }

  public clearLayer(layerId: string): void {
    const canvas = this.layerCanvases.get(layerId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const before = ctx.getImageData(0, 0, this.width, this.height);
    ctx.clearRect(0, 0, this.width, this.height);
    const after = ctx.getImageData(0, 0, this.width, this.height);
    this.pushHistory({ layerId, x: 0, y: 0, before, after });
    this.render();
    this.captureReplayFrame();
    this.onThumbnailDirty?.(layerId);
  }

  public setLineArtFromCanvas(sourceCanvas: HTMLCanvasElement, preserveLayers = false): void {
    const maxDim = 1500;
    const scale = Math.min(1, maxDim / Math.max(sourceCanvas.width, sourceCanvas.height));
    const w = Math.max(320, Math.round(sourceCanvas.width * scale));
    const h = Math.max(320, Math.round(sourceCanvas.height * scale));

    this.resizeWorkspace(w, h, !preserveLayers);

    const rawCtx = this.lineArtRawCanvas.getContext('2d', { willReadFrequently: true })!;
    rawCtx.fillStyle = '#ffffff';
    rawCtx.fillRect(0, 0, this.width, this.height);
    rawCtx.drawImage(sourceCanvas, 0, 0, this.width, this.height);

    this.applyLineArtContrast(this.lineContrast);
    this.captureReplayFrame();
  }

  public setLineArtFromImage(
    img: HTMLImageElement | HTMLCanvasElement,
    targetWidth?: number,
    targetHeight?: number
  ): void {
    const natW = img instanceof HTMLImageElement ? img.naturalWidth || img.width : img.width;
    const natH = img instanceof HTMLImageElement ? img.naturalHeight || img.height : img.height;
    const rawW = targetWidth ?? natW;
    const rawH = targetHeight ?? natH;
    const maxDim = 1500;
    const scale = Math.min(1, maxDim / Math.max(rawW, rawH));
    const w = Math.max(320, Math.round(rawW * scale));
    const h = Math.max(320, Math.round(rawH * scale));

    this.resizeWorkspace(w, h, true);

    const rawCtx = this.lineArtRawCanvas.getContext('2d', { willReadFrequently: true })!;
    rawCtx.fillStyle = '#ffffff';
    rawCtx.fillRect(0, 0, this.width, this.height);
    rawCtx.drawImage(img, 0, 0, this.width, this.height);

    this.applyLineArtContrast(this.lineContrast);
    this.captureReplayFrame();
  }

  public setLineArtContrast(amount: number): void {
    this.lineContrast = Math.max(0, Math.min(100, amount));
    this.applyLineArtContrast(this.lineContrast);
  }

  private applyLineArtContrast(amount: number): void {
    const rawCtx = this.lineArtRawCanvas.getContext('2d', { willReadFrequently: true })!;
    const outCtx = this.lineArtCanvas.getContext('2d', { willReadFrequently: true })!;
    const imgData = rawCtx.getImageData(0, 0, this.width, this.height);
    const data = imgData.data;

    const luma = new Uint8Array(this.width * this.height);

    if (amount > 0) {
      const whitePoint = 250 - (amount / 100) * 62;
      const blackPoint = 18 + (amount / 100) * 95;
      const span = Math.max(10, whitePoint - blackPoint);

      for (let i = 0, p = 0; i < data.length; i += 4, p++) {
        const g = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
        const norm = Math.max(0, Math.min(255, ((g - blackPoint) / span) * 255));
        data[i] = norm;
        data[i + 1] = norm;
        data[i + 2] = norm;
        data[i + 3] = 255;
        luma[p] = norm;
      }
    } else {
      for (let i = 0, p = 0; i < data.length; i += 4, p++) {
        const a = data[i + 3] / 255;
        const r = data[i] * a + 255 * (1 - a);
        const g = data[i + 1] * a + 255 * (1 - a);
        const b = data[i + 2] * a + 255 * (1 - a);
        luma[p] = Math.round(r * 0.299 + g * 0.587 + b * 0.114);
      }
    }

    outCtx.putImageData(imgData, 0, 0);
    this.lineLuma = luma;
    this.requestRender();
  }

  public sampleColorAt(x: number, y: number): string {
    const cx = Math.max(0, Math.min(this.width - 1, Math.round(x)));
    const cy = Math.max(0, Math.min(this.height - 1, Math.round(y)));
    const px = this.displayCtx.getImageData(cx, cy, 1, 1).data;
    const toHex = (n: number) => n.toString(16).padStart(2, '0');
    return `#${toHex(px[0])}${toHex(px[1])}${toHex(px[2])}`;
  }

  public beginStroke(
    x: number,
    y: number,
    pressure: number,
    layerId: string,
    options: StrokeOptions
  ): boolean {
    const layerCanvas = this.layerCanvases.get(layerId);
    if (!layerCanvas) return false;

    const clampedX = Math.max(0, Math.min(this.width - 1, x));
    const clampedY = Math.max(0, Math.min(this.height - 1, y));
    const safePressure = this.normalizePressure(pressure);

    this.isDrawing = true;
    this.activeLayerId = layerId;
    this.activeStroke = options;
    this.lastPoint = { x: clampedX, y: clampedY, pressure: safePressure };
    this.startPoint = { x: clampedX, y: clampedY, pressure: safePressure };
    this.currentPoint = { x: clampedX, y: clampedY, pressure: safePressure };
    this.strokeAccumDist = 0;
    this.totalStrokeDist = 0;
    this.hasRegionMask = false;
    this.regionLockedBounds = null;
    this.smudgeInitialized = false;

    const layerCtx = layerCanvas.getContext('2d', { willReadFrequently: true })!;
    this.strokeLayerBefore = layerCtx.getImageData(0, 0, this.width, this.height);
    this.strokeCtx.clearRect(0, 0, this.width, this.height);

    // Dirty bounds cover full canvas when symmetry or gradient fill is active
    if (options.symmetry > 1 || options.brush === 'gradient') {
      this.dirtyMinX = 0;
      this.dirtyMinY = 0;
      this.dirtyMaxX = this.width;
      this.dirtyMaxY = this.height;
    } else {
      const pad = Math.ceil(options.size * 1.9 + 14);
      this.dirtyMinX = Math.max(0, Math.floor(clampedX - pad));
      this.dirtyMinY = Math.max(0, Math.floor(clampedY - pad));
      this.dirtyMaxX = Math.min(this.width, Math.ceil(clampedX + pad));
      this.dirtyMaxY = Math.min(this.height, Math.ceil(clampedY + pad));
    }

    let locked = false;
    if (options.stayInLines && this.lineLuma) {
      locked = this.computeRegionMask(
        Math.round(clampedX),
        Math.round(clampedY),
        options.lineTolerance
      );
      this.hasRegionMask = locked;
      this.onRegionLockChange?.(locked);
      if (locked) {
        this.highlightStart = performance.now();
      }
    } else {
      this.onRegionLockChange?.(false);
    }

    if (options.brush === 'gradient') {
      this.requestRender();
      return locked;
    }

    if (options.brush === 'smudge') {
      this.smudgeBeforeCtx.clearRect(0, 0, this.width, this.height);
      this.smudgeBeforeCtx.drawImage(layerCanvas, 0, 0);
      this.initSmudgePickup(clampedX, clampedY, options.size);
    } else {
      this.stampWithSymmetry(clampedX, clampedY, safePressure, options);
    }

    this.requestRender();
    return locked;
  }

  public moveStroke(x: number, y: number, pressure: number): number {
    if (!this.isDrawing || !this.activeStroke || !this.lastPoint || !this.activeLayerId) return 0;

    const clampedX = Math.max(0, Math.min(this.width - 1, x));
    const clampedY = Math.max(0, Math.min(this.height - 1, y));
    const safePressure = this.normalizePressure(pressure);

    const dx = clampedX - this.lastPoint.x;
    const dy = clampedY - this.lastPoint.y;
    const dist = Math.hypot(dx, dy);

    this.currentPoint = { x: clampedX, y: clampedY, pressure: safePressure };

    const options = this.activeStroke;
    if (options.brush === 'gradient') {
      this.requestRender();
      return dist;
    }

    if (dist < 0.35) return 0;

    const step = this.getStampSpacing(options.brush, options.size);
    const total = this.strokeAccumDist + dist;

    let travelled = step - this.strokeAccumDist;
    while (travelled <= dist) {
      const t = travelled / dist;
      const ix = this.lastPoint.x + dx * t;
      const iy = this.lastPoint.y + dy * t;
      const ip = this.lastPoint.pressure + (safePressure - this.lastPoint.pressure) * t;
      this.totalStrokeDist += step;

      if (options.symmetry === 1) {
        this.expandDirtyBounds(ix, iy, options.size);
      }

      if (options.brush === 'smudge') {
        this.smudgeStep(ix, iy, ip, options);
      } else {
        this.stampWithSymmetry(ix, iy, ip, options);
      }
      travelled += step;
    }

    this.strokeAccumDist = total % step;
    this.lastPoint = { x: clampedX, y: clampedY, pressure: safePressure };
    this.requestRender();
    return dist;
  }

  public endStroke(): boolean {
    if (!this.isDrawing || !this.activeLayerId || !this.activeStroke) return false;

    const layerId = this.activeLayerId;
    const layerCanvas = this.layerCanvases.get(layerId);
    const options = this.activeStroke;
    let didFillPop = false;

    if (layerCanvas) {
      const layerCtx = layerCanvas.getContext('2d', { willReadFrequently: true })!;

      if (options.brush === 'gradient' && this.startPoint && this.currentPoint) {
        this.commitGradientFill(layerCtx, this.startPoint, this.currentPoint, options);
        didFillPop = true;
      } else if (options.brush !== 'smudge') {
        if (this.hasRegionMask) {
          this.strokeCtx.save();
          this.strokeCtx.globalCompositeOperation = 'destination-in';
          this.strokeCtx.drawImage(this.regionMaskCanvas, 0, 0);
          this.strokeCtx.restore();
        }

        layerCtx.save();
        layerCtx.globalCompositeOperation =
          options.brush === 'eraser' ? 'destination-out' : 'source-over';
        layerCtx.globalAlpha = options.opacity;
        layerCtx.drawImage(this.strokeCanvas, 0, 0);
        layerCtx.restore();
      } else if (this.hasRegionMask) {
        const outsideCanvas = this.strokeCanvas;
        const oCtx = this.strokeCtx;
        oCtx.clearRect(0, 0, this.width, this.height);
        oCtx.save();
        oCtx.drawImage(layerCanvas, 0, 0);
        oCtx.globalCompositeOperation = 'destination-in';
        oCtx.drawImage(this.regionMaskCanvas, 0, 0);
        oCtx.restore();

        layerCtx.clearRect(0, 0, this.width, this.height);
        layerCtx.drawImage(this.smudgeBeforeCanvas, 0, 0);
        layerCtx.save();
        layerCtx.globalCompositeOperation = 'destination-out';
        layerCtx.drawImage(this.regionMaskCanvas, 0, 0);
        layerCtx.restore();
        layerCtx.drawImage(outsideCanvas, 0, 0);
      }

      if (this.strokeLayerBefore) {
        const bx = Math.max(0, this.dirtyMinX);
        const by = Math.max(0, this.dirtyMinY);
        const bw = Math.min(this.width, this.dirtyMaxX) - bx;
        const bh = Math.min(this.height, this.dirtyMaxY) - by;
        if (bw > 0 && bh > 0) {
          const beforeCrop = this.cropImageData(this.strokeLayerBefore, bx, by, bw, bh);
          const afterCrop = layerCtx.getImageData(bx, by, bw, bh);
          this.pushHistory({ layerId, x: bx, y: by, before: beforeCrop, after: afterCrop });
        }
      }
    }

    this.strokeCtx.clearRect(0, 0, this.width, this.height);
    this.isDrawing = false;
    this.activeLayerId = null;
    this.activeStroke = null;
    this.lastPoint = null;
    this.startPoint = null;
    this.currentPoint = null;
    this.strokeLayerBefore = null;
    this.hasRegionMask = false;
    this.regionLockedBounds = null;
    this.smudgeInitialized = false;

    this.render();
    this.captureReplayFrame();
    this.onThumbnailDirty?.(layerId);
    return didFillPop;
  }

  private commitGradientFill(
    layerCtx: CanvasRenderingContext2D,
    start: Point,
    end: Point,
    options: StrokeOptions
  ): void {
    const sc = this.strokeCtx;
    sc.clearRect(0, 0, this.width, this.height);

    const dist = Math.hypot(end.x - start.x, end.y - start.y);
    sc.save();
    if (dist < 10) {
      // Quick tap fill: solid primary color inside region
      sc.fillStyle = options.color;
    } else {
      const grad = sc.createLinearGradient(start.x, start.y, end.x, end.y);
      grad.addColorStop(0, options.color);
      grad.addColorStop(1, options.secondaryColor);
      sc.fillStyle = grad;
    }
    sc.fillRect(0, 0, this.width, this.height);

    if (this.hasRegionMask) {
      sc.globalCompositeOperation = 'destination-in';
      sc.drawImage(this.regionMaskCanvas, 0, 0);
    }
    sc.restore();

    layerCtx.save();
    layerCtx.globalAlpha = options.opacity;
    layerCtx.globalCompositeOperation = 'source-over';
    layerCtx.drawImage(this.strokeCanvas, 0, 0);
    layerCtx.restore();
  }

  public cancelStroke(): void {
    if (!this.isDrawing) return;
    if (this.activeLayerId && this.activeStroke?.brush === 'smudge') {
      const layerCanvas = this.layerCanvases.get(this.activeLayerId);
      if (layerCanvas) {
        const ctx = layerCanvas.getContext('2d')!;
        ctx.clearRect(0, 0, this.width, this.height);
        ctx.drawImage(this.smudgeBeforeCanvas, 0, 0);
      }
    }
    this.strokeCtx.clearRect(0, 0, this.width, this.height);
    this.isDrawing = false;
    this.activeLayerId = null;
    this.activeStroke = null;
    this.lastPoint = null;
    this.startPoint = null;
    this.currentPoint = null;
    this.strokeLayerBefore = null;
    this.hasRegionMask = false;
    this.requestRender();
  }

  private normalizePressure(p: number): number {
    if (!Number.isFinite(p) || p <= 0) return 0.54;
    return Math.max(0.08, Math.min(1, p));
  }

  private getStampSpacing(brush: BrushType, size: number): number {
    switch (brush) {
      case 'fineliner':
        return Math.max(0.8, size * 0.14);
      case 'marker':
        return Math.max(1.5, size * 0.12);
      case 'watercolor':
        return Math.max(2.0, size * 0.16);
      case 'airbrush':
        return Math.max(2.2, size * 0.14);
      case 'crayon':
        return Math.max(1.8, size * 0.18);
      case 'glitter':
        return Math.max(4.5, size * 0.28);
      case 'metallic':
      case 'rainbow':
        return Math.max(1.4, size * 0.12);
      case 'smudge':
        return Math.max(1.8, size * 0.13);
      case 'eraser':
        return Math.max(1.4, size * 0.14);
      default:
        return Math.max(1.5, size * 0.15);
    }
  }

  private expandDirtyBounds(x: number, y: number, size: number): void {
    const pad = Math.ceil(size * 1.7 + 12);
    this.dirtyMinX = Math.min(this.dirtyMinX, Math.max(0, Math.floor(x - pad)));
    this.dirtyMinY = Math.min(this.dirtyMinY, Math.max(0, Math.floor(y - pad)));
    this.dirtyMaxX = Math.max(this.dirtyMaxX, Math.min(this.width, Math.ceil(x + pad)));
    this.dirtyMaxY = Math.max(this.dirtyMaxY, Math.min(this.height, Math.ceil(y + pad)));
  }

  private stampWithSymmetry(
    x: number,
    y: number,
    pressure: number,
    options: StrokeOptions
  ): void {
    const sym = options.symmetry;
    if (sym === 1) {
      this.stampPoint(x, y, pressure, options);
      return;
    }

    const cx = this.width / 2;
    const cy = this.height / 2;
    const rx = x - cx;
    const ry = y - cy;
    const radius = Math.hypot(rx, ry);
    const baseAngle = Math.atan2(ry, rx);

    for (let i = 0; i < sym; i++) {
      const a = baseAngle + (i * Math.PI * 2) / sym;
      this.stampPoint(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, pressure, options);
    }
  }

  private drawSparkleStar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    outerR: number,
    color: string
  ): void {
    const innerR = outerR * 0.24;
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - outerR);
    ctx.quadraticCurveTo(x + innerR, y - innerR, x + outerR, y);
    ctx.quadraticCurveTo(x + innerR, y + innerR, x, y + outerR);
    ctx.quadraticCurveTo(x - innerR, y + innerR, x - outerR, y);
    ctx.quadraticCurveTo(x - innerR, y - innerR, x, y - outerR);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private stampPoint(x: number, y: number, pressure: number, options: StrokeOptions): void {
    const ctx = this.strokeCtx;
    const { brush, color, size } = options;
    const { r, g, b } = hexToRgb(color);

    ctx.save();
    if (brush === 'fineliner') {
      const radius = Math.max(0.7, (size * (0.28 + pressure * 0.92)) / 2);
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    } else if (brush === 'marker') {
      const w = Math.max(3, size * (0.62 + pressure * 0.56));
      const h = w * 0.58;
      ctx.translate(x, y);
      ctx.rotate(-0.42);
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (brush === 'watercolor') {
      // Soft wet wash with subtle darker pigment pooling ring around edges
      const radius = Math.max(6, (size * (0.58 + pressure * 0.68)) / 2);
      const darkR = Math.max(0, Math.round(r * 0.72));
      const darkG = Math.max(0, Math.round(g * 0.72));
      const darkB = Math.max(0, Math.round(b * 0.72));
      const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.14)`);
      grad.addColorStop(0.68, `rgba(${r}, ${g}, ${b}, 0.12)`);
      grad.addColorStop(0.89, `rgba(${darkR}, ${darkG}, ${darkB}, 0.28)`);
      grad.addColorStop(1, `rgba(${darkR}, ${darkG}, ${darkB}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    } else if (brush === 'airbrush') {
      const radius = Math.max(6, (size * (0.55 + pressure * 0.72)) / 2);
      const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
      const flow = 0.08 + pressure * 0.2;
      grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${flow})`);
      grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${flow * 0.42})`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    } else if (brush === 'crayon') {
      const diam = Math.max(6, Math.round(size * (0.48 + pressure * 0.75)));
      const rad = diam / 2;
      if (this.grainMaskCanvas.width < diam + 4 || this.grainMaskCanvas.height < diam + 4) {
        this.grainMaskCanvas.width = diam + 16;
        this.grainMaskCanvas.height = diam + 16;
      }
      const gm = this.grainMaskCtx;
      gm.clearRect(0, 0, this.grainMaskCanvas.width, this.grainMaskCanvas.height);

      gm.globalCompositeOperation = 'source-over';
      const dabAlpha = 0.24 + pressure * 0.46;
      gm.fillStyle = `rgba(${r}, ${g}, ${b}, ${dabAlpha})`;
      gm.beginPath();
      gm.arc(rad + 2, rad + 2, rad, 0, Math.PI * 2);
      gm.fill();

      gm.globalCompositeOperation = 'destination-in';
      const ox = ((Math.round(x) % 256) + 256) % 256;
      const oy = ((Math.round(y) % 256) + 256) % 256;
      gm.drawImage(this.grainCanvas, -ox, -oy);
      gm.drawImage(this.grainCanvas, 256 - ox, -oy);
      gm.drawImage(this.grainCanvas, -ox, 256 - oy);
      gm.drawImage(this.grainCanvas, 256 - ox, 256 - oy);

      ctx.drawImage(
        this.grainMaskCanvas,
        0,
        0,
        diam + 4,
        diam + 4,
        x - rad - 2,
        y - rad - 2,
        diam + 4,
        diam + 4
      );
    } else if (brush === 'glitter') {
      // Cluster of shimmering metallic flakes + occasional crisp star highlights
      const spread = size * (0.48 + pressure * 0.55);
      const count = Math.max(4, Math.round(6 + pressure * 10));
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.sqrt(Math.random()) * spread;
        const px = x + Math.cos(ang) * dist;
        const py = y + Math.sin(ang) * dist;
        const dotR = 0.9 + Math.random() * Math.max(1.8, size * 0.08);
        const lumShift = Math.random();
        if (lumShift > 0.72) {
          ctx.fillStyle = `rgba(255, 255, 255, ${0.72 + Math.random() * 0.28})`;
        } else if (lumShift > 0.42) {
          const lr = Math.min(255, Math.round(r + (255 - r) * 0.45));
          const lg = Math.min(255, Math.round(g + (255 - g) * 0.45));
          const lb = Math.min(255, Math.round(b + (255 - b) * 0.45));
          ctx.fillStyle = `rgba(${lr}, ${lg}, ${lb}, ${0.75 + Math.random() * 0.25})`;
        } else {
          ctx.fillStyle = `rgba(${Math.round(r * 0.85)}, ${Math.round(g * 0.85)}, ${Math.round(b * 0.85)}, ${0.65 + Math.random() * 0.3})`;
        }
        ctx.beginPath();
        ctx.arc(px, py, dotR, 0, Math.PI * 2);
        ctx.fill();
      }
      if (Math.random() < 0.28 + pressure * 0.22) {
        const sx = x + (Math.random() - 0.5) * spread * 1.1;
        const sy = y + (Math.random() - 0.5) * spread * 1.1;
        this.drawSparkleStar(ctx, sx, sy, 4 + Math.random() * (size * 0.24), '#ffffff');
      }
    } else if (brush === 'metallic') {
      // Specular metallic foil gradient shifted along stroke direction
      const radius = Math.max(2.5, (size * (0.45 + pressure * 0.7)) / 2);
      const stops = METALLIC_FINISHES[options.metallicFinish].stops;
      const shift = Math.sin(this.totalStrokeDist * 0.032) * radius * 0.9;
      const gx0 = x - radius * 1.2 + shift;
      const gy0 = y - radius * 1.2 - shift * 0.4;
      const gx1 = x + radius * 1.2 + shift;
      const gy1 = y + radius * 1.2 - shift * 0.4;
      const grad = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
      stops.forEach((col, i) => grad.addColorStop(i / (stops.length - 1), col));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();

      // Crisp specular pinpoint glint on high pressure
      if (pressure > 0.7 && Math.random() < 0.14) {
        this.drawSparkleStar(ctx, x, y, radius * 0.65, 'rgba(255,255,255,0.88)');
      }
    } else if (brush === 'rainbow') {
      const radius = Math.max(2, (size * (0.4 + pressure * 0.78)) / 2);
      const stops = RAINBOW_THEMES[options.rainbowTheme].stops;
      const col = sampleGradientRamp(stops, this.totalStrokeDist / 420);
      ctx.fillStyle = `rgb(${col.r}, ${col.g}, ${col.b})`;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    } else if (brush === 'eraser') {
      const radius = Math.max(2, (size * (0.45 + pressure * 0.75)) / 2);
      const grad = ctx.createRadialGradient(x, y, radius * 0.35, x, y, radius);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private initSmudgePickup(x: number, y: number, size: number): void {
    const layerCanvas = this.activeLayerId ? this.layerCanvases.get(this.activeLayerId) : null;
    if (!layerCanvas) return;
    const d = Math.max(12, Math.round(size));
    this.smudgePickupCanvas.width = d;
    this.smudgePickupCanvas.height = d;
    this.smudgeBrushCanvas.width = d;
    this.smudgeBrushCanvas.height = d;

    this.smudgePickupCtx.clearRect(0, 0, d, d);
    this.smudgePickupCtx.drawImage(layerCanvas, x - d / 2, y - d / 2, d, d, 0, 0, d, d);
    this.smudgeInitialized = true;
  }

  private smudgeStep(x: number, y: number, pressure: number, options: StrokeOptions): void {
    if (!this.activeLayerId) return;
    const layerCanvas = this.layerCanvases.get(this.activeLayerId);
    if (!layerCanvas) return;
    const layerCtx = layerCanvas.getContext('2d', { willReadFrequently: true })!;

    if (!this.smudgeInitialized) {
      this.initSmudgePickup(x, y, options.size);
      return;
    }

    const d = this.smudgePickupCanvas.width;
    const half = d / 2;
    const wetness = Math.max(0.1, Math.min(1, options.blendWetness));
    const strength = Math.max(0.14, Math.min(0.92, options.opacity * (0.45 + wetness * 0.55) * (0.55 + pressure * 0.45)));

    const bCtx = this.smudgeBrushCtx;
    bCtx.clearRect(0, 0, d, d);
    bCtx.globalCompositeOperation = 'source-over';
    bCtx.drawImage(this.smudgePickupCanvas, 0, 0);

    bCtx.globalCompositeOperation = 'destination-in';
    const grad = bCtx.createRadialGradient(half, half, d * 0.08, half, half, half);
    grad.addColorStop(0, `rgba(0,0,0,${strength})`);
    grad.addColorStop(0.65, `rgba(0,0,0,${strength * 0.45})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    bCtx.fillStyle = grad;
    bCtx.fillRect(0, 0, d, d);

    layerCtx.save();
    layerCtx.drawImage(this.smudgeBrushCanvas, x - half, y - half);
    layerCtx.restore();

    // Higher wetness mixes more fresh canvas color into the carry buffer
    const pCtx = this.smudgePickupCtx;
    pCtx.save();
    pCtx.globalAlpha = 0.14 + wetness * 0.42;
    pCtx.drawImage(layerCanvas, x - half, y - half, d, d, 0, 0, d, d);
    pCtx.restore();
  }

  private computeRegionMask(startX: number, startY: number, tolerance: number): boolean {
    const luma = this.lineLuma;
    if (!luma) return false;
    const w = this.width;
    const h = this.height;
    const barrier = tolerance;

    let sx = startX;
    let sy = startY;
    if (luma[sy * w + sx] < barrier) {
      let found = false;
      for (let rad = 1; rad <= 10 && !found; rad++) {
        for (let dy = -rad; dy <= rad && !found; dy++) {
          for (let dx = -rad; dx <= rad && !found; dx++) {
            const nx = startX + dx;
            const ny = startY + dy;
            if (nx >= 0 && nx < w && ny >= 0 && ny < h && luma[ny * w + nx] >= barrier) {
              sx = nx;
              sy = ny;
              found = true;
            }
          }
        }
      }
      if (!found) return false;
    }

    const mask = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;

    const startIdx = sy * w + sx;
    mask[startIdx] = 1;
    queue[tail++] = startIdx;

    let minX = sx;
    let minY = sy;
    let maxX = sx;
    let maxY = sy;

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % w;
      const y = (idx - x) / w;

      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      if (x > 0 && !mask[idx - 1] && luma[idx - 1] >= barrier) {
        mask[idx - 1] = 1;
        queue[tail++] = idx - 1;
      }
      if (x < w - 1 && !mask[idx + 1] && luma[idx + 1] >= barrier) {
        mask[idx + 1] = 1;
        queue[tail++] = idx + 1;
      }
      if (y > 0 && !mask[idx - w] && luma[idx - w] >= barrier) {
        mask[idx - w] = 1;
        queue[tail++] = idx - w;
      }
      if (y < h - 1 && !mask[idx + w] && luma[idx + w] >= barrier) {
        mask[idx + w] = 1;
        queue[tail++] = idx + w;
      }
    }

    if (tail === 0) return false;

    const padMinX = Math.max(0, minX - 3);
    const padMinY = Math.max(0, minY - 3);
    const padMaxX = Math.min(w - 1, maxX + 3);
    const padMaxY = Math.min(h - 1, maxY + 3);

    const expanded = new Uint8Array(mask);
    for (let pass = 0; pass < 2; pass++) {
      const src = pass === 0 ? mask : expanded.slice();
      for (let y = padMinY; y <= padMaxY; y++) {
        const row = y * w;
        for (let x = padMinX; x <= padMaxX; x++) {
          const i = row + x;
          if (src[i]) continue;
          if (
            (x > 0 && src[i - 1]) ||
            (x < w - 1 && src[i + 1]) ||
            (y > 0 && src[i - w]) ||
            (y < h - 1 && src[i + w])
          ) {
            expanded[i] = 1;
          }
        }
      }
    }

    const cropW = padMaxX - padMinX + 1;
    const cropH = padMaxY - padMinY + 1;

    this.regionMaskCtx.clearRect(0, 0, w, h);
    this.highlightCtx.clearRect(0, 0, w, h);

    const maskImg = this.regionMaskCtx.createImageData(cropW, cropH);
    const hlImg = this.highlightCtx.createImageData(cropW, cropH);
    const md = maskImg.data;
    const hd = hlImg.data;

    for (let y = 0; y < cropH; y++) {
      const row = (padMinY + y) * w;
      for (let x = 0; x < cropW; x++) {
        if (!expanded[row + padMinX + x]) continue;
        const p = (y * cropW + x) * 4;
        md[p] = 255;
        md[p + 1] = 255;
        md[p + 2] = 255;
        md[p + 3] = 255;

        hd[p] = 14;
        hd[p + 1] = 124;
        hd[p + 2] = 107;
        hd[p + 3] = 64;
      }
    }

    this.regionMaskCtx.putImageData(maskImg, padMinX, padMinY);
    this.highlightCtx.putImageData(hlImg, padMinX, padMinY);
    this.regionLockedBounds = { minX: padMinX, minY: padMinY, maxX: padMaxX, maxY: padMaxY };
    return true;
  }

  private cropImageData(src: ImageData, x: number, y: number, w: number, h: number): ImageData {
    const out = new ImageData(w, h);
    const srcW = src.width;
    const sd = src.data;
    const dd = out.data;
    const rowBytes = w * 4;
    for (let row = 0; row < h; row++) {
      const sOff = ((y + row) * srcW + x) * 4;
      const dOff = row * rowBytes;
      dd.set(sd.subarray(sOff, sOff + rowBytes), dOff);
    }
    return out;
  }

  private pushHistory(delta: HistoryDelta): void {
    this.undoStack.push(delta);
    if (this.undoStack.length > MAX_HISTORY) {
      this.undoStack.shift();
    }
    this.redoStack = [];
    this.onHistoryChange?.(this.undoStack.length > 0, this.redoStack.length > 0);
  }

  public clearHistory(): void {
    this.undoStack = [];
    this.redoStack = [];
    this.onHistoryChange?.(false, false);
  }

  public undo(): boolean {
    const delta = this.undoStack.pop();
    if (!delta) return false;
    const canvas = this.layerCanvases.get(delta.layerId);
    if (canvas) {
      const ctx = canvas.getContext('2d')!;
      ctx.putImageData(delta.before, delta.x, delta.y);
      this.onThumbnailDirty?.(delta.layerId);
    }
    this.redoStack.push(delta);
    this.onHistoryChange?.(this.undoStack.length > 0, this.redoStack.length > 0);
    this.render();
    this.captureReplayFrame();
    return true;
  }

  public redo(): boolean {
    const delta = this.redoStack.pop();
    if (!delta) return false;
    const canvas = this.layerCanvases.get(delta.layerId);
    if (canvas) {
      const ctx = canvas.getContext('2d')!;
      ctx.putImageData(delta.after, delta.x, delta.y);
      this.onThumbnailDirty?.(delta.layerId);
    }
    this.undoStack.push(delta);
    this.onHistoryChange?.(this.undoStack.length > 0, this.redoStack.length > 0);
    this.render();
    this.captureReplayFrame();
    return true;
  }

  // Time-Lapse Replay Recording
  public resetReplay(): void {
    this.replayFrames = [];
    this.onReplayCountChange?.(0);
  }

  public getReplayFrames(): ReplayFrame[] {
    return this.replayFrames;
  }

  private captureReplayFrame(): void {
    const maxSide = 540;
    const scale = maxSide / Math.max(this.width, this.height);
    const rw = Math.max(64, Math.round(this.width * scale));
    const rh = Math.max(64, Math.round(this.height * scale));
    this.replayCanvas.width = rw;
    this.replayCanvas.height = rh;
    this.replayCtx.drawImage(this.displayCanvas, 0, 0, rw, rh);
    const url = this.replayCanvas.toDataURL('image/jpeg', 0.72);
    this.replayFrames.push({ url, timestamp: Date.now() });
    if (this.replayFrames.length > MAX_REPLAY_FRAMES) {
      // Preserve first frame so replay always starts from blank page!
      this.replayFrames.splice(1, 1);
    }
    this.onReplayCountChange?.(this.replayFrames.length);
  }

  public getLayerThumbnail(layerId: string): string | undefined {
    const canvas = this.layerCanvases.get(layerId);
    if (!canvas) return undefined;
    const thumb = document.createElement('canvas');
    const maxSide = 72;
    const s = maxSide / Math.max(this.width, this.height);
    thumb.width = Math.max(16, Math.round(this.width * s));
    thumb.height = Math.max(16, Math.round(this.height * s));
    const ctx = thumb.getContext('2d')!;
    ctx.drawImage(canvas, 0, 0, thumb.width, thumb.height);
    return thumb.toDataURL('image/png');
  }

  private renderFinishOverlays(ctx: CanvasRenderingContext2D): void {
    // 1. Paper Texture Overlay
    if (this.paperTexture !== 'none') {
      const patCanvas = this.paperPatternCanvases.get(this.paperTexture);
      if (patCanvas) {
        const pattern = ctx.createPattern(patCanvas, 'repeat');
        if (pattern) {
          ctx.save();
          ctx.globalCompositeOperation = 'multiply';
          ctx.globalAlpha = this.paperTexture === 'coldpress' ? 0.65 : this.paperTexture === 'canvas' ? 0.55 : 0.45;
          ctx.fillStyle = pattern;
          ctx.fillRect(0, 0, this.width, this.height);
          ctx.restore();
        }
      }
    }

    // 2. Ambient Mood Lighting Filter
    if (this.ambientLighting === 'golden') {
      ctx.save();
      const grad = ctx.createRadialGradient(
        this.width * 0.22,
        this.height * 0.14,
        20,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.9
      );
      grad.addColorStop(0, 'rgba(255, 206, 120, 0.34)');
      grad.addColorStop(0.55, 'rgba(244, 146, 78, 0.12)');
      grad.addColorStop(1, 'rgba(130, 56, 72, 0.26)');
      ctx.globalCompositeOperation = 'soft-light';
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    } else if (this.ambientLighting === 'moonlight') {
      ctx.save();
      const grad = ctx.createRadialGradient(
        this.width * 0.78,
        this.height * 0.18,
        20,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.9
      );
      grad.addColorStop(0, 'rgba(196, 224, 255, 0.3)');
      grad.addColorStop(0.5, 'rgba(80, 118, 178, 0.18)');
      grad.addColorStop(1, 'rgba(20, 32, 68, 0.42)');
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    } else if (this.ambientLighting === 'lamp') {
      ctx.save();
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.45,
        Math.min(this.width, this.height) * 0.15,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.72
      );
      grad.addColorStop(0, 'rgba(255, 232, 184, 0.22)');
      grad.addColorStop(0.7, 'rgba(120, 82, 48, 0.1)');
      grad.addColorStop(1, 'rgba(38, 28, 22, 0.45)');
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    } else if (this.ambientLighting === 'neon') {
      ctx.save();
      const grad = ctx.createLinearGradient(0, 0, this.width, this.height);
      grad.addColorStop(0, 'rgba(255, 45, 148, 0.24)');
      grad.addColorStop(0.5, 'rgba(120, 90, 255, 0.1)');
      grad.addColorStop(1, 'rgba(0, 229, 255, 0.26)');
      ctx.globalCompositeOperation = 'overlay';
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    } else if (this.ambientLighting === 'vignette') {
      ctx.save();
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.5,
        Math.min(this.width, this.height) * 0.28,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.68
      );
      grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
      grad.addColorStop(1, 'rgba(28, 26, 23, 0.36)');
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }
  }

  public exportPNG(): string {
    const out = document.createElement('canvas');
    out.width = this.width;
    out.height = this.height;
    const ctx = out.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, this.width, this.height);

    for (const layer of this.layers) {
      if (!layer.visible) continue;
      const layerCanvas = this.layerCanvases.get(layer.id);
      if (!layerCanvas) continue;
      ctx.save();
      ctx.globalAlpha = layer.opacity;
      ctx.globalCompositeOperation = layer.blendMode;
      ctx.drawImage(layerCanvas, 0, 0);
      ctx.restore();
    }

    if (this.lineArtVisible) {
      ctx.save();
      ctx.globalAlpha = this.lineArtOpacity;
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(this.lineArtCanvas, 0, 0);
      ctx.restore();
    }

    this.renderFinishOverlays(ctx);
    return out.toDataURL('image/png');
  }

  public requestRender(): void {
    if (this.rafPending) return;
    this.rafPending = true;
    requestAnimationFrame(() => {
      this.rafPending = false;
      this.render();
    });
  }

  private render(): void {
    const ctx = this.displayCtx;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, this.width, this.height);

    for (const layer of this.layers) {
      if (!layer.visible) continue;
      const layerCanvas = this.layerCanvases.get(layer.id);
      if (!layerCanvas) continue;

      const isActiveStrokeLayer =
        this.isDrawing &&
        this.activeLayerId === layer.id &&
        this.activeStroke &&
        this.activeStroke.brush !== 'smudge' &&
        this.activeStroke.brush !== 'gradient';

      if (isActiveStrokeLayer && this.activeStroke) {
        const temp = this.compositeTempCanvas;
        const tCtx = this.compositeTempCtx;
        tCtx.clearRect(0, 0, this.width, this.height);
        tCtx.drawImage(layerCanvas, 0, 0);

        const maskedStroke = this.hasRegionMask ? this.getMaskedStrokePreview() : this.strokeCanvas;
        tCtx.save();
        tCtx.globalAlpha = this.activeStroke.opacity;
        tCtx.globalCompositeOperation =
          this.activeStroke.brush === 'eraser' ? 'destination-out' : 'source-over';
        tCtx.drawImage(maskedStroke, 0, 0);
        tCtx.restore();

        ctx.save();
        ctx.globalAlpha = layer.opacity;
        ctx.globalCompositeOperation = layer.blendMode;
        ctx.drawImage(temp, 0, 0);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = layer.opacity;
        ctx.globalCompositeOperation = layer.blendMode;
        ctx.drawImage(layerCanvas, 0, 0);
        ctx.restore();
      }
    }

    // Subtle animated region lock highlight
    const now = performance.now();
    const elapsed = now - this.highlightStart;
    if (this.highlightStart > 0 && elapsed < HIGHLIGHT_DURATION && this.regionLockedBounds) {
      const t = 1 - elapsed / HIGHLIGHT_DURATION;
      ctx.save();
      ctx.globalAlpha = t * t;
      ctx.drawImage(this.highlightCanvas, 0, 0);
      ctx.restore();
      this.requestRender();
    } else if (this.highlightStart > 0 && elapsed >= HIGHLIGHT_DURATION) {
      this.highlightStart = 0;
    }

    // Top locked line-art layer in multiply mode
    if (this.lineArtVisible) {
      ctx.save();
      ctx.globalAlpha = this.lineArtOpacity;
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(this.lineArtCanvas, 0, 0);
      ctx.restore();
    }

    // Paper Texture & Mood Lighting Overlays
    this.renderFinishOverlays(ctx);

    // Subtle dashed radial symmetry guides when enabled
    if (this.symmetryGuide > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(14, 124, 107, 0.28)';
      ctx.lineWidth = Math.max(1.5, Math.min(this.width, this.height) * 0.002);
      ctx.setLineDash([12, 12]);
      const cx = this.width / 2;
      const cy = this.height / 2;
      const maxR = Math.hypot(cx, cy);
      for (let i = 0; i < this.symmetryGuide; i++) {
        const a = (i * Math.PI * 2) / this.symmetryGuide - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(14, 124, 107, 0.45)';
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(5, Math.min(this.width, this.height) * 0.006), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Live Fade / Gradient Fill drag vector indicator
    if (
      this.isDrawing &&
      this.activeStroke?.brush === 'gradient' &&
      this.startPoint &&
      this.currentPoint
    ) {
      const s = this.startPoint;
      const e = this.currentPoint;
      ctx.save();
      ctx.strokeStyle = '#1c1a17';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(e.x, e.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Start color dot
      ctx.fillStyle = this.activeStroke.color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // End color dot
      ctx.fillStyle = this.activeStroke.secondaryColor;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private getMaskedStrokePreview(): HTMLCanvasElement {
    const c = this.maskedPreviewCanvas;
    const ctx = this.maskedPreviewCtx;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.drawImage(this.strokeCanvas, 0, 0);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(this.regionMaskCanvas, 0, 0);
    ctx.restore();
    return c;
  }

  public destroy(): void {
    this.layerCanvases.clear();
  }
}
