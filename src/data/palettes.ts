import {
  BrushPreset,
  ColorPalette,
  HarmonyMode,
  MetallicFinish,
  RainbowTheme,
} from '../types';

export const BRUSH_PRESETS: BrushPreset[] = [
  {
    id: 'fineliner',
    label: 'Fine Liner',
    shortLabel: 'Ink',
    defaultSize: 8,
    defaultOpacity: 1,
    minSize: 2,
    maxSize: 48,
    supportsColor: true,
    description: 'Crisp, pressure-sensitive ink linework',
    category: 'classic',
  },
  {
    id: 'marker',
    label: 'Studio Marker',
    shortLabel: 'Marker',
    defaultSize: 32,
    defaultOpacity: 0.72,
    minSize: 8,
    maxSize: 120,
    supportsColor: true,
    description: 'Smooth translucent washes that layer softly',
    category: 'classic',
  },
  {
    id: 'watercolor',
    label: 'Wet Watercolor',
    shortLabel: 'Water',
    defaultSize: 44,
    defaultOpacity: 0.48,
    minSize: 12,
    maxSize: 150,
    supportsColor: true,
    description: 'Damp feathered wash with subtle pooling edges',
    category: 'classic',
  },
  {
    id: 'airbrush',
    label: 'Soft Airbrush',
    shortLabel: 'Mist',
    defaultSize: 56,
    defaultOpacity: 0.45,
    minSize: 14,
    maxSize: 160,
    supportsColor: true,
    description: 'Feathered radial mist for soft gradients',
    category: 'classic',
  },
  {
    id: 'crayon',
    label: 'Wax Crayon',
    shortLabel: 'Crayon',
    defaultSize: 26,
    defaultOpacity: 0.9,
    minSize: 6,
    maxSize: 96,
    supportsColor: true,
    description: 'Textured paper tooth reacting to pressure',
    category: 'classic',
  },
  {
    id: 'glitter',
    label: 'Glitter Sparkle',
    shortLabel: 'Glitter',
    defaultSize: 34,
    defaultOpacity: 0.95,
    minSize: 10,
    maxSize: 120,
    supportsColor: true,
    description: 'Shimmering metallic dots with star highlights',
    category: 'fx',
  },
  {
    id: 'metallic',
    label: 'Metallic Foil',
    shortLabel: 'Foil',
    defaultSize: 26,
    defaultOpacity: 1,
    minSize: 6,
    maxSize: 110,
    supportsColor: false,
    description: 'Directional specular shimmer gradient',
    category: 'fx',
  },
  {
    id: 'rainbow',
    label: 'Rainbow Ombre',
    shortLabel: 'Ombre',
    defaultSize: 24,
    defaultOpacity: 0.95,
    minSize: 6,
    maxSize: 110,
    supportsColor: false,
    description: 'Cycles smoothly across vibrant color ramps',
    category: 'fx',
  },
  {
    id: 'gradient',
    label: 'Fade Fill',
    shortLabel: 'Fill',
    defaultSize: 32,
    defaultOpacity: 1,
    minSize: 8,
    maxSize: 100,
    supportsColor: true,
    description: 'Drag from A to B for a smooth linear fill',
    category: 'utility',
  },
  {
    id: 'smudge',
    label: 'Blend & Mixer',
    shortLabel: 'Blend',
    defaultSize: 38,
    defaultOpacity: 0.68,
    minSize: 10,
    maxSize: 120,
    supportsColor: false,
    description: 'Mixes and smears pigments on the active layer',
    category: 'utility',
  },
  {
    id: 'eraser',
    label: 'Soft Eraser',
    shortLabel: 'Eraser',
    defaultSize: 28,
    defaultOpacity: 1,
    minSize: 6,
    maxSize: 140,
    supportsColor: false,
    description: 'Clears pigment from the current layer only',
    category: 'utility',
  },
];

export const METALLIC_FINISHES: Record<
  MetallicFinish,
  { label: string; stops: string[]; swatch: string }
