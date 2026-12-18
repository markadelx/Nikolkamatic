import React from 'react';
import { X } from 'lucide-react';
import {
  BrushPreset,
  MetallicFinish,
  RainbowTheme,
  SymmetryMode,
} from '../types';
import { METALLIC_FINISHES, RAINBOW_THEMES } from '../data/palettes';

interface BrushSettingsPopoverProps {
  preset: BrushPreset;
  size: number;
  opacity: number;
  color: string;
  secondaryColor: string;
  blendWetness: number;
  metallicFinish: MetallicFinish;
  rainbowTheme: RainbowTheme;
  symmetry: SymmetryMode;
  lineTolerance: number;
  stayInLines: boolean;
  onSizeChange: (size: number) => void;
  onOpacityChange: (opacity: number) => void;
  onBlendWetnessChange: (wetness: number) => void;
  onMetallicFinishChange: (finish: MetallicFinish) => void;
  onRainbowThemeChange: (theme: RainbowTheme) => void;
  onSymmetryChange: (sym: SymmetryMode) => void;
  onLineToleranceChange: (tol: number) => void;
  onClose: () => void;
}

export const BrushSettingsPopover: React.FC<BrushSettingsPopoverProps> = ({
  preset,
  size,
  opacity,
  color,
  secondaryColor,
  blendWetness,
  metallicFinish,
  rainbowTheme,
  symmetry,
  lineTolerance,
  stayInLines,
  onSizeChange,
  onOpacityChange,
  onBlendWetnessChange,
  onMetallicFinishChange,
  onRainbowThemeChange,
  onSymmetryChange,
  onLineToleranceChange,
  onClose,
}) => {
  const previewDiameter = Math.max(10, Math.min(68, size * 0.65));

  const previewBackground =
    preset.id === 'metallic'
      ? METALLIC_FINISHES[metallicFinish].swatch
      : preset.id === 'rainbow'
      ? RAINBOW_THEMES[rainbowTheme].swatch
      : preset.id === 'gradient'
      ? `linear-gradient(135deg, ${color}, ${secondaryColor})`
      : preset.id === 'eraser'
      ? '#f2efea'
      : preset.id === 'smudge'
      ? '#9ca3af'
      : color;

  return (
    <div className="glass-panel studio-scroll animate-spring-pop max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-130px)] w-[274px] max-w-[calc(100vw-env(safe-area-inset-left)-env(safe-area-inset-right)-24px)] overflow-y-auto rounded-3xl p-4">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-extrabold text-[#1c1a17]">
            {preset.label}
          </h3>
          <p className="text-[11px] leading-snug text-[#736d63]">{preset.description}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close brush settings"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#5b564e] hover:bg-black/5"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Live Animated Brush Preview */}
      <div className="checker-bg mb-3.5 flex h-20 items-center justify-center rounded-2xl ring-1 ring-black/8">
        <div
          className="transition-all duration-150"
          style={{
            width: preset.id === 'gradient' ? '140px' : `${previewDiameter}px`,
            height: preset.id === 'gradient' ? '44px' : `${previewDiameter}px`,
            background: previewBackground,
            opacity: preset.id === 'eraser' ? 1 : opacity,
            boxShadow:
              preset.id === 'airbrush'
                ? `0 0 ${previewDiameter * 0.6}px ${color}`
                : preset.id === 'eraser'
                ? 'inset 0 0 0 2px #1c1a17'
                : preset.id === 'watercolor'
                ? `inset 0 0 0 2px ${color}`
                : 'none',
            filter: preset.id === 'airbrush' ? 'blur(3px)' : 'none',
            borderRadius:
              preset.id === 'gradient'
                ? '12px'
                : preset.id === 'marker'
                ? '38% / 60%'
                : '9999px',
            transform: preset.id === 'marker' ? 'rotate(-24deg)' : 'none',
          }}
        />
      </div>

      {/* Sliders */}
      <div className="space-y-3">
        {preset.id !== 'gradient' && (
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#5b564e]">Size</span>
              <span className="font-bold tabular-nums text-[#1c1a17]">{size} px</span>
            </div>
            <input
              type="range"
              min={preset.minSize}
              max={preset.maxSize}
              step={1}
              value={size}
              onChange={(e) => onSizeChange(parseInt(e.target.value, 10))}
              className="studio-slider w-full"
            />
          </div>
        )}

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#5b564e]">
              {preset.id === 'smudge' ? 'Strength' : 'Opacity'}
            </span>
            <span className="font-bold tabular-nums text-[#1c1a17]">
              {Math.round(opacity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.08}
            max={1}
            step={0.01}
            value={opacity}
            onChange={(e) => onOpacityChange(parseFloat(e.target.value))}
            className="studio-slider w-full"
          />
        </div>

        {/* Mixer Wetness Upgrade */}
        {preset.id === 'smudge' && (
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#5b564e]">Wetness</span>
              <span className="font-bold tabular-nums text-[#1c1a17]">
                {Math.round(blendWetness * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.02}
              value={blendWetness}
              onChange={(e) => onBlendWetnessChange(parseFloat(e.target.value))}
              className="studio-slider w-full"
            />
          </div>
        )}

        {/* Metallic Foil Selector */}
        {preset.id === 'metallic' && (
          <div>
            <div className="mb-1.5 text-xs font-semibold text-[#5b564e]">Foil Finish</div>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(METALLIC_FINISHES) as MetallicFinish[]).map((key) => {
                const item = METALLIC_FINISHES[key];
                const active = metallicFinish === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onMetallicFinishChange(key)}
                    className={`flex items-center gap-2 rounded-xl p-1.5 text-left transition active:scale-95 ${
                      active ? 'bg-[#1c1a17] text-white' : 'bg-black/[0.05] text-[#1c1a17]'
                    }`}
                  >
                    <span
                      className="h-5 w-5 shrink-0 rounded-full ring-1 ring-black/15"
                      style={{ background: item.swatch }}
                    />
                    <span className="truncate text-[11px] font-bold">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Rainbow Ombre Selector */}
        {preset.id === 'rainbow' && (
          <div>
            <div className="mb-1.5 text-xs font-semibold text-[#5b564e]">Gradient Ramp</div>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(RAINBOW_THEMES) as RainbowTheme[]).map((key) => {
                const item = RAINBOW_THEMES[key];
                const active = rainbowTheme === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onRainbowThemeChange(key)}
                    className={`flex flex-col gap-1 rounded-xl p-1.5 transition active:scale-95 ${
                      active ? 'bg-[#1c1a17] text-white' : 'bg-black/[0.05] text-[#1c1a17]'
                    }`}
                  >
                    <span
                      className="h-3 w-full rounded-md"
                      style={{ background: item.swatch }}
                    />
                    <span className="text-[11px] font-bold">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Radial Symmetry Quick Picker */}
        <div className="border-t border-black/6 pt-2.5">
          <div className="mb-1.5 text-xs font-semibold text-[#5b564e]">Radial Symmetry</div>
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-black/[0.05] p-1">
            {([1, 2, 4, 8] as SymmetryMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onSymmetryChange(mode)}
                className={`h-8 rounded-lg text-[11px] font-bold tabular-nums transition active:scale-95 ${
                  symmetry === mode
                    ? 'bg-white text-[#1c1a17] shadow-sm'
                    : 'text-[#625c53] hover:text-[#1c1a17]'
                }`}
              >
                {mode === 1 ? 'Off' : `${mode}×`}
              </button>
            ))}
          </div>
        </div>

        {stayInLines && (
          <div className="border-t border-black/6 pt-2.5">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0e7c6b]">Line Sensitivity</span>
              <span className="font-bold tabular-nums text-[#1c1a17]">{lineTolerance}</span>
            </div>
            <input
              type="range"
              min={80}
              max={235}
              step={5}
              value={lineTolerance}
              onChange={(e) => onLineToleranceChange(parseInt(e.target.value, 10))}
              className="studio-slider w-full"
            />
          </div>
        )}
      </div>
    </div>
  );
};
