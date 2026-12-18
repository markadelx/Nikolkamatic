export type BrushType =
  | 'fineliner'
  | 'marker'
  | 'watercolor'
  | 'airbrush'
  | 'crayon'
  | 'glitter'
  | 'metallic'
  | 'rainbow'
  | 'gradient'
  | 'smudge'
  | 'eraser'
  | 'eyedropper';

export type MetallicFinish = 'gold' | 'silver' | 'rosegold' | 'chrome';
export type RainbowTheme = 'prism' | 'sunset' | 'aurora' | 'berry';
export type SymmetryMode = 1 | 2 | 4 | 8;
export type PaperTexture = 'none' | 'coldpress' | 'sketchbook' | 'canvas';
export type AmbientLighting = 'none' | 'golden' | 'moonlight' | 'lamp' | 'neon' | 'vignette';
export type HarmonyMode = 'none' | 'complementary' | 'analogous' | 'triadic' | 'split';

export type GeneratorCategory =
  | 'mandalas'
  | 'stained-glass'
  | 'botanical'
  | 'geometric-tiles'
  | 'pop-art'
  | 'isometric-city'
  | 'cosmic';

export type LayerBlendMode = 'source-over' | 'multiply' | 'overlay';

export interface LayerItem {
  id: string;
  name: string;
  visible: boolean;
  opacity: number; // 0 to 1
  blendMode: LayerBlendMode;
  thumbnail?: string;
}

export interface ColorPalette {
  id: string;
  name: string;
  description: string;
  colors: string[];
  isCustom?: boolean;
}

export interface BrushPreset {
  id: Exclude<BrushType, 'eyedropper'>;
  label: string;
  shortLabel: string;
  defaultSize: number;
  defaultOpacity: number;
  minSize: number;
  maxSize: number;
  supportsColor: boolean;
  description: string;
  category: 'classic' | 'fx' | 'utility';
}

export interface ColoringTemplate {
  id: string;
  name: string;
  subtitle: string;
  width: number;
  height: number;
  svg: string;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'default' | 'accent' | 'warning';
}

export interface HistoryDelta {
  layerId: string;
  x: number;
  y: number;
  before: ImageData;
  after: ImageData;
}

export interface CanvasMetrics {
  width: number;
  height: number;
  title: string;
}

export interface ReplayFrame {
  url: string;
  timestamp: number;
}