> = {
  gold: {
    label: 'Gold',
    stops: ['#7a5318', '#c89b3c', '#fff3b8', '#d4a33b', '#6e4910'],
    swatch: 'linear-gradient(135deg, #8b5e1a 0%, #f5d87e 40%, #fff6c9 52%, #b88424 100%)',
  },
  silver: {
    label: 'Silver',
    stops: ['#525866', '#a4acb8', '#f5f8ff', '#9ea6b4', '#4d5360'],
    swatch: 'linear-gradient(135deg, #5a6170 0%, #d9e0ec 42%, #ffffff 55%, #7e8797 100%)',
  },
  rosegold: {
    label: 'Rose Gold',
    stops: ['#7a4042', '#d49088', '#ffe4dd', '#c97b74', '#6b3638'],
    swatch: 'linear-gradient(135deg, #8e4c4a 0%, #e7afa6 42%, #fff0eb 55%, #b86c66 100%)',
  },
  chrome: {
    label: 'Holo Chrome',
    stops: ['#5b6cff', '#5ef2e6', '#ffffff', '#ff7ee2', '#ffc966'],
    swatch: 'linear-gradient(135deg, #6471ff 0%, #5ef2e6 32%, #ffffff 50%, #ff7ee2 72%, #ffd27a 100%)',
  },
};

export const RAINBOW_THEMES: Record<
  RainbowTheme,
  { label: string; stops: string[]; swatch: string }
> = {
  prism: {
    label: 'Prism',
    stops: ['#ff3b6b', '#ff8e3c', '#ffd447', '#35d6a4', '#39a7ff', '#9d5cff'],
    swatch: 'linear-gradient(90deg, #ff3b6b, #ff8e3c, #ffd447, #35d6a4, #39a7ff, #9d5cff)',
  },
  sunset: {
    label: 'Sunset',
    stops: ['#5e2a84', '#c9407f', '#ff6d59', '#ffad54', '#ffe184'],
    swatch: 'linear-gradient(90deg, #5e2a84, #c9407f, #ff6d59, #ffad54, #ffe184)',
  },
  aurora: {
    label: 'Aurora',
    stops: ['#0d3b66', '#168aad', '#34d1bf', '#90f1a6', '#a89cff'],
    swatch: 'linear-gradient(90deg, #0d3b66, #168aad, #34d1bf, #90f1a6, #a89cff)',
  },
  berry: {
    label: 'Berry',
    stops: ['#4a154b', '#a4245d', '#e85d88', '#f9a8d4', '#8e7dff'],
    swatch: 'linear-gradient(90deg, #4a154b, #a4245d, #e85d88, #f9a8d4, #8e7dff)',
  },
};

export const CURATED_PALETTES: ColorPalette[] = [
  {
    id: 'pastel-ghibli',
    name: 'Pastel Ghibli',
    description: 'Sunlit meadow greens, cottage cream, and sky wash',
    colors: [
      '#5b8c5a',
      '#9bc184',
      '#dbe7b6',
      '#7cb4d8',
      '#b8dce8',
      '#f2d388',
      '#e99b7d',
      '#d96c6c',
      '#9e7bb5',
      '#4f4339',
    ],
  },
  {
    id: 'cozy-cafe',
    name: 'Cozy Café',
    description: 'Espresso crema, toasted oat, sage mug, and warm cedar',
    colors: [
      '#4a2e20',
      '#7c4f35',
      '#b5835a',
      '#d9b592',
      '#f0dfc8',
      '#6d8272',
      '#a8b6a2',
      '#c96f4d',
      '#e0aa6d',
      '#2f2520',
    ],
  },
  {
    id: 'golden-hour',
    name: 'Golden Hour',
    description: 'Apricot horizon, burnished brass, and dusk plum',
    colors: [
      '#fff1c1',
      '#ffd166',
      '#f8964f',
      '#e66a45',
      '#c9485b',
      '#8d3b66',
      '#4d3258',
      '#2d233a',
      '#f2c6b4',
      '#6c8c9c',
    ],
  },
  {
    id: 'nordic-calm',
    name: 'Nordic Calm',
    description: 'Fjord slate, birch linen, soft lichen, and muted clay',
    colors: [
      '#e9e6e0',
      '#cfcbc2',
      '#9aa7ab',
      '#5c737d',
      '#2f424a',
      '#b38e7d',
      '#d4b6a1',
      '#8c9e8d',
      '#566b58',
      '#24282b',
    ],
  },
  {
    id: 'cyberpunk-neon',
    name: 'Cyberpunk Neon',
    description: 'Electric magenta, laser cyan, acid lime, and ink violet',
    colors: [
      '#ff1f8f',
      '#ff5e3a',
      '#ffe600',
      '#39ff8f',
      '#00e5ff',
      '#4d61ff',
      '#b026ff',
      '#f8f5ff',
      '#232142',
      '#0e101f',
    ],
  },
  {
    id: 'vintage-film',
    name: 'Vintage Film',
    description: 'Faded Kodachrome teal, ochre, rust, and sepia ink',
    colors: [
      '#264653',
      '#2a9d8f',
      '#7cb4a8',
      '#e9c46a',
      '#f4a261',
      '#e76f51',
      '#b34d3e',
      '#efe2cb',
      '#8f7e6c',
      '#332b26',
    ],
  },
  {
    id: 'botanical-garden',
    name: 'Botanical Garden',
    description: 'Conservatory moss, terracotta pots, and petal rose',
    colors: [
      '#1e4d3b',
      '#356e52',
      '#67996f',
      '#a7c49a',
      '#d6e2c2',
      '#b85d4c',
      '#e39c88',
      '#e5b84b',
      '#7f9eb2',
      '#403830',
    ],
  },
  {
    id: 'oceanic',
    name: 'Oceanic',
    description: 'Deep pelagic indigo, kelp teal, and seafoam shell',
    colors: [
      '#0f2e47',
      '#164d73',
      '#1c758c',
      '#2fa1a6',
      '#7fd1c9',
      '#cfeae6',
      '#e9dcc4',
      '#eb8a73',
      '#46637a',
      '#1f2833',
    ],
  },
];

