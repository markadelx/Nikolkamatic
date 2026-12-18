import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Blend,
  Brush,
  Download,
  Droplets,
  Eraser,
  Film,
  FolderOpen,
  Hand,
  Highlighter,
  Layers,
  LayoutGrid,
  Lock,
  LockOpen,
  Maximize2,
  Minimize2,
  Minus,
  PaintBucket,
  Pencil,
  PenTool,
  Pipette,
  Plus,
  Rainbow,
  Redo2,
  RotateCw,
  Sparkles,
  SunMedium,
  Undo2,
  Upload,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import { soundEngine } from './audio/SoundEngine';
import { ColoringEngine } from './canvas/ColoringEngine';
import { BrushSettingsPopover } from './components/BrushSettingsPopover';
import { ColorPanel } from './components/ColorPanel';
import { FinishPopover } from './components/FinishPopover';
import { GeneratePageModal } from './components/GeneratePageModal';
import { LayersPanel } from './components/LayersPanel';
import { PdfPageSelectorModal } from './components/PdfPageSelectorModal';
import { PhotoConverterModal } from './components/PhotoConverterModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { ReplayModal } from './components/ReplayModal';
import { TemplateGalleryModal } from './components/TemplateGalleryModal';
import { AppThemeConfig, THEME_PRESETS, ThemePopover } from './components/ThemePopover';
import { getNextUniqueGreeting, GreetingEntry } from './utils/greetings';
import { BRUSH_PRESETS, CURATED_PALETTES } from './data/palettes';
import { COLORING_TEMPLATES, svgToDataUrl } from './data/templates';
import {
  AmbientLighting,
  BrushType,
  ColoringTemplate,
  ColorPalette,
  LayerBlendMode,
  LayerItem,
  MetallicFinish,
  PaperTexture,
  RainbowTheme,
  SymmetryMode,
  ToastMessage,
} from './types';
import {
  openPdfDocument,
  PdfDocumentProxy,
  renderPdfPageToCanvas,
} from './utils/pdfLoader';

const CUSTOM_PALETTES_STORAGE_KEY = 'chromatic_custom_palettes_v1';
const APP_THEME_STORAGE_KEY = 'nikolkamatic_theme_v1';

function loadSavedTheme(): AppThemeConfig {
  try {
    const raw = localStorage.getItem(APP_THEME_STORAGE_KEY);
    if (!raw) return THEME_PRESETS[0];
    const parsed = JSON.parse(raw) as AppThemeConfig;
    if (parsed && typeof parsed.desk === 'string' && typeof parsed.accent === 'string') {
      return parsed;
    }
    return THEME_PRESETS[0];
  } catch {
    return THEME_PRESETS[0];
  }
}

const DEFAULT_CUSTOM_PALETTE: ColorPalette = {
  id: 'my-palette',
  name: 'My Swatches',
  description: 'Saved custom colors stored locally',
  colors: ['#0e7c6b', '#e86f51', '#e9c46a', '#264653', '#f4a261'],
  isCustom: true,
};

function loadSavedPalettes(): ColorPalette[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PALETTES_STORAGE_KEY);
    if (!raw) return [DEFAULT_CUSTOM_PALETTE];
    const parsed = JSON.parse(raw) as ColorPalette[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [DEFAULT_CUSTOM_PALETTE];
    return parsed.map((p) => ({ ...p, isCustom: true }));
  } catch {
    return [DEFAULT_CUSTOM_PALETTE];
  }
}

