import { GeneratorCategory } from '../types';

export interface GeneratorCategoryMeta {
  id: GeneratorCategory;
  name: string;
  tagline: string;
  width: number;
  height: number;
}

export const GENERATOR_CATEGORIES: GeneratorCategoryMeta[] = [
  { id: 'mandalas', name: 'Mandalas', tagline: 'Radial petals & sacred symmetry', width: 1200, height: 1200 },
  { id: 'stained-glass', name: 'Stained Glass', tagline: 'Arched cathedral mosaics & facets', width: 1200, height: 1400 },
  { id: 'botanical', name: 'Botanical', tagline: 'Layered leaves, fronds & blossoms', width: 1200, height: 1400 },
  { id: 'geometric-tiles', name: 'Retro Tiles', tagline: 'Mid-century Bauhaus arches & grids', width: 1200, height: 1200 },
  { id: 'pop-art', name: 'Pop-Art', tagline: 'Bold waves, orbs & graphic bursts', width: 1200, height: 1200 },
  { id: 'isometric-city', name: 'Isometric City', tagline: 'Stacked cubes, towers & rooftops', width: 1320, height: 1120 },
  { id: 'cosmic', name: 'Cosmic', tagline: 'Planets, rings, moons & constellations', width: 1200, height: 1400 },
];

/** Deterministic seeded PRNG (mulberry32) */
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(arr: T[], rand: () => number): T => arr[Math.floor(rand() * arr.length)];