export interface HSV {
  h: number; // 0-360
  s: number; // 0-1
  v: number; // 0-1
}

export interface RGB {
  r: number; // 0-255
  g: number; // 0-255
  b: number; // 0-255
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 14, g: 124, b: 107 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function hsvToRgb(h: number, s: number, v: number): RGB {
  const hh = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = v - c;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hh < 60) {
    r1 = c;
    g1 = x;
  } else if (hh < 120) {
    r1 = x;
    g1 = c;
  } else if (hh < 180) {
    g1 = c;
    b1 = x;
  } else if (hh < 240) {
    g1 = x;
    b1 = c;
  } else if (hh < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

export function rgbToHsv(r: number, g: number, b: number): HSV {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

export function hexToHsv(hex: string): HSV {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsv(r, g, b);
}

export function hsvToHex(h: number, s: number, v: number): string {
  const { r, g, b } = hsvToRgb(h, s, v);
  return rgbToHex(r, g, b);
}

export function isLightColor(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  return r * 0.299 + g * 0.587 + b * 0.114 > 175;
}

export function computeHarmonyColors(hex: string, mode: HarmonyMode): string[] {
  const { h, s, v } = hexToHsv(hex);
  const safeS = Math.max(0.22, s);
  const safeV = Math.max(0.28, v);
  const wrap = (deg: number) => ((deg % 360) + 360) % 360;

  switch (mode) {
    case 'complementary':
      return [
        hex,
        hsvToHex(h, Math.max(0.15, safeS * 0.65), Math.min(1, safeV * 1.15)),
        hsvToHex(wrap(h + 180), safeS, safeV),
        hsvToHex(wrap(h + 180), Math.max(0.18, safeS * 0.6), Math.min(1, safeV * 1.12)),
        hsvToHex(wrap(h + 180), Math.min(1, safeS * 1.05), Math.max(0.22, safeV * 0.72)),
      ];
    case 'analogous':
      return [
        hsvToHex(wrap(h - 40), safeS, safeV),
        hsvToHex(wrap(h - 20), safeS, safeV),
        hex,
        hsvToHex(wrap(h + 20), safeS, safeV),
        hsvToHex(wrap(h + 40), safeS, safeV),
      ];
    case 'triadic':
      return [
        hex,
        hsvToHex(wrap(h + 120), safeS, safeV),
        hsvToHex(wrap(h + 240), safeS, safeV),
        hsvToHex(wrap(h + 120), Math.max(0.2, safeS * 0.55), Math.min(1, safeV * 1.15)),
        hsvToHex(wrap(h + 240), Math.max(0.2, safeS * 0.55), Math.min(1, safeV * 1.15)),
      ];
    case 'split':
      return [
        hex,
        hsvToHex(wrap(h + 150), safeS, safeV),
        hsvToHex(wrap(h + 210), safeS, safeV),
        hsvToHex(wrap(h + 150), Math.max(0.18, safeS * 0.58), Math.min(1, safeV * 1.15)),
        hsvToHex(wrap(h + 210), Math.max(0.18, safeS * 0.58), Math.min(1, safeV * 1.15)),
      ];
    default:
      return [hex];
  }
}

export function sampleGradientRamp(stops: string[], t: number): RGB {
  const clamped = ((t % 1) + 1) % 1;
  const scaled = clamped * (stops.length - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  const a = hexToRgb(stops[idx]);
  const b = hexToRgb(stops[Math.min(stops.length - 1, idx + 1)]);
  return {
    r: Math.round(a.r + (b.r - a.r) * frac),
    g: Math.round(a.g + (b.g - a.g) * frac),
    b: Math.round(a.b + (b.b - a.b) * frac),
  };
}
