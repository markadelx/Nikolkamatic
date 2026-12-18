import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eraser,
  Eye,
  EyeOff,
  Lock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { LayerBlendMode, LayerItem } from '../types';

interface LayersPanelProps {
  layers: LayerItem[];
  activeLayerId: string;
  lineArtVisible: boolean;
  lineArtOpacity: number;
  lineArtContrast: number;
  onSelectLayer: (id: string) => void;
  onAddLayer: () => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onClearLayer: (id: string) => void;
  onMoveLayer: (id: string, direction: 'up' | 'down') => void;
  onToggleLayerVisibility: (id: string) => void;
  onLayerOpacityChange: (id: string, opacity: number) => void;
  onLayerBlendModeChange: (id: string, mode: LayerBlendMode) => void;
  onToggleLineArtVisibility: () => void;
  onLineArtOpacityChange: (opacity: number) => void;
  onLineArtContrastChange: (contrast: number) => void;
  onClose: () => void;
}

const BLEND_OPTIONS: { value: LayerBlendMode; label: string }[] = [
  { value: 'source-over', label: 'Normal' },
  { value: 'multiply', label: 'Multiply' },
  { value: 'overlay', label: 'Overlay' },
];

export const LayersPanel: React.FC<LayersPanelProps> = ({
  layers,
  activeLayerId,
  lineArtVisible,
  lineArtOpacity,
  lineArtContrast,
  onSelectLayer,
  onAddLayer,
  onDuplicateLayer,
  onDeleteLayer,
  onClearLayer,
  onMoveLayer,
  onToggleLayerVisibility,
  onLayerOpacityChange,
  onLayerBlendModeChange,
  onToggleLineArtVisibility,
  onLineArtOpacityChange,
  onLineArtContrastChange,
  onClose,
}) => {
  // Display top-to-bottom visually (array is bottom-to-top render order)
  const displayLayers = [...layers].reverse();

  return (
    <div className="glass-panel animate-spring-pop flex max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-120px)] w-[308px] max-w-[calc(100vw-env(safe-area-inset-left)-env(safe-area-inset-right)-24px)] flex-col overflow-hidden rounded-3xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-black/6 px-4 py-3">
        <h2 className="font-display text-base font-extrabold tracking-tight text-[#1c1a17]">
          Layers
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onAddLayer}
            title="Add new layer"
            className="flex h-9 items-center gap-1 rounded-xl bg-[#1c1a17] px-3 text-xs font-semibold text-white transition hover:bg-[#322f2a] active:scale-95 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close layers panel"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#5b564e] transition hover:bg-black/5 hover:text-[#1c1a17] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Layer Stack */}
      <div className="studio-scroll flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3.5">
        {/* Locked Top Line Art Layer */}
        <div className="rounded-2xl bg-[#1c1a17]/[0.04] p-3 ring-1 ring-black/8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white ring-1 ring-black/10">
              <Lock className="h-4 w-4 text-[#1c1a17]" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-sm font-bold text-[#1c1a17]">
                Line Art
              </div>
              <div className="text-[11px] text-[#736d63]">Locked · Multiply</div>
            </div>
            <button
              type="button"
              onClick={onToggleLineArtVisibility}
              aria-label={lineArtVisible ? 'Hide line art' : 'Show line art'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#5b564e] hover:bg-white active:scale-95"
            >
              {lineArtVisible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4 opacity-50" />}
            </button>
          </div>

          <div className="mt-2.5 space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="w-14 text-[11px] font-medium text-[#625c53]">Opacity</span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.01}
                value={lineArtOpacity}
                onChange={(e) => onLineArtOpacityChange(parseFloat(e.target.value))}
                className="studio-slider flex-1"
              />
              <span className="w-9 text-right text-[11px] font-semibold tabular-nums text-[#1c1a17]">
                {Math.round(lineArtOpacity * 100)}%
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="w-14 text-[11px] font-medium text-[#625c53]">Crisp</span>
              <input
                type="range"
                min={0}
                max={100}
                step={2}
                value={lineArtContrast}
                onChange={(e) => onLineArtContrastChange(parseInt(e.target.value, 10))}
                className="studio-slider flex-1"
              />
              <span className="w-9 text-right text-[11px] font-semibold tabular-nums text-[#1c1a17]">
                {lineArtContrast}%
              </span>
            </div>
          </div>
        </div>

        {/* User Coloring Layers */}
        <div className="space-y-2">
          {displayLayers.map((layer, revIdx) => {
            const isActive = layer.id === activeLayerId;
            const realIdx = layers.length - 1 - revIdx;
            const canMoveUp = realIdx < layers.length - 1;
            const canMoveDown = realIdx > 0;

            return (
              <div
                key={layer.id}
                onClick={() => onSelectLayer(layer.id)}
                className={`cursor-pointer rounded-2xl p-3 transition ${
                  isActive
                    ? 'bg-white shadow-sm ring-2 ring-[#0e7c6b]'
                    : 'bg-white/60 ring-1 ring-black/6 hover:bg-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="checker-bg h-11 w-11 shrink-0 overflow-hidden rounded-xl ring-1 ring-black/10">
                    {layer.thumbnail && (
                      <img
                        src={layer.thumbnail}
                        alt=""
                        className="h-full w-full object-contain"
                      />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-[#1c1a17]">
                      {layer.name}
                    </div>
                    <div className="text-[11px] tabular-nums text-[#736d63]">
                      {BLEND_OPTIONS.find((b) => b.value === layer.blendMode)?.label} ·{' '}
                      {Math.round(layer.opacity * 100)}%
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleLayerVisibility(layer.id);
                    }}
                    aria-label={layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#5b564e] hover:bg-black/5 active:scale-95"
                  >
                    {layer.visible ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4 opacity-45" />
                    )}
                  </button>
                </div>

                {/* Expanded Controls for Active Layer */}
                {isActive && (
                  <div
                    className="mt-3 space-y-2.5 border-t border-black/6 pt-2.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-12 text-[11px] font-medium text-[#625c53]">Blend</span>
                      <select
                        value={layer.blendMode}
                        onChange={(e) =>
                          onLayerBlendModeChange(layer.id, e.target.value as LayerBlendMode)
                        }
                        aria-label="Layer blend mode"
                        className="h-8 flex-1 rounded-lg border border-black/10 bg-[#faf8f4] px-2 text-xs font-semibold text-[#1c1a17] outline-none focus:border-[#0e7c6b]"
                      >
                        {BLEND_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="w-12 text-[11px] font-medium text-[#625c53]">Opacity</span>
                      <input
                        type="range"
                        min={0.05}
                        max={1}
                        step={0.01}
                        value={layer.opacity}
                        onChange={(e) =>
                          onLayerOpacityChange(layer.id, parseFloat(e.target.value))
                        }
                        className="studio-slider flex-1"
                      />
                      <span className="w-8 text-right text-[11px] font-semibold tabular-nums text-[#1c1a17]">
                        {Math.round(layer.opacity * 100)}%
                      </span>
                    </div>

                    {/* Layer Action Row */}
                    <div className="flex items-center justify-between pt-0.5">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={!canMoveUp}
                          onClick={() => onMoveLayer(layer.id, 'up')}
                          title="Move layer up"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5b564e] hover:bg-black/5 disabled:opacity-30 active:scale-95"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={!canMoveDown}
                          onClick={() => onMoveLayer(layer.id, 'down')}
                          title="Move layer down"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5b564e] hover:bg-black/5 disabled:opacity-30 active:scale-95"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onDuplicateLayer(layer.id)}
                          title="Duplicate layer"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5b564e] hover:bg-black/5 active:scale-95"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onClearLayer(layer.id)}
                          title="Clear layer"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5b564e] hover:bg-black/5 active:scale-95"
                        >
                          <Eraser className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={layers.length <= 1}
                          onClick={() => onDeleteLayer(layer.id)}
                          title="Delete layer"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5b564e] hover:bg-red-50 hover:text-red-600 disabled:opacity-30 active:scale-95"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