function wrapSvg(width: number, height: number, body: string, strokeW: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
    <rect width="${width}" height="${height}" fill="#ffffff"/>
    <g stroke="#1c1a17" stroke-width="${strokeW.toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" fill="#ffffff">
      ${body}
    </g>
  </svg>`;
}

function generateMandala(seed: number, complexity: number, strokeW: number): string {
  const rand = createRng(seed);
  const cx = 600;
  const cy = 600;
  const rings = complexity === 1 ? 3 : complexity === 2 ? 4 : 6;
  const baseSym = pick(complexity === 1 ? [6, 8] : complexity === 2 ? [8, 10, 12] : [12, 16, 18], rand);
  let body = `<rect x="44" y="44" width="1112" height="1112" rx="34"/>`;

  // Corner arches
  body += `<path d="M 44 210 Q 175 190 210 44 L 44 44 Z"/>`;
  body += `<path d="M 1156 210 Q 1025 190 990 44 L 1156 44 Z"/>`;
  body += `<path d="M 44 990 Q 175 1010 210 1156 L 44 1156 Z"/>`;
  body += `<path d="M 1156 990 Q 1025 1010 990 1156 L 1156 1156 Z"/>`;

  const maxR = 486;
  const minR = 62;
  const stepR = (maxR - minR) / rings;

  for (let rIdx = rings - 1; rIdx >= 0; rIdx--) {
    const innerR = minR + rIdx * stepR;
    const outerR = innerR + stepR * (0.94 + rand() * 0.14);
    const count = rIdx % 2 === 0 ? baseSym : baseSym * (rand() > 0.5 && complexity >= 2 ? 2 : 1);
    const style = pick(['petal', 'diamond', 'scallop', 'lotus'], rand);
    const rotOffset = rand() * (Math.PI / count);

    if (style === 'petal' || style === 'lotus') {
      const spread = (Math.PI / count) * (style === 'lotus' ? 1.15 : 0.72);
      for (let i = 0; i < count; i++) {
        const a = (i * 2 * Math.PI) / count + rotOffset;
        const x0 = cx + Math.cos(a) * innerR;
        const y0 = cy + Math.sin(a) * innerR;
        const tx = cx + Math.cos(a) * outerR;
        const ty = cy + Math.sin(a) * outerR;
        const mr = innerR + (outerR - innerR) * (style === 'lotus' ? 0.62 : 0.5);
        const c1x = cx + Math.cos(a - spread) * mr;
        const c1y = cy + Math.sin(a - spread) * mr;
        const c2x = cx + Math.cos(a + spread) * mr;
        const c2y = cy + Math.sin(a + spread) * mr;
        body += `<path d="M ${x0.toFixed(1)} ${y0.toFixed(1)} Q ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)} Q ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${x0.toFixed(1)} ${y0.toFixed(1)} Z"/>`;
      }
    } else if (style === 'diamond') {
      const half = (Math.PI / count) * 0.8;
      for (let i = 0; i < count; i++) {
        const a = (i * 2 * Math.PI) / count + rotOffset;
        const mr = (innerR + outerR) / 2;
        const p0x = cx + Math.cos(a) * innerR;
        const p0y = cy + Math.sin(a) * innerR;
        const p1x = cx + Math.cos(a - half) * mr;
        const p1y = cy + Math.sin(a - half) * mr;
        const p2x = cx + Math.cos(a) * outerR;
        const p2y = cy + Math.sin(a) * outerR;
        const p3x = cx + Math.cos(a + half) * mr;
        const p3y = cy + Math.sin(a + half) * mr;
        body += `<polygon points="${p0x.toFixed(1)},${p0y.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)} ${p3x.toFixed(1)},${p3y.toFixed(1)}"/>`;
      }
    } else {
      body += `<circle cx="${cx}" cy="${cy}" r="${outerR.toFixed(1)}"/>`;
      const dotR = Math.max(8, stepR * 0.16);
      for (let i = 0; i < count; i++) {
        const a = (i * 2 * Math.PI) / count + rotOffset;
        const dx = cx + Math.cos(a) * ((innerR + outerR) / 2);
        const dy = cy + Math.sin(a) * ((innerR + outerR) / 2);
        body += `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="${dotR.toFixed(1)}"/>`;
      }
    }

    body += `<circle cx="${cx}" cy="${cy}" r="${(innerR + 6).toFixed(1)}"/>`;
  }

  // Center jewel
  body += `<circle cx="${cx}" cy="${cy}" r="${minR.toFixed(1)}"/>`;
  body += `<circle cx="${cx}" cy="${cy}" r="${(minR * 0.48).toFixed(1)}"/>`;
  return wrapSvg(1200, 1200, body, strokeW);
}

function generateStainedGlass(seed: number, complexity: number, strokeW: number): string {
  const rand = createRng(seed);
  const w = 1200;
  const h = 1400;
  let body = `<rect x="44" y="44" width="${w - 88}" height="${h - 88}" rx="32"/>`;

  // Outer arch window contour
  const archPath = `M 140 1280 L 140 540 A 460 440 0 0 1 1060 540 L 1060 1280 Z`;
  const innerClipId = `arch-clip-${seed}`;
  const cols = complexity === 1 ? 4 : complexity === 2 ? 6 : 8;
  const rows = complexity === 1 ? 5 : complexity === 2 ? 7 : 10;

  // Jittered grid vertices for organic leaded stained glass panes
  const padX = 120;
  const padY = 90;
  const cellW = (w - padX * 2) / cols;
  const cellH = (h - padY * 2) / rows;
  const jitter = 0.28;

  const pts: { x: number; y: number }[][] = [];
  for (let r = 0; r <= rows; r++) {
    const rowPts: { x: number; y: number }[] = [];
    for (let c = 0; c <= cols; c++) {
      const edgeX = c === 0 || c === cols;
      const edgeY = r === 0 || r === rows;
      const jx = edgeX ? 0 : (rand() - 0.5) * cellW * jitter * 2;
      const jy = edgeY ? 0 : (rand() - 0.5) * cellH * jitter * 2;
      rowPts.push({ x: padX + c * cellW + jx, y: padY + r * cellH + jy });
    }
    pts.push(rowPts);
  }

  let panes = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = pts[r][c];
      const b = pts[r][c + 1];
      const d = pts[r + 1][c];
      const e = pts[r + 1][c + 1];
      if (rand() > 0.42) {
        panes += `<polygon points="${a.x.toFixed(1)},${a.y.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)} ${e.x.toFixed(1)},${e.y.toFixed(1)} ${d.x.toFixed(1)},${d.y.toFixed(1)}"/>`;
      } else {
        // Split diagonally into two crisp glass triangles
        panes += `<polygon points="${a.x.toFixed(1)},${a.y.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)} ${e.x.toFixed(1)},${e.y.toFixed(1)}"/>`;
        panes += `<polygon points="${a.x.toFixed(1)},${a.y.toFixed(1)} ${e.x.toFixed(1)},${e.y.toFixed(1)} ${d.x.toFixed(1)},${d.y.toFixed(1)}"/>`;
      }
    }
  }

  // Rose window medallion floating in the upper arch
  const rx = 600;
  const ry = 460;
  const roseR = complexity === 1 ? 150 : 185;
  let rose = `<circle cx="${rx}" cy="${ry}" r="${roseR}"/>`;
  const petals = complexity === 1 ? 8 : complexity === 2 ? 12 : 16;
  for (let i = 0; i < petals; i++) {
    const a = (i * 2 * Math.PI) / petals;
    const x2 = rx + Math.cos(a) * roseR;
    const y2 = ry + Math.sin(a) * roseR;
    rose += `<line x1="${rx}" y1="${ry}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  }
  rose += `<circle cx="${rx}" cy="${ry}" r="${(roseR * 0.56).toFixed(1)}"/>`;
  rose += `<circle cx="${rx}" cy="${ry}" r="${(roseR * 0.24).toFixed(1)}"/>`;

  body += `<defs><clipPath id="${innerClipId}"><path d="${archPath}"/></clipPath></defs>`;
  body += `<path d="${archPath}"/>`;
  body += `<g clip-path="url(#${innerClipId})">${panes}${rose}</g>`;
  body += `<path d="${archPath}" fill="none" stroke-width="${(strokeW * 1.45).toFixed(1)}"/>`;

  return wrapSvg(w, h, body, strokeW);
}