function makeLayerId(): string {
  return `layer-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const BRUSH_ICONS: Record<Exclude<BrushType, 'eyedropper'>, React.FC<{ className?: string }>> = {
  fineliner: PenTool,
  marker: Highlighter,
  watercolor: Droplets,
  airbrush: Brush,
  crayon: Pencil,
  glitter: Sparkles,
  metallic: Wand2,
  rainbow: Rainbow,
  gradient: PaintBucket,
  smudge: Blend,
  eraser: Eraser,
};

export function App() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ColoringEngine | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const toastIdRef = useRef(0);
  const layerCounterRef = useRef(1);
  const regionToastShownRef = useRef(false);

  // Brush & Color State
  const [activeBrush, setActiveBrush] = useState<BrushType>('marker');
  const [previousBrush, setPreviousBrush] = useState<Exclude<BrushType, 'eyedropper'>>('marker');
  const [color, setColor] = useState('#0e7c6b');
  const [secondaryColor, setSecondaryColor] = useState('#f4a261');
  const [metallicFinish, setMetallicFinish] = useState<MetallicFinish>('gold');
  const [rainbowTheme, setRainbowTheme] = useState<RainbowTheme>('prism');
  const [blendWetness, setBlendWetness] = useState(0.65);
  const [symmetry, setSymmetry] = useState<SymmetryMode>(1);

  const [brushSizes, setBrushSizes] = useState<Record<Exclude<BrushType, 'eyedropper'>, number>>({
    fineliner: 8,
    marker: 32,
    watercolor: 44,
    airbrush: 56,
    crayon: 26,
    glitter: 34,
    metallic: 26,
    rainbow: 24,
    gradient: 32,
    smudge: 38,
    eraser: 28,
  });
  const [brushOpacities, setBrushOpacities] = useState<
    Record<Exclude<BrushType, 'eyedropper'>, number>
  >({
    fineliner: 1,
    marker: 0.72,
    watercolor: 0.48,
    airbrush: 0.45,
    crayon: 0.9,
    glitter: 0.95,
    metallic: 1,
    rainbow: 0.95,
    gradient: 1,
    smudge: 0.68,
    eraser: 1,
  });

  // Finish & ASMR Sounds
  const [paperTexture, setPaperTexture] = useState<PaperTexture>('none');
  const [ambientLighting, setAmbientLighting] = useState<AmbientLighting>('none');
  const [soundEnabled, setSoundEnabled] = useState(false);

  // Smart Controls & Apple Pencil Optimization
  const [stayInLines, setStayInLines] = useState(true);
  const [lineTolerance, setLineTolerance] = useState(175);
  const [pencilOnly, setPencilOnly] = useState(false);
  const [panMode, setPanMode] = useState(false);
  const [spacePanning, setSpacePanning] = useState(false);

  // Project & Layers State
  const [projectTitle, setProjectTitle] = useState(COLORING_TEMPLATES[0].name);
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(
    COLORING_TEMPLATES[0].id
  );
  const [canvasDims, setCanvasDims] = useState({
    width: COLORING_TEMPLATES[0].width,
    height: COLORING_TEMPLATES[0].height,
  });
  const [layers, setLayers] = useState<LayerItem[]>([
    { id: 'layer-base', name: 'Color Layer 1', visible: true, opacity: 1, blendMode: 'source-over' },
  ]);
  const [activeLayerId, setActiveLayerId] = useState('layer-base');
  const [lineArtVisible, setLineArtVisible] = useState(true);
  const [lineArtOpacity, setLineArtOpacity] = useState(1);
  const [lineArtContrast, setLineArtContrast] = useState(0);

  // Undo / Redo & Time-Lapse Count
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [replayCount, setReplayCount] = useState(0);

  // Palettes
  const [customPalettes, setCustomPalettes] = useState<ColorPalette[]>(() => loadSavedPalettes());
  const [activePaletteId, setActivePaletteId] = useState<string>(CURATED_PALETTES[0].id);

  // Personalized Theme & Endless Greeting for Niky / Nikolka
  const [appTheme, setAppTheme] = useState<AppThemeConfig>(() => loadSavedTheme());
  const [greeting, setGreeting] = useState<GreetingEntry>(() => getNextUniqueGreeting());
  const [showGreetingBanner, setShowGreetingBanner] = useState(true);

  // Panels & Modals
  const [openDrawer, setOpenDrawer] = useState<'none' | 'colors' | 'layers' | 'finish' | 'theme'>('none');
  const [showBrushPopover, setShowBrushPopover] = useState(false);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [showGeneratorModal, setShowGeneratorModal] = useState(false);
  const [showReplayModal, setShowReplayModal] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [pdfDoc, setPdfDoc] = useState<PdfDocumentProxy | null>(null);
  const [pdfFileName, setPdfFileName] = useState('');
  const [pendingPhoto, setPendingPhoto] = useState<{
    image: HTMLImageElement;
    name: string;
    objectUrl: string;
  } | null>(null);
  const [loadingImport, setLoadingImport] = useState(false);

  // Visual Micro-feedback
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [modeRippleKey, setModeRippleKey] = useState(0);
  const [regionLockedActive, setRegionLockedActive] = useState(false);

  // Viewport Zoom & Pan
  const [view, setView] = useState({ scale: 0.65, tx: 0, ty: 0 });
  const viewRef = useRef(view);
  viewRef.current = view;

  // Pointer & Multi-Touch Gesture Tracking
  const activeTouchesRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStateRef = useRef<{
    startDist: number;
    startScale: number;
    startMidX: number;
    startMidY: number;
    startTx: number;
    startTy: number;
  } | null>(null);
  const panDragRef = useRef<{
    startX: number;
    startY: number;
    startTx: number;
    startTy: number;
  } | null>(null);
  const drawingPointerIdRef = useRef<number | null>(null);

  const effectiveBrushKey: Exclude<BrushType, 'eyedropper'> =
    activeBrush === 'eyedropper' ? previousBrush : activeBrush;
  const activePreset = useMemo(
    () => BRUSH_PRESETS.find((b) => b.id === effectiveBrushKey) ?? BRUSH_PRESETS[0],
    [effectiveBrushKey]
  );

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'default', duration = 1700) => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      const id = ++toastIdRef.current;
      setToast({ id, text, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, duration);
    },
    []
  );

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_PALETTES_STORAGE_KEY, JSON.stringify(customPalettes));
    } catch {
      // Ignore quota errors gracefully
    }
  }, [customPalettes]);

  // Apply editable mood theme globally via CSS custom properties
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--app-desk', appTheme.desk);
    root.style.setProperty('--app-accent', appTheme.accent);
    root.classList.toggle('theme-dark', appTheme.dark);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', appTheme.desk);
    try {
      localStorage.setItem(APP_THEME_STORAGE_KEY, JSON.stringify(appTheme));
    } catch {
      // Ignore storage errors
    }
  }, [appTheme]);

  // Gently auto-hide initial greeting banner after a warm pause
  useEffect(() => {
    if (!showGreetingBanner) return;
    const t = window.setTimeout(() => setShowGreetingBanner(false), 6800);
    return () => window.clearTimeout(t);
  }, [showGreetingBanner, greeting]);

  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    engineRef.current?.setFinish(paperTexture, ambientLighting);
  }, [paperTexture, ambientLighting]);

  useEffect(() => {
    engineRef.current?.setSymmetryGuide(symmetry);
  }, [symmetry]);

  const fitCanvasToViewport = useCallback(
    (w = canvasDims.width, h = canvasDims.height) => {
      const vp = viewportRef.current;
      if (!vp) return;
      const rect = vp.getBoundingClientRect();
      const padX = window.innerWidth >= 768 ? 156 : 28;
      const padY = window.innerWidth >= 768 ? 132 : 186;
      const availW = Math.max(200, rect.width - padX);
      const availH = Math.max(200, rect.height - padY);
      const nextScale = Math.max(0.2, Math.min(1.5, Math.min(availW / w, availH / h)));
      setView({ scale: nextScale, tx: 0, ty: window.innerWidth < 768 ? -14 : 14 });
    },
    [canvasDims.width, canvasDims.height]
  );

  const refreshLayerThumbnail = useCallback((layerId: string) => {
    const engine = engineRef.current;
    if (!engine) return;
    const url = engine.getLayerThumbnail(layerId);
    if (!url) return;
    setLayers((prev) => prev.map((l) => (l.id === layerId ? { ...l, thumbnail: url } : l)));
  }, []);

  const loadSvgPage = useCallback(
    (svg: string, width: number, height: number, name: string, templateId: string | null, announce = true) => {
      const engine = engineRef.current;
      if (!engine) return;
      const img = new Image();
      img.onload = () => {
        const baseLayer: LayerItem = {
          id: makeLayerId(),
          name: 'Color Layer 1',
          visible: true,
          opacity: 1,
          blendMode: 'source-over',
        };
        layerCounterRef.current = 1;
        setLayers([baseLayer]);
        setActiveLayerId(baseLayer.id);
        setActiveTemplateId(templateId);
        setProjectTitle(name);
        setLineArtContrast(0);
        setLineArtVisible(true);
        setLineArtOpacity(1);

        engine.setLineArtContrast(0);
        engine.syncLayers([baseLayer], true, 1);
        engine.setLineArtFromImage(img, width, height);
        const size = engine.getSize();
        setCanvasDims(size);
        fitCanvasToViewport(size.width, size.height);
        if (announce) {
          soundEngine.playChime();
          showToast(`Loaded ${name}`, 'accent');
        }
      };
      img.src = svgToDataUrl(svg);
    },
    [fitCanvasToViewport, showToast]
  );

  const loadTemplate = useCallback(
    (template: ColoringTemplate, announce = true) => {
      loadSvgPage(template.svg, template.width, template.height, template.name, template.id, announce);
    },
    [loadSvgPage]
  );

  useEffect(() => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return;

    const engine = new ColoringEngine(canvas, {
      onHistoryChange: (undoAvail, redoAvail) => {
        setCanUndo(undoAvail);
        setCanRedo(redoAvail);
      },
      onRegionLockChange: (locked) => {
        setRegionLockedActive(locked);
        if (locked && !regionToastShownRef.current) {
          regionToastShownRef.current = true;
          showToast('Region locked', 'accent', 1000);
        }
      },
      onThumbnailDirty: refreshLayerThumbnail,
      onReplayCountChange: setReplayCount,
    });
    engineRef.current = engine;
    loadTemplate(COLORING_TEMPLATES[0], false);

    return () => {
      soundEngine.stopStroke();
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.syncLayers(layers, lineArtVisible, lineArtOpacity);
  }, [layers, lineArtVisible, lineArtOpacity]);

  useEffect(() => {
    const onResize = () => fitCanvasToViewport();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [fitCanvasToViewport]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          if (engineRef.current?.redo()) showToast('Redone', 'default', 850);
        } else {
          if (engineRef.current?.undo()) showToast('Undone', 'default', 850);
        }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        if (engineRef.current?.redo()) showToast('Redone', 'default', 850);
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        setSpacePanning(true);
      } else if (e.key === '[') {
        setBrushSizes((prev) => ({
          ...prev,
          [effectiveBrushKey]: Math.max(activePreset.minSize, prev[effectiveBrushKey] - 3),
        }));
      } else if (e.key === ']') {
        setBrushSizes((prev) => ({
          ...prev,
          [effectiveBrushKey]: Math.min(activePreset.maxSize, prev[effectiveBrushKey] + 3),
        }));
      } else if (e.key.toLowerCase() === 'e') {
        setActiveBrush('eraser');
      } else if (e.key.toLowerCase() === 'b') {
        setActiveBrush('fineliner');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ') setSpacePanning(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [activePreset.maxSize, activePreset.minSize, effectiveBrushKey, showToast]);

  const screenToCanvasPoint = useCallback((clientX: number, clientY: number) => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) * (canvas.width / rect.width),
      y: (clientY - rect.top) * (canvas.height / rect.height),
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const isPanningTool = panMode || spacePanning || e.button === 1;

    if (e.pointerType === 'touch') {
      activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouchesRef.current.size === 2) {
        if (drawingPointerIdRef.current !== null) {
          engineRef.current?.cancelStroke();
          soundEngine.stopStroke();
          drawingPointerIdRef.current = null;
        }
        const pts = Array.from(activeTouchesRef.current.values());
        pinchStateRef.current = {
          startDist: Math.max(10, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)),
          startScale: viewRef.current.scale,
          startMidX: (pts[0].x + pts[1].x) / 2,
          startMidY: (pts[0].y + pts[1].y) / 2,
          startTx: viewRef.current.tx,
          startTy: viewRef.current.ty,
        };
        return;
      }
      if (pencilOnly && !isPanningTool) return;
    }

    if (isPanningTool) {
      e.currentTarget.setPointerCapture(e.pointerId);
      panDragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        startTx: viewRef.current.tx,
        startTy: viewRef.current.ty,
      };
      return;
    }

    const pt = screenToCanvasPoint(e.clientX, e.clientY);
    if (!pt || !engineRef.current) return;

    if (activeBrush === 'eyedropper') {
      const picked = engineRef.current.sampleColorAt(pt.x, pt.y);
      setColor(picked);
      setActiveBrush(previousBrush);
      soundEngine.playClick();
      showToast(`Picked ${picked.toUpperCase()}`, 'accent', 1200);
      return;
    }

    const activeLayer = layers.find((l) => l.id === activeLayerId);
    if (!activeLayer || !activeLayer.visible) {
      showToast('Active layer is hidden', 'warning', 1400);
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    drawingPointerIdRef.current = e.pointerId;
    setShowBrushPopover(false);
    regionToastShownRef.current = false;

    const pressure = e.pointerType === 'pen' ? e.pressure : 0.54;
    const locked = engineRef.current.beginStroke(pt.x, pt.y, pressure, activeLayerId, {
      brush: effectiveBrushKey,
      color,
      secondaryColor,
      size: brushSizes[effectiveBrushKey],
      opacity: brushOpacities[effectiveBrushKey],
      stayInLines,
      lineTolerance,
      symmetry,
      metallicFinish,
      rainbowTheme,
      blendWetness,
    });
    soundEngine.startStroke(effectiveBrushKey);
    if (stayInLines && locked) setRegionLockedActive(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' && activeTouchesRef.current.has(e.pointerId)) {
      activeTouchesRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouchesRef.current.size === 2 && pinchStateRef.current) {
        const pts = Array.from(activeTouchesRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const p = pinchStateRef.current;
        setView({
          scale: Math.max(0.2, Math.min(4.0, p.startScale * (dist / p.startDist))),
          tx: p.startTx + (midX - p.startMidX),
          ty: p.startTy + (midY - p.startMidY),
        });
        return;
      }
    }

    if (panDragRef.current) {
      setView((prev) => ({
        ...prev,
        tx: panDragRef.current!.startTx + (e.clientX - panDragRef.current!.startX),
        ty: panDragRef.current!.startTy + (e.clientY - panDragRef.current!.startY),
      }));
      return;
    }

    if (drawingPointerIdRef.current !== e.pointerId || !engineRef.current) return;

    const native = e.nativeEvent;
    const events =
      typeof native.getCoalescedEvents === 'function' ? native.getCoalescedEvents() : [native];
    const samples = events.length > 0 ? events : [native];
    let totalDist = 0;
    let lastPressure = 0.54;

    for (const sample of samples) {
      const pt = screenToCanvasPoint(sample.clientX, sample.clientY);
      if (!pt) continue;
      lastPressure = sample.pointerType === 'pen' ? sample.pressure : 0.54;
      totalDist += engineRef.current.moveStroke(pt.x, pt.y, lastPressure);
    }

    soundEngine.modulateStroke(totalDist, lastPressure);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') {
      activeTouchesRef.current.delete(e.pointerId);
      if (activeTouchesRef.current.size < 2) pinchStateRef.current = null;
    }

    if (panDragRef.current) panDragRef.current = null;

    if (drawingPointerIdRef.current === e.pointerId) {
      const didFillPop = engineRef.current?.endStroke();
      soundEngine.stopStroke();
      if (didFillPop) soundEngine.playPop();
      drawingPointerIdRef.current = null;
      setRegionLockedActive(false);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > 0) {
      const factor = e.deltaY < 0 ? 1.09 : 0.92;
      setView((prev) => ({
        ...prev,
        scale: Math.max(0.2, Math.min(4, prev.scale * factor)),
      }));
    }
  };

  const applyImportedLineArt = useCallback(
    (source: HTMLImageElement | HTMLCanvasElement, title: string, contrast = 28) => {
      const engine = engineRef.current;
      if (!engine) return;

      const baseLayer: LayerItem = {
        id: makeLayerId(),
        name: 'Color Layer 1',
        visible: true,
        opacity: 1,
        blendMode: 'source-over',
      };
      layerCounterRef.current = 1;
      setLayers([baseLayer]);
      setActiveLayerId(baseLayer.id);
      setActiveTemplateId(null);
      setProjectTitle(title);
      setLineArtVisible(true);
      setLineArtOpacity(1);
      setLineArtContrast(contrast);

      engine.setLineArtContrast(contrast);
      engine.syncLayers([baseLayer], true, 1);
      if (source instanceof HTMLCanvasElement) {
        engine.setLineArtFromCanvas(source, false);
      } else {
        engine.setLineArtFromImage(source);
      }

      const nextSize = engine.getSize();
      setCanvasDims(nextSize);
      fitCanvasToViewport(nextSize.width, nextSize.height);
      soundEngine.playChime();
      showToast(`Imported ${title}`, 'accent');
    },
    [fitCanvasToViewport, showToast]
  );

  const handleImportedFile = useCallback(
    async (file: File) => {
      const isPdf =
        file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      const isImg = file.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(file.name);

      if (!isPdf && !isImg) {
        showToast('Please select a PNG, JPG, WEBP, or PDF file', 'warning', 2400);
        return;
      }

      if (isPdf) {
        setLoadingImport(true);
        try {
          const doc = await openPdfDocument(file);
          setPdfFileName(file.name.replace(/\.pdf$/i, ''));
          if (doc.numPages === 1) {
            const pageCanvas = await renderPdfPageToCanvas(doc, 1, 1450);
            applyImportedLineArt(pageCanvas, file.name.replace(/\.pdf$/i, ''));
            void doc.destroy();
          } else {
            setPdfDoc(doc);
          }
        } catch (err) {
          showToast(
            err instanceof Error ? err.message : 'Could not open PDF file',
            'warning',
            2800
          );
        } finally {
          setLoadingImport(false);
        }
        return;
      }

      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const cleanName = file.name.replace(/\.[^.]+$/, '');
        setPendingPhoto({ image: img, name: cleanName, objectUrl });
      };
      img.onerror = () => {
        showToast('Could not read that image', 'warning', 2200);
        URL.revokeObjectURL(objectUrl);
      };
      img.src = objectUrl;
    },
    [applyImportedLineArt, showToast]
  );

  const handleSelectPdfPage = async (pageNumber: number) => {
    if (!pdfDoc) return;
    try {
      const pageCanvas = await renderPdfPageToCanvas(pdfDoc, pageNumber, 1450);
      applyImportedLineArt(pageCanvas, `${pdfFileName} · p.${pageNumber}`);
    } catch {
      showToast('Could not render that PDF page', 'warning');
    } finally {
      void pdfDoc.destroy();
      setPdfDoc(null);
    }
  };

  // Drag-and-Drop onto Studio Desk
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isDraggingFile) setIsDraggingFile(true);
  };
  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDraggingFile(false);
  };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleImportedFile(file);
  };

  // Layer Actions
  const handleAddLayer = () => {
    layerCounterRef.current += 1;
    const newLayer: LayerItem = {
      id: makeLayerId(),
      name: `Color Layer ${layerCounterRef.current}`,
      visible: true,
      opacity: 1,
      blendMode: 'source-over',
    };
    setLayers((prev) => [...prev, newLayer]);
    setActiveLayerId(newLayer.id);
    soundEngine.playClick();
    showToast('Layer added');
  };

  const handleDuplicateLayer = (id: string) => {
    const idx = layers.findIndex((l) => l.id === id);
    if (idx === -1) return;
    const src = layers[idx];
    const copyId = makeLayerId();
    const copy: LayerItem = { ...src, id: copyId, name: `${src.name} Copy` };
    const next = [...layers];
    next.splice(idx + 1, 0, copy);
    setLayers(next);
    setActiveLayerId(copyId);
    requestAnimationFrame(() => engineRef.current?.duplicateLayerCanvas(id, copyId));
    soundEngine.playClick();
    showToast('Layer duplicated');
  };

  const handleDeleteLayer = (id: string) => {
    if (layers.length <= 1) return;
    const next = layers.filter((l) => l.id !== id);
    setLayers(next);
    if (activeLayerId === id) setActiveLayerId(next[next.length - 1].id);
    showToast('Layer deleted');
  };

  const handleMoveLayer = (id: string, direction: 'up' | 'down') => {
    const idx = layers.findIndex((l) => l.id === id);
    if (idx === -1) return;
    const target = direction === 'up' ? idx + 1 : idx - 1;
    if (target < 0 || target >= layers.length) return;
    const next = [...layers];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    setLayers(next);
  };

  // Palette Customization
  const handleSaveSwatch = (hex: string) => {
    const normalized = hex.toLowerCase();
    const targetPalette =
      customPalettes.find((p) => p.id === activePaletteId) ?? customPalettes[0];
    if (!targetPalette) return;
    if (targetPalette.colors.some((c) => c.toLowerCase() === normalized)) {
      showToast('Color already saved', 'default', 1100);
      return;
    }
    setCustomPalettes((prev) =>
      prev.map((p) =>
        p.id === targetPalette.id ? { ...p, colors: [normalized, ...p.colors] } : p
      )
    );
    setActivePaletteId(targetPalette.id);
    soundEngine.playClick();
    showToast(`Saved to ${targetPalette.name}`, 'accent', 1300);
  };

  const handleRemoveSwatch = (paletteId: string, hex: string) => {
    setCustomPalettes((prev) =>
      prev.map((p) =>
        p.id === paletteId
          ? { ...p, colors: p.colors.filter((c) => c.toLowerCase() !== hex.toLowerCase()) }
          : p
      )
    );
  };

  const handleCreatePalette = (name: string) => {
    const newPal: ColorPalette = {
      id: `custom-${Date.now()}`,
      name,
      description: 'Custom palette',
      colors: [color],
      isCustom: true,
    };
    setCustomPalettes((prev) => [newPal, ...prev]);
    setActivePaletteId(newPal.id);
    soundEngine.playClick();
    showToast(`Created "${name}"`, 'accent');
  };

  const handleAddExtractedPalette = (colors: string[], name: string) => {
    const newPal: ColorPalette = {
      id: `extracted-${Date.now()}`,
      name,
      description: 'Extracted from photo',
      colors,
      isCustom: true,
    };
    setCustomPalettes((prev) => [newPal, ...prev]);
    setActivePaletteId(newPal.id);
    setOpenDrawer('colors');
    soundEngine.playChime();
    showToast(`Saved palette "${name}"`, 'accent');
  };

  const handleDeletePalette = (paletteId: string) => {
    const next = customPalettes.filter((p) => p.id !== paletteId);
    if (next.length === 0) return;
    setCustomPalettes(next);
    if (activePaletteId === paletteId) setActivePaletteId(next[0].id);
  };

  const handleExportPng = () => {
    const engine = engineRef.current;
    if (!engine) return;
    const url = engine.exportPNG();
    const link = document.createElement('a');
    const safeName = projectTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    link.download = `${safeName || 'nikolkamatic-artwork'}.png`;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    link.remove();
    soundEngine.playPop();
    showToast('Saved PNG artwork!', 'accent');
  };

  const toggleBrush = (id: Exclude<BrushType, 'eyedropper'>) => {
    soundEngine.playClick();
    if (activeBrush === id) {
      setShowBrushPopover((v) => !v);
    } else {
      setActiveBrush(id);
      setPreviousBrush(id);
      setPanMode(false);
      setModeRippleKey((k) => k + 1);
    }
  };

  const cycleSymmetry = () => {
    const order: SymmetryMode[] = [1, 2, 4, 8];
    const next = order[(order.indexOf(symmetry) + 1) % order.length];
    setSymmetry(next);
    soundEngine.playClick();
    showToast(next === 1 ? 'Symmetry off' : `${next}-way symmetry`, next === 1 ? 'default' : 'accent', 1100);
  };

  const toggleStayInLines = () => {
    soundEngine.playClick();
    setStayInLines((prev) => {
      const next = !prev;
      setModeRippleKey((k) => k + 1);
      showToast(next ? 'Stay in Lines enabled' : 'Free coloring mode', next ? 'accent' : 'default');
      return next;
    });
  };

  const togglePencilOnly = () => {
    soundEngine.playClick();
    setPencilOnly((prev) => {
      const next = !prev;
      showToast(next ? 'Pencil-Only (Palm Rejection ON)' : 'Touch & Pencil drawing ON');
      return next;
    });
  };

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        soundEngine.setEnabled(true);
        soundEngine.playChime();
        showToast('Studio ASMR sounds on', 'accent', 1300);
      } else {
        showToast('Sounds muted', 'default', 1000);
      }
      return next;
    });
  };

  return (
    <div
      className="studio-desk relative h-dvh w-full overflow-hidden overscroll-none select-none"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleImportedFile(file);
          e.target.value = '';
        }}
      />

      {/* Interactive Canvas Viewport */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className={`relative flex h-full w-full items-center justify-center overflow-hidden ${
          panMode || spacePanning ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
        }`}
        style={{ touchAction: 'none' }}
      >
        <div
          style={{
            transform: `translate3d(${view.tx}px, ${view.ty}px, 0) scale(${view.scale})`,
            transformOrigin: 'center center',
            willChange: 'transform',
          }}
        >
          <div
            className={`paper-shadow relative overflow-hidden rounded-lg bg-white transition-shadow duration-200 ${
              regionLockedActive ? 'ring-4 ring-[#0e7c6b]/45' : ''
            }`}
            style={{ width: canvasDims.width, height: canvasDims.height }}
          >
            <canvas
              ref={displayCanvasRef}
              width={canvasDims.width}
              height={canvasDims.height}
              className="block h-full w-full"
              style={{ touchAction: 'none' }}
            />
          </div>
        </div>
      </div>

      {/* Animated Toast Notification */}
      {toast && (
        <div
          key={toast.id}
          className={`animate-toast pointer-events-none fixed left-1/2 top-[calc(env(safe-area-inset-top)+76px)] z-50 flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold shadow-lg ${
            toast.tone === 'accent'
              ? 'bg-[#0e7c6b] text-white'
              : toast.tone === 'warning'
              ? 'bg-[#c85a3b] text-white'
              : 'bg-[#1c1a17] text-white'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Drag & Drop Overlay */}
      {isDraggingFile && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#0e7c6b]/15 p-8 backdrop-blur-sm">
          <div className="glass-panel animate-spring-pop flex flex-col items-center gap-3 rounded-3xl px-10 py-8 ring-2 ring-dashed ring-[#0e7c6b]">
            <Upload className="h-10 w-10 text-[#0e7c6b]" />
            <div className="font-display text-xl font-extrabold text-[#1c1a17]">
              Drop photo, line art, or PDF book
            </div>
            <p className="text-xs text-[#625c53]">
              Convert photos to coloring lines or pick pages from any PDF
            </p>
          </div>
        </div>
      )}

      {/* Warm Non-Duplicate Greeting Banner for Niky / Nikolka */}
      {showGreetingBanner && !zenMode && (
        <div className="px-safe pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+76px)] z-40 flex justify-center">
          <div className="glass-panel animate-spring-pop pointer-events-auto flex max-w-lg items-center gap-2.5 rounded-3xl px-4 py-2.5 shadow-lg">
            <span className="text-xl leading-none" aria-hidden="true">
              {greeting.emoji}
            </span>
            <span className="text-xs font-semibold leading-snug text-[var(--app-ink)] sm:text-[13px]">
              {greeting.text}
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setGreeting(getNextUniqueGreeting());
              }}
              title="Show another lovely message"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black/[0.06] text-xs transition hover:scale-110 active:scale-95"
              aria-label="New greeting message"
            >
              ↻
            </button>
            <button
              type="button"
              onClick={() => setShowGreetingBanner(false)}
              aria-label="Dismiss greeting"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--app-muted)] transition hover:bg-black/[0.06] active:scale-95"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Top Floating Frosted Studio Bar */}
      {!zenMode ? (
        <header className="pt-safe px-safe pointer-events-none fixed inset-x-0 top-0 z-30 flex justify-center sm:pl-[max(1rem,env(safe-area-inset-left))] sm:pr-[max(1rem,env(safe-area-inset-right))]">
          <div className="glass-panel studio-scroll pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-3xl px-2 py-1.5 sm:gap-1.5 sm:px-3 sm:py-2">
            <div className="flex shrink-0 items-center gap-2 pl-1.5 pr-1">
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-[13px] font-extrabold text-white shadow-sm"
                style={{ backgroundColor: 'var(--app-accent)' }}
                aria-hidden="true"
              >
                N
              </span>
              <span className="brand-wordmark text-[18px] text-[var(--app-ink)] whitespace-nowrap sm:text-[19px]">
                Nikolkamatic
              </span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playChime();
                  setGreeting(getNextUniqueGreeting());
                  setShowGreetingBanner(true);
                }}
                title="New message for Niky"
                aria-label="Show a new lovely greeting"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm transition hover:scale-110 hover:bg-black/[0.06] active:scale-90"
              >
                {greeting.emoji}
              </button>
            </div>

            <div className="h-6 w-px shrink-0 bg-black/10" />

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setShowTemplatesModal(true);
              }}
              className="flex h-10 shrink-0 items-center gap-1.5 rounded-2xl px-2.5 text-xs font-semibold text-[var(--app-ink)] transition hover:bg-black/6 active:scale-95 whitespace-nowrap"
              title="Browse starter templates"
            >
              <LayoutGrid className="h-4 w-4" />
              <span className="hidden xl:inline">Templates</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setShowGeneratorModal(true);
              }}
              className="flex h-10 shrink-0 items-center gap-1.5 rounded-2xl px-2.5 text-xs font-bold text-[#e86f51] transition hover:bg-[#e86f51]/10 active:scale-95 whitespace-nowrap"
              title="Infinite coloring page generator"
            >
              <Wand2 className="h-4 w-4" />
              <span className="hidden lg:inline">Generate</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={loadingImport}
              className="flex h-10 shrink-0 items-center gap-1.5 rounded-2xl px-2.5 text-xs font-semibold text-[var(--app-ink)] transition hover:bg-black/6 active:scale-95 disabled:opacity-50 whitespace-nowrap"
              title="Import photo, image, or multi-page PDF"
            >
              <FolderOpen className="h-4 w-4" />
              <span className="hidden xl:inline">{loadingImport ? 'Loading…' : 'Import'}</span>
            </button>

            <div className="h-6 w-px shrink-0 bg-black/10" />

            {/* Stay in Lines */}
            <button
              type="button"
              onClick={toggleStayInLines}
              style={
                stayInLines
                  ? { backgroundColor: 'var(--app-accent)' }
                  : undefined
              }
              className={`relative flex h-10 shrink-0 items-center gap-1.5 overflow-hidden rounded-2xl px-3 text-xs font-bold transition active:scale-95 whitespace-nowrap ${
                stayInLines
                  ? 'text-white shadow-md'
                  : 'bg-black/[0.07] text-[var(--app-ink)] hover:bg-black/12'
              }`}
              title="Smart Region Lock: stay inside enclosed lines"
            >
              {stayInLines ? (
                <Lock className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <LockOpen className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="hidden sm:inline">Stay in Lines</span>
              <span className="sm:hidden">Lines</span>
              <span
                key={`ripple-${modeRippleKey}`}
                className="animate-mode-ripple pointer-events-none absolute inset-0 rounded-2xl bg-white/30"
              />
            </button>

            <div className="h-6 w-px shrink-0 bg-black/10" />

            {/* Undo / Redo */}
            <button
              type="button"
              disabled={!canUndo}
              onClick={() => {
                if (engineRef.current?.undo()) showToast('Undone', 'default', 850);
              }}
              aria-label="Undo"
              title="Undo (Cmd/Ctrl+Z)"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[var(--app-ink)] transition hover:bg-black/6 disabled:opacity-30 active:scale-95"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={() => {
                if (engineRef.current?.redo()) showToast('Redone', 'default', 850);
              }}
              aria-label="Redo"
              title="Redo (Cmd/Ctrl+Shift+Z)"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[var(--app-ink)] transition hover:bg-black/6 disabled:opacity-30 active:scale-95"
            >
              <Redo2 className="h-4 w-4" />
            </button>

            <div className="h-6 w-px shrink-0 bg-black/10" />

            {/* Finish & Vibe */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setOpenDrawer((d) => (d === 'finish' ? 'none' : 'finish'));
              }}
              title="Paper texture & ambient lighting"
              className={`flex h-10 shrink-0 items-center gap-1.5 rounded-2xl px-2.5 text-xs font-semibold transition active:scale-95 whitespace-nowrap ${
                openDrawer === 'finish' || paperTexture !== 'none' || ambientLighting !== 'none'
                  ? 'bg-[#1c1a17] text-white'
                  : 'text-[#1c1a17] hover:bg-black/6'
              }`}
            >
              <SunMedium className="h-4 w-4" />
              <span className="hidden xl:inline">Finish</span>
            </button>

            {/* Time-Lapse Replay */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setShowReplayModal(true);
              }}
              disabled={replayCount === 0}
              title="Watch time-lapse replay"
              className="flex h-10 shrink-0 items-center gap-1.5 rounded-2xl px-2.5 text-xs font-semibold text-[#1c1a17] transition hover:bg-black/6 disabled:opacity-35 active:scale-95 whitespace-nowrap"
            >
              <Film className="h-4 w-4" />
              <span className="hidden xl:inline">Replay</span>
            </button>

            {/* Layers */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setOpenDrawer((d) => (d === 'layers' ? 'none' : 'layers'));
              }}
              title="Layers"
              className={`flex h-10 shrink-0 items-center gap-1.5 rounded-2xl px-2.5 text-xs font-semibold transition active:scale-95 whitespace-nowrap ${
                openDrawer === 'layers'
                  ? 'bg-[#1c1a17] text-white'
                  : 'text-[#1c1a17] hover:bg-black/6'
              }`}
            >
              <Layers className="h-4 w-4" />
              <span className="hidden 2xl:inline">Layers</span>
            </button>

            {/* Theme Mood Picker */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setOpenDrawer((d) => (d === 'theme' ? 'none' : 'theme'));
              }}
              aria-label="Edit studio theme"
              title="Edit studio mood theme & colors"
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition active:scale-95 ${
                openDrawer === 'theme'
                  ? 'bg-black/[0.1] ring-2 ring-[var(--app-accent)]'
                  : 'hover:bg-black/[0.06]'
              }`}
            >
              <span
                className="h-5 w-5 rounded-full ring-2 ring-white shadow-sm"
                style={{ backgroundColor: appTheme.accent }}
              />
            </button>

            {/* ASMR Studio Sounds Toggle */}
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Mute studio sounds' : 'Enable ASMR studio sounds'}
              title={soundEnabled ? 'ASMR Studio Sounds ON' : 'Enable ASMR Studio Sounds'}
              style={
                soundEnabled ? { color: 'var(--app-accent)' } : undefined
              }
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition active:scale-95 ${
                soundEnabled
                  ? 'bg-black/[0.06]'
                  : 'text-[var(--app-muted)] hover:bg-black/[0.06] hover:text-[var(--app-ink)]'
              }`}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            {/* Export PNG */}
            <button
              type="button"
              onClick={handleExportPng}
              title="Export artwork as PNG"
              className="flex h-10 shrink-0 items-center gap-1.5 rounded-2xl bg-[#1c1a17] px-3 text-xs font-semibold text-white transition hover:bg-[#322f2a] active:scale-95 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Export</span>
            </button>

            <PWAInstallButton />

            {/* Focus Mode */}
            <button
              type="button"
              onClick={() => {
                setZenMode(true);
                setOpenDrawer('none');
                setShowBrushPopover(false);
              }}
              aria-label="Maximize canvas"
              title="Focus mode"
              className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[#5b564e] transition hover:bg-black/6 hover:text-[#1c1a17] active:scale-95 sm:flex"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </header>
      ) : (
        <button
          type="button"
          onClick={() => setZenMode(false)}
          className="glass-panel animate-spring-pop fixed right-[max(1rem,env(safe-area-inset-right))] top-[max(1rem,env(safe-area-inset-top))] z-40 flex h-11 items-center gap-2 rounded-2xl px-3.5 text-xs font-bold text-[#1c1a17] active:scale-95"
        >
          <Minimize2 className="h-4 w-4" />
          Show Tools
        </button>
      )}

      {/* Left Floating Vertical Tool Dock (md+) / Bottom Thumb Dock (phones) */}
      {!zenMode && (
        <aside className="pb-safe px-safe pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center md:inset-x-auto md:bottom-[max(1rem,env(safe-area-inset-bottom))] md:left-[max(1rem,env(safe-area-inset-left))] md:top-[calc(env(safe-area-inset-top)+82px)] md:items-center md:px-0 md:pb-0">
          <div className="glass-panel studio-scroll pointer-events-auto flex max-h-full max-w-full items-center gap-1 overflow-x-auto rounded-3xl p-2 md:flex-col md:overflow-x-visible md:overflow-y-auto">
            {BRUSH_PRESETS.map((preset) => {
              const Icon = BRUSH_ICONS[preset.id];
              const isSelected = activeBrush === preset.id && !panMode;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => toggleBrush(preset.id)}
                  title={`${preset.label} (tap again for options)`}
                  aria-label={preset.label}
                  className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition active:scale-95 md:h-11 md:w-11 ${
                    isSelected
                      ? 'bg-[#1c1a17] text-white shadow-md'
                      : 'text-[var(--app-muted)] hover:bg-black/6 hover:text-[var(--app-ink)]'
                  }`}
                >
                  <Icon className="h-[19px] w-[19px]" />
                </button>
              );
            })}

            <div className="mx-0.5 h-7 w-px shrink-0 bg-black/10 md:mx-0 md:my-0.5 md:h-px md:w-7" />

            {/* Dual Color Swatch Indicator */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setOpenDrawer((d) => (d === 'colors' ? 'none' : 'colors'));
              }}
              aria-label="Open color palettes"
              title="Color palettes, harmony & spectrum picker"
              className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition active:scale-95 ${
                openDrawer === 'colors' ? 'bg-black/8' : 'hover:bg-black/6'
              }`}
            >
              <span
                className="absolute bottom-1.5 right-1.5 h-4 w-4 rounded-full ring-2 ring-white shadow-sm"
                style={{ backgroundColor: secondaryColor }}
              />
              <span
                className="relative -translate-x-1 -translate-y-1 h-6 w-6 rounded-full ring-2 ring-white shadow-[0_2px_8px_rgba(0,0,0,0.24)]"
                style={{ backgroundColor: color }}
              />
            </button>

            {/* Size & Options Popover */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setShowBrushPopover((v) => !v);
              }}
              aria-label="Brush settings"
              title="Brush size, opacity & FX options"
              className={`flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-2xl text-[10px] font-bold tabular-nums transition active:scale-95 md:h-11 md:w-11 ${
                showBrushPopover
                  ? 'bg-[#0e7c6b] text-white'
                  : 'text-[var(--app-muted)] hover:bg-black/6 hover:text-[var(--app-ink)]'
              }`}
            >
              <span
                className="mb-0.5 block rounded-full"
                style={{
                  width: `${Math.max(4, Math.min(16, brushSizes[effectiveBrushKey] / 5.5))}px`,
                  height: `${Math.max(4, Math.min(16, brushSizes[effectiveBrushKey] / 5.5))}px`,
                  backgroundColor: showBrushPopover ? '#ffffff' : '#1c1a17',
                }}
              />
              <span>{brushSizes[effectiveBrushKey]}</span>
            </button>

            {/* Radial Symmetry Cycle */}
            <button
              type="button"
              onClick={cycleSymmetry}
              aria-label="Toggle radial symmetry"
              title="Cycle radial kaleidoscope symmetry (Off / 2x / 4x / 8x)"
              className={`flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-2xl text-[9px] font-extrabold tabular-nums transition active:scale-95 md:h-11 md:w-11 ${
                symmetry > 1
                  ? 'bg-[#0e7c6b] text-white shadow-md'
                  : 'text-[var(--app-muted)] hover:bg-black/6 hover:text-[var(--app-ink)]'
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span className="leading-tight">{symmetry === 1 ? '1×' : `${symmetry}×`}</span>
            </button>

            {/* Eyedropper */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setActiveBrush((cur) => (cur === 'eyedropper' ? previousBrush : 'eyedropper'));
                setPanMode(false);
              }}
              aria-label="Eyedropper"
              title="Sample color from canvas"
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition active:scale-95 md:h-11 md:w-11 ${
                activeBrush === 'eyedropper'
                  ? 'bg-[#0e7c6b] text-white shadow-md'
                  : 'text-[var(--app-muted)] hover:bg-black/6 hover:text-[var(--app-ink)]'
              }`}
            >
              <Pipette className="h-[18px] w-[18px]" />
            </button>

            {/* Hand / Pan Tool */}
            <button
              type="button"
              onClick={() => setPanMode((p) => !p)}
              aria-label="Pan canvas"
              title="Pan canvas (or hold Space)"
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition active:scale-95 md:h-11 md:w-11 ${
                panMode
                  ? 'bg-[#1c1a17] text-white shadow-md'
                  : 'text-[#4e4941] hover:bg-black/6 hover:text-[#1c1a17]'
              }`}
            >
              <Hand className="h-[18px] w-[18px]" />
            </button>

            {/* Pencil-Only / Palm Rejection */}
            <button
              type="button"
              onClick={togglePencilOnly}
              aria-label={pencilOnly ? 'Disable palm rejection' : 'Enable Pencil-Only mode'}
              title={
                pencilOnly
                  ? 'Pencil-Only ON (touch ignored for drawing)'
                  : 'Enable Pencil-Only / Palm Rejection'
              }
              className={`flex h-10 shrink-0 items-center justify-center rounded-2xl px-2.5 text-[10px] font-bold transition active:scale-95 md:h-11 md:w-11 md:px-0 ${
                pencilOnly
                  ? 'bg-[#0e7c6b] text-white shadow-md'
                  : 'text-[var(--app-muted)] hover:bg-black/6 hover:text-[var(--app-ink)]'
              }`}
            >
              {pencilOnly ? 'Pen' : 'All'}
            </button>
          </div>
        </aside>
      )}

      {/* Floating Brush Settings Popover */}
      {!zenMode && showBrushPopover && (
        <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] left-1/2 z-40 -translate-x-1/2 md:bottom-auto md:left-[calc(env(safe-area-inset-left)+5.5rem)] md:top-1/2 md:translate-x-0 md:-translate-y-1/2">
          <BrushSettingsPopover
            preset={activePreset}
            size={brushSizes[effectiveBrushKey]}
            opacity={brushOpacities[effectiveBrushKey]}
            color={color}
            secondaryColor={secondaryColor}
            blendWetness={blendWetness}
            metallicFinish={metallicFinish}
            rainbowTheme={rainbowTheme}
            symmetry={symmetry}
            lineTolerance={lineTolerance}
            stayInLines={stayInLines}
            onSizeChange={(s) =>
              setBrushSizes((prev) => ({ ...prev, [effectiveBrushKey]: s }))
            }
            onOpacityChange={(op) =>
              setBrushOpacities((prev) => ({ ...prev, [effectiveBrushKey]: op }))
            }
            onBlendWetnessChange={setBlendWetness}
            onMetallicFinishChange={setMetallicFinish}
            onRainbowThemeChange={setRainbowTheme}
            onSymmetryChange={setSymmetry}
            onLineToleranceChange={setLineTolerance}
            onClose={() => setShowBrushPopover(false)}
          />
        </div>
      )}

      {/* Right Floating Drawers (Colors / Layers / Finish) */}
      {!zenMode && openDrawer !== 'none' && (
        <div className="fixed right-[max(0.75rem,env(safe-area-inset-right))] top-[calc(env(safe-area-inset-top)+72px)] z-30 md:right-[max(1rem,env(safe-area-inset-right))] md:top-[calc(env(safe-area-inset-top)+82px)]">
          {openDrawer === 'colors' && (
            <ColorPanel
              color={color}
              secondaryColor={secondaryColor}
              onSelectColor={(hex) => {
                setColor(hex);
                soundEngine.playClick();
              }}
              onSelectSecondaryColor={(hex) => {
                setSecondaryColor(hex);
                soundEngine.playClick();
              }}
              curatedPalettes={CURATED_PALETTES}
              customPalettes={customPalettes}
              activePaletteId={activePaletteId}
              onSelectPalette={setActivePaletteId}
              onSaveSwatch={handleSaveSwatch}
              onRemoveSwatch={handleRemoveSwatch}
              onCreatePalette={handleCreatePalette}
              onAddExtractedPalette={handleAddExtractedPalette}
              onDeletePalette={handleDeletePalette}
              onActivateEyedropper={() => {
                setActiveBrush('eyedropper');
                setPanMode(false);
                showToast('Tap canvas to sample a color', 'accent', 1500);
              }}
              eyedropperActive={activeBrush === 'eyedropper'}
              onClose={() => setOpenDrawer('none')}
            />
          )}

          {openDrawer === 'layers' && (
            <LayersPanel
              layers={layers}
              activeLayerId={activeLayerId}
              lineArtVisible={lineArtVisible}
              lineArtOpacity={lineArtOpacity}
              lineArtContrast={lineArtContrast}
              onSelectLayer={setActiveLayerId}
              onAddLayer={handleAddLayer}
              onDuplicateLayer={handleDuplicateLayer}
              onDeleteLayer={handleDeleteLayer}
              onClearLayer={(id) => {
                engineRef.current?.clearLayer(id);
                showToast('Layer cleared');
              }}
              onMoveLayer={handleMoveLayer}
              onToggleLayerVisibility={(id) =>
                setLayers((prev) =>
                  prev.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l))
                )
              }
              onLayerOpacityChange={(id, opacity) =>
                setLayers((prev) =>
                  prev.map((l) => (l.id === id ? { ...l, opacity } : l))
                )
              }
              onLayerBlendModeChange={(id, blendMode: LayerBlendMode) =>
                setLayers((prev) =>
                  prev.map((l) => (l.id === id ? { ...l, blendMode } : l))
                )
              }
              onToggleLineArtVisibility={() => setLineArtVisible((v) => !v)}
              onLineArtOpacityChange={setLineArtOpacity}
              onLineArtContrastChange={(c) => {
                setLineArtContrast(c);
                engineRef.current?.setLineArtContrast(c);
              }}
              onClose={() => setOpenDrawer('none')}
            />
          )}

          {openDrawer === 'finish' && (
            <FinishPopover
              paperTexture={paperTexture}
              ambientLighting={ambientLighting}
              onPaperTextureChange={(tex) => {
                setPaperTexture(tex);
                soundEngine.playClick();
              }}
              onAmbientLightingChange={(light) => {
                setAmbientLighting(light);
                soundEngine.playClick();
              }}
              onClose={() => setOpenDrawer('none')}
            />
          )}

          {openDrawer === 'theme' && (
            <ThemePopover
              theme={appTheme}
              onChange={(next) => {
                setAppTheme(next);
                soundEngine.playClick();
              }}
              onClose={() => setOpenDrawer('none')}
            />
          )}
        </div>
      )}

      {/* Bottom Right Floating Zoom Pill (md+) */}
      {!zenMode && (
        <div className="glass-panel fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-[max(1rem,env(safe-area-inset-right))] z-20 hidden items-center gap-1 rounded-2xl p-1 md:flex">
          <button
            type="button"
            onClick={() => setView((v) => ({ ...v, scale: Math.max(0.2, v.scale * 0.85) }))}
            aria-label="Zoom out"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--app-muted)] hover:bg-black/6 active:scale-95"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => fitCanvasToViewport()}
            title="Fit canvas to screen"
            className="h-8 min-w-[52px] rounded-xl px-2 text-xs font-bold tabular-nums text-[var(--app-ink)] hover:bg-black/6 active:scale-95"
          >
            {Math.round(view.scale * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setView((v) => ({ ...v, scale: Math.min(4, v.scale * 1.18) }))}
            aria-label="Zoom in"
            className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--app-muted)] hover:bg-black/6 active:scale-95"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Modals */}
      {showTemplatesModal && (
        <TemplateGalleryModal
          templates={COLORING_TEMPLATES}
          activeTemplateId={activeTemplateId}
          onSelectTemplate={(tpl) => {
            setShowTemplatesModal(false);
            loadTemplate(tpl);
          }}
          onTriggerImport={() => fileInputRef.current?.click()}
          onClose={() => setShowTemplatesModal(false)}
        />
      )}

      {showGeneratorModal && (
        <GeneratePageModal
          onLoadGenerated={(gen) => {
            setShowGeneratorModal(false);
            loadSvgPage(gen.svg, gen.width, gen.height, gen.name, null, true);
          }}
          onClose={() => setShowGeneratorModal(false)}
        />
      )}

      {pendingPhoto && (
        <PhotoConverterModal
          image={pendingPhoto.image}
          fileName={pendingPhoto.name}
          onImport={(src, title) => {
            const url = pendingPhoto.objectUrl;
            setPendingPhoto(null);
            applyImportedLineArt(src, title, src instanceof HTMLCanvasElement ? 0 : 28);
            URL.revokeObjectURL(url);
          }}
          onExtractPalette={(colors, name) => handleAddExtractedPalette(colors, name)}
          onClose={() => {
            URL.revokeObjectURL(pendingPhoto.objectUrl);
            setPendingPhoto(null);
          }}
        />
      )}

      {pdfDoc && (
        <PdfPageSelectorModal
          doc={pdfDoc}
          fileName={pdfFileName}
          onSelectPage={(pageNum) => void handleSelectPdfPage(pageNum)}
          onClose={() => {
            void pdfDoc.destroy();
            setPdfDoc(null);
          }}
        />
      )}

      {showReplayModal && (
        <ReplayModal
          frames={engineRef.current?.getReplayFrames() ?? []}
          title={projectTitle}
          onClose={() => setShowReplayModal(false)}
        />
      )}

      <OfflineIndicator />
    </div>
  );
}

export default App;
