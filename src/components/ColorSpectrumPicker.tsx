import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { hexToHsv, hsvToHex, hsvToRgb, rgbToHex } from '../data/palettes';

interface ColorSpectrumPickerProps {
  color: string;
  onChange: (hex: string) => void;
  onSaveSwatch: (hex: string) => void;
}

export const ColorSpectrumPicker: React.FC<ColorSpectrumPickerProps> = ({
  color,
  onChange,
  onSaveSwatch,
}) => {
  const svCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hueCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingSvRef = useRef(false);
  const draggingHueRef = useRef(false);

  const [hsv, setHsv] = useState(() => hexToHsv(color));
  const [hexInput, setHexInput] = useState(color.toUpperCase());

  // Sync external color updates (e.g. from eyedropper or swatch tap)
  useEffect(() => {
    const incoming = color.toLowerCase();
    const current = hsvToHex(hsv.h, hsv.s, hsv.v).toLowerCase();
    if (incoming !== current) {
      setHsv(hexToHsv(color));
    }
    setHexInput(color.toUpperCase());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color]);

  // Paint 2D saturation/brightness square
  useEffect(() => {
    const canvas = svCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const { r, g, b } = hsvToRgb(hsv.h, 1, 1);

    ctx.fillStyle = rgbToHex(r, g, b);
    ctx.fillRect(0, 0, w, h);

    const whiteGrad = ctx.createLinearGradient(0, 0, w, 0);
    whiteGrad.addColorStop(0, 'rgba(255,255,255,1)');
    whiteGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = whiteGrad;
    ctx.fillRect(0, 0, w, h);

    const blackGrad = ctx.createLinearGradient(0, 0, 0, h);
    blackGrad.addColorStop(0, 'rgba(0,0,0,0)');
    blackGrad.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = blackGrad;
    ctx.fillRect(0, 0, w, h);
  }, [hsv.h]);

  // Paint horizontal hue bar once
  useEffect(() => {
    const canvas = hueCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#ff0000');
    grad.addColorStop(1 / 6, '#ffff00');
    grad.addColorStop(2 / 6, '#00ff00');
    grad.addColorStop(3 / 6, '#00ffff');
    grad.addColorStop(4 / 6, '#0000ff');
    grad.addColorStop(5 / 6, '#ff00ff');
    grad.addColorStop(1, '#ff0000');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }, []);

  const pickSv = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = svCanvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const s = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const v = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
      const next = { h: hsv.h, s, v };
      setHsv(next);
      const hex = hsvToHex(next.h, next.s, next.v);
      setHexInput(hex.toUpperCase());
      onChange(hex);
    },
    [hsv.h, onChange]
  );

  const pickHue = useCallback(
    (clientX: number) => {
      const canvas = hueCanvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const h = Math.max(0, Math.min(359.9, ((clientX - rect.left) / rect.width) * 360));
      const next = { h, s: hsv.s, v: hsv.v };
      setHsv(next);
      const hex = hsvToHex(next.h, next.s, next.v);
      setHexInput(hex.toUpperCase());
      onChange(hex);
    },
    [hsv.s, hsv.v, onChange]
  );

  const handleHexChange = (val: string) => {
    setHexInput(val);
    const cleaned = val.trim();
    if (/^#?[0-9a-fA-F]{6}$/.test(cleaned)) {
      const normalized = cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
      setHsv(hexToHsv(normalized));
      onChange(normalized.toLowerCase());
    }
  };

  return (
    <div className="space-y-3">
      {/* Saturation / Value Square */}
      <div
        className="relative h-40 w-full cursor-crosshair overflow-hidden rounded-2xl ring-1 ring-black/10"
        style={{ touchAction: 'none' }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          draggingSvRef.current = true;
          pickSv(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (draggingSvRef.current) pickSv(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          draggingSvRef.current = false;
        }}
      >
        <canvas ref={svCanvasRef} width={260} height={160} className="h-full w-full" />
        <div
          className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_1px_4px_rgba(0,0,0,0.45),0_0_0_1px_rgba(0,0,0,0.3)]"
          style={{
            left: `${hsv.s * 100}%`,
            top: `${(1 - hsv.v) * 100}%`,
            backgroundColor: color,
          }}
        />
      </div>

      {/* Hue Bar */}
      <div
        className="relative h-6 w-full cursor-pointer overflow-hidden rounded-full ring-1 ring-black/10"
        style={{ touchAction: 'none' }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          draggingHueRef.current = true;
          pickHue(e.clientX);
        }}
        onPointerMove={(e) => {
          if (draggingHueRef.current) pickHue(e.clientX);
        }}
        onPointerUp={() => {
          draggingHueRef.current = false;
        }}
      >
        <canvas ref={hueCanvasRef} width={260} height={24} className="h-full w-full" />
        <div
          className="pointer-events-none absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
          style={{
            left: `${(hsv.h / 360) * 100}%`,
            backgroundColor: hsvToHex(hsv.h, 1, 1),
          }}
        />
      </div>

      {/* Hex readout + Save Swatch */}
      <div className="flex items-center gap-2">
        <div
          className="h-10 w-10 shrink-0 rounded-xl ring-1 ring-black/12"
          style={{ backgroundColor: color }}
        />
        <input
          type="text"
          value={hexInput}
          onChange={(e) => handleHexChange(e.target.value)}
          aria-label="Hex color code"
          className="h-10 min-w-0 flex-1 rounded-xl border border-black/10 bg-white px-3 text-sm font-semibold tabular-nums text-[#1c1a17] outline-none focus:border-[#0e7c6b]"
        />
        <button
          type="button"
          onClick={() => onSaveSwatch(color)}
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#1c1a17] px-3 text-xs font-semibold text-white transition active:scale-95 hover:bg-[#322f2a] whitespace-nowrap"
        >
          <Plus className="h-3.5 w-3.5" />
          Save
        </button>
      </div>
    </div>
  );
};