function generateBotanical(seed: number, complexity: number, strokeW: number): string {
  const rand = createRng(seed);
  const w = 1200;
  const h = 1400;
  let body = `<rect x="44" y="44" width="${w - 88}" height="${h - 88}" rx="34"/>`;

  const stems = complexity === 1 ? 3 : complexity === 2 ? 5 : 7;
  // Soft vase or arch backdrop
  body += `<path d="M 150 1300 L 150 420 A 450 320 0 0 1 1050 420 L 1050 1300 Z"/>`;

  for (let s = 0; s < stems; s++) {
    const baseX = 280 + (s / Math.max(1, stems - 1)) * 640 + (rand() - 0.5) * 40;
    const baseY = 1290;
    const topX = 240 + rand() * 720;
    const topY = 230 + rand() * 240;
    const ctrlX = (baseX + topX) / 2 + (rand() - 0.5) * 210;
    const ctrlY = (baseY + topY) / 2;

    body += `<path d="M ${baseX.toFixed(1)} ${baseY} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${topX.toFixed(1)} ${topY.toFixed(1)}" fill="none" stroke-width="${(strokeW * 1.15).toFixed(1)}"/>`;

    const leafCount = complexity === 1 ? 4 : complexity === 2 ? 6 : 8;
    for (let i = 1; i <= leafCount; i++) {
      const t = i / (leafCount + 1);
      const px = (1 - t) * (1 - t) * baseX + 2 * (1 - t) * t * ctrlX + t * t * topX;
      const py = (1 - t) * (1 - t) * baseY + 2 * (1 - t) * t * ctrlY + t * t * topY;
      const side = i % 2 === 0 ? 1 : -1;
      const angle = side * (35 + rand() * 28) + (rand() - 0.5) * 14;
      const rx = (52 + rand() * 34) * (1 - t * 0.25);
      const ry = (24 + rand() * 14) * (1 - t * 0.2);

      const lx = px + side * (rx * 0.72);
      const ly = py - 8;
      body += `<g transform="translate(${lx.toFixed(1)} ${ly.toFixed(1)}) rotate(${angle.toFixed(1)})">`;
      body += `<ellipse cx="0" cy="0" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}"/>`;
      body += `<line x1="${(-rx * 0.85).toFixed(1)}" y1="0" x2="${(rx * 0.85).toFixed(1)}" y2="0" fill="none" stroke-width="${Math.max(2, strokeW * 0.65).toFixed(1)}"/>`;
      body += `</g>`;
    }

    // Top blossom
    const petalCount = pick([5, 6, 8], rand);
    const bloomR = 38 + rand() * 22;
    for (let p = 0; p < petalCount; p++) {
      const a = (p * 360) / petalCount;
      body += `<g transform="translate(${topX.toFixed(1)} ${topY.toFixed(1)}) rotate(${a.toFixed(1)})">`;
      body += `<ellipse cx="${(bloomR * 0.72).toFixed(1)}" cy="0" rx="${(bloomR * 0.58).toFixed(1)}" ry="${(bloomR * 0.34).toFixed(1)}"/>`;
      body += `</g>`;
    }
    body += `<circle cx="${topX.toFixed(1)}" cy="${topY.toFixed(1)}" r="${(bloomR * 0.34).toFixed(1)}"/>`;
  }

  return wrapSvg(w, h, body, strokeW);
}

function generateGeometricTiles(seed: number, complexity: number, strokeW: number): string {
  const rand = createRng(seed);
  const size = 1200;
  const grid = complexity === 1 ? 4 : complexity === 2 ? 6 : 8;
  const pad = 60;
  const cell = (size - pad * 2) / grid;
  let body = `<rect x="${pad}" y="${pad}" width="${size - pad * 2}" height="${size - pad * 2}"/>`;

  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const x = pad + c * cell;
      const y = pad + r * cell;
      const tileType = Math.floor(rand() * 5);
      const rot = Math.floor(rand() * 4) * 90;
      const cx = x + cell / 2;
      const cy = y + cell / 2;

      body += `<g transform="rotate(${rot} ${cx.toFixed(1)} ${cy.toFixed(1)})">`;
      body += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell.toFixed(1)}" height="${cell.toFixed(1)}"/>`;

      if (tileType === 0) {
        // Quarter-circle rainbow arcs
        body += `<path d="M ${x} ${y + cell} L ${x} ${y} L ${x + cell} ${y} A ${cell} ${cell} 0 0 1 ${x} ${y + cell} Z"/>`;
        body += `<path d="M ${x} ${y + cell * 0.65} A ${cell * 0.65} ${cell * 0.65} 0 0 0 ${x + cell * 0.65} ${y} L ${x} ${y} Z"/>`;
      } else if (tileType === 1) {
        // Concentric Bauhaus arch
        body += `<path d="M ${x} ${y + cell} L ${x} ${y + cell * 0.5} A ${cell * 0.5} ${cell * 0.5} 0 0 1 ${x + cell} ${y + cell * 0.5} L ${x + cell} ${y + cell} Z"/>`;
        body += `<circle cx="${cx}" cy="${cy}" r="${(cell * 0.22).toFixed(1)}"/>`;
      } else if (tileType === 2) {
        // Diagonal split + inner circle
        body += `<polygon points="${x},${y} ${x + cell},${y} ${x},${y + cell}"/>`;
        body += `<circle cx="${(x + cell * 0.72).toFixed(1)}" cy="${(y + cell * 0.72).toFixed(1)}" r="${(cell * 0.16).toFixed(1)}"/>`;
      } else if (tileType === 3) {
        // Centered diamond
        body += `<polygon points="${cx},${y + cell * 0.1} ${x + cell * 0.9},${cy} ${cx},${y + cell * 0.9} ${x + cell * 0.1},${cy}"/>`;
        body += `<circle cx="${cx}" cy="${cy}" r="${(cell * 0.18).toFixed(1)}"/>`;
      } else {
        // Double opposite quarter circles
        body += `<path d="M ${x} ${y} L ${x + cell * 0.52} ${y} A ${cell * 0.52} ${cell * 0.52} 0 0 1 ${x} ${y + cell * 0.52} Z"/>`;
        body += `<path d="M ${x + cell} ${y + cell} L ${x + cell * 0.48} ${y + cell} A ${cell * 0.52} ${cell * 0.52} 0 0 1 ${x + cell} ${y + cell * 0.48} Z"/>`;
      }

      body += `</g>`;
    }
  }

  return wrapSvg(size, size, body, strokeW);
}

function generatePopArt(seed: number, complexity: number, strokeW: number): string {
  const rand = createRng(seed);
  const size = 1200;
  let body = `<rect x="44" y="44" width="${size - 88}" height="${size - 88}" rx="28"/>`;

  // Layered flowing wavy ribbons
  const bands = complexity === 1 ? 4 : complexity === 2 ? 6 : 9;
  for (let i = 0; i < bands; i++) {
    const yBase = 180 + (i / bands) * 860;
    const amp = 45 + rand() * 55;
    const freq = 1 + Math.floor(rand() * 2);
    const phase = rand() * Math.PI * 2;
    let d = `M 44 ${yBase.toFixed(1)}`;
    const segs = 12;
    for (let s = 1; s <= segs; s++) {
      const px = 44 + (s / segs) * 1112;
      const py = yBase + Math.sin((s / segs) * Math.PI * 2 * freq + phase) * amp;
      d += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
    }
    d += ` L 1156 1156 L 44 1156 Z`;
    body += `<path d="${d}"/>`;
  }

  // Bold floating Pop-Art orbs & sunburst target rings
  const orbs = complexity === 1 ? 3 : complexity === 2 ? 5 : 7;
  for (let i = 0; i < orbs; i++) {
    const cx = 190 + rand() * 820;
    const cy = 190 + rand() * 820;
    const r = 70 + rand() * 95;
    body += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}"/>`;
    if (rand() > 0.3) {
      body += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r * 0.62).toFixed(1)}"/>`;
    }
    if (rand() > 0.45) {
      body += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r * 0.28).toFixed(1)}"/>`;
    }
  }

  // Re-stroke frame crisp
  body += `<rect x="44" y="44" width="${size - 88}" height="${size - 88}" rx="28" fill="none" stroke-width="${(strokeW * 1.4).toFixed(1)}"/>`;
  return wrapSvg(size, size, body, strokeW);
}

function generateIsometricCity(seed: number, complexity: number, strokeW: number): string {
  const rand = createRng(seed);
  const w = 1320;
  const h = 1120;
  let body = `<rect x="40" y="40" width="${w - 80}" height="${h - 80}" rx="28"/>`;

  // Helper to draw a crisp closed isometric prism
  const drawIsoBox = (cx: number, by: number, bw: number, bh: number, depth: number) => {
    const topY = by - bh;
    const dx = bw * 0.866;
    const dy = bw * 0.5;
    const dzx = depth * 0.866;
    const dzy = depth * 0.5;

    // Left face
    body += `<polygon points="${cx},${by} ${cx - dx},${by - dy} ${cx - dx},${topY - dy} ${cx},${topY}"/>`;
    // Right face
    body += `<polygon points="${cx},${by} ${cx + dzx},${by - dzy} ${cx + dzx},${topY - dzy} ${cx},${topY}"/>`;
    // Roof face
    body += `<polygon points="${cx},${topY} ${cx - dx},${topY - dy} ${cx - dx + dzx},${topY - dy - dzy} ${cx + dzx},${topY - dzy}"/>`;

    // Windows on tall towers
    if (bh > 110) {
      const wRows = Math.min(5, Math.floor((bh - 36) / 38));
      for (let r = 0; r < wRows; r++) {
        const wy = topY + 26 + r * 36;
        // Left face window
        body += `<polygon points="${(cx - dx * 0.25).toFixed(1)},${(wy - dy * 0.25).toFixed(1)} ${(cx - dx * 0.72).toFixed(1)},${(wy - dy * 0.72).toFixed(1)} ${(cx - dx * 0.72).toFixed(1)},${(wy + 18 - dy * 0.72).toFixed(1)} ${(cx - dx * 0.25).toFixed(1)},${(wy + 18 - dy * 0.25).toFixed(1)}"/>`;
        // Right face window
        body += `<polygon points="${(cx + dzx * 0.25).toFixed(1)},${(wy - dzy * 0.25).toFixed(1)} ${(cx + dzx * 0.72).toFixed(1)},${(wy - dzy * 0.72).toFixed(1)} ${(cx + dzx * 0.72).toFixed(1)},${(wy + 18 - dzy * 0.72).toFixed(1)} ${(cx + dzx * 0.25).toFixed(1)},${(wy + 18 - dzy * 0.25).toFixed(1)}"/>`;
      }
    }
  };

  // Isometric skyline back-to-front grid
  const cols = complexity === 1 ? 4 : complexity === 2 ? 5 : 6;
  const rows = complexity === 1 ? 3 : complexity === 2 ? 4 : 5;
  const unit = complexity === 1 ? 105 : complexity === 2 ? 84 : 70;
  const originX = w / 2;
  const originY = 390;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const gx = originX + (c - r) * unit * 0.92;
      const gy = originY + (c + r) * unit * 0.56 + 150;
      const towerH = 60 + rand() * (complexity === 1 ? 170 : 250);
      drawIsoBox(gx, gy, unit * 0.88, towerH, unit * 0.88);
    }
  }

  // Stylized floating sun & clouds
  body += `<circle cx="190" cy="190" r="64"/>`;
  return wrapSvg(w, h, body, strokeW);
}

function generateCosmic(seed: number, complexity: number, strokeW: number): string {
  const rand = createRng(seed);
  const w = 1200;
  const h = 1400;
  let body = `<rect x="44" y="44" width="${w - 88}" height="${h - 88}" rx="34"/>`;

  // Orbital rings
  const orbits = complexity === 1 ? 2 : complexity === 2 ? 4 : 5;
  for (let i = 0; i < orbits; i++) {
    const rx = 240 + i * 115;
    const ry = 180 + i * 135;
    body += `<ellipse cx="600" cy="700" rx="${rx}" ry="${ry}" fill="none" transform="rotate(${(rand() * 30 - 15).toFixed(1)} 600 700)"/>`;
  }

  // Crescent Moon
  body += `<path d="M 320 260 A 110 110 0 1 0 385 450 A 84 84 0 1 1 320 260 Z"/>`;

  // Hero Ringed Planet
  const px = 620;
  const py = 690;
  const pr = 148;
  body += `<ellipse cx="${px}" cy="${py}" rx="${pr * 1.95}" ry="${pr * 0.52}" transform="rotate(-18 ${px} ${py})"/>`;
  body += `<circle cx="${px}" cy="${py}" r="${pr}"/>`;
  // Planet decorative bands
  body += `<path d="M ${px - pr + 10} ${py - 40} Q ${px} ${py - 10} ${px + pr - 10} ${py - 40}" fill="none"/>`;
  body += `<path d="M ${px - pr + 4} ${py + 12} Q ${px} ${py + 42} ${px + pr - 4} ${py + 12}" fill="none"/>`;
  body += `<path d="M ${px - pr + 26} ${py + 72} Q ${px} ${py + 96} ${px + pr - 26} ${py + 72}" fill="none"/>`;

  // Secondary planets
  const planetCount = complexity === 1 ? 2 : complexity === 2 ? 4 : 6;
  for (let i = 0; i < planetCount; i++) {
    const cx = 170 + rand() * 860;
    const cy = 180 + rand() * 1020;
    if (Math.hypot(cx - px, cy - py) < 250) continue;
    const r = 34 + rand() * 48;
    body += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}"/>`;
    if (rand() > 0.5) {
      body += `<circle cx="${(cx - r * 0.28).toFixed(1)}" cy="${(cy - r * 0.22).toFixed(1)}" r="${(r * 0.2).toFixed(1)}"/>`;
    }
  }

  // Faceted 4-point and 5-point stars
  const starCount = complexity === 1 ? 8 : complexity === 2 ? 14 : 22;
  for (let i = 0; i < starCount; i++) {
    const sx = 100 + rand() * 1000;
    const sy = 100 + rand() * 1200;
    const sr = 16 + rand() * 26;
    const ir = sr * 0.36;
    const d = `M ${sx} ${sy - sr} Q ${sx + ir * 0.3} ${sy - ir * 0.3} ${sx + sr} ${sy} Q ${sx + ir * 0.3} ${sy + ir * 0.3} ${sx} ${sy + sr} Q ${sx - ir * 0.3} ${sy + ir * 0.3} ${sx - sr} ${sy} Q ${sx - ir * 0.3} ${sy - ir * 0.3} ${sx} ${sy - sr} Z`;
    body += `<path d="${d}"/>`;
  }

  return wrapSvg(w, h, body, strokeW);
}

export function generateColoringPageSvg(
  category: GeneratorCategory,
  seed: number,
  complexity: number,
  lineThickness: number
): { svg: string; width: number; height: number; name: string } {
  const meta =
    GENERATOR_CATEGORIES.find((c) => c.id === category) ?? GENERATOR_CATEGORIES[0];
  let svg = '';
  switch (category) {
    case 'mandalas':
      svg = generateMandala(seed, complexity, lineThickness);
      break;
    case 'stained-glass':
      svg = generateStainedGlass(seed, complexity, lineThickness);
      break;
    case 'botanical':
      svg = generateBotanical(seed, complexity, lineThickness);
      break;
    case 'geometric-tiles':
      svg = generateGeometricTiles(seed, complexity, lineThickness);
      break;
    case 'pop-art':
      svg = generatePopArt(seed, complexity, lineThickness);
      break;
    case 'isometric-city':
      svg = generateIsometricCity(seed, complexity, lineThickness);
      break;
    case 'cosmic':
      svg = generateCosmic(seed, complexity, lineThickness);
      break;
  }
  return {
    svg,
    width: meta.width,
    height: meta.height,
    name: `${meta.name} #${String(seed % 1000).padStart(3, '0')}`,
  };
}
