import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  FolderPlus,
  ImagePlus,
  Pipette,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { ColorPalette, HarmonyMode } from '../types';
import { computeHarmonyColors, isLightColor } from '../data/palettes';
import { extractPaletteFromImage } from '../utils/imageProcessing';
import { ColorSpectrumPicker } from './ColorSpectrumPicker';

interface ColorPanelProps {
  color: string;
  secondaryColor: string;
  onSelectColor: (hex: string) => void;
  onSelectSecondaryColor: (hex: string) => void;
  curatedPalettes: ColorPalette[];
  customPalettes: ColorPalette[];
  activePaletteId: string;
  onSelectPalette: (id: string) => void;
  onSaveSwatch: (hex: string) => void;
  onRemoveSwatch: (paletteId: string, hex: string) => void;
  onCreatePalette: (name: string) => void;
  onAddExtractedPalette: (colors: string[], name: string) => void;
  onDeletePalette: (paletteId: string) => void;
  onActivateEyedropper: () => void;
  eyedropperActive: boolean;
  onClose: () => void;
}

const HARMONY_OPTIONS: { id: HarmonyMode; label: string }[] = [
  { id: 'none', label: 'Off' },
  { id: 'complementary', label: 'Comp' },
  { id: 'analogous', label: 'Analog' },
  { id: 'triadic', label: 'Triadic' },
  { id: 'split', label: 'Split' },
];

export const ColorPanel: React.FC<ColorPanelProps> = ({
  color,
  secondaryColor,
  onSelectColor,
  onSelectSecondaryColor,
  curatedPalettes,
  customPalettes,
  activePaletteId,
  onSelectPalette,
  onSaveSwatch,
  onRemoveSwatch,
  onCreatePalette,
  onAddExtractedPalette,
  onDeletePalette,
  onActivateEyedropper,
  eyedropperActive,
  onClose,
}) => {
  const [tab, setTab] = useState<'palettes' | 'spectrum'>('palettes');
  const [editingSlot, setEditingSlot] = useState<'primary' | 'secondary'>('primary');
  const [harmonyMode, setHarmonyMode] = useState<HarmonyMode>('analogous');
  const [showNewPalette, setShowNewPalette] = useState(false);
  const [newPaletteName, setNewPaletteName] = useState('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const allPalettes = [...customPalettes, ...curatedPalettes];
  const selectedPalette =
    allPalettes.find((p) => p.id === activePaletteId) ?? curatedPalettes[0];

  const activeHex = editingSlot === 'primary' ? color : secondaryColor;
  const applyColor = editingSlot === 'primary' ? onSelectColor : onSelectSecondaryColor;

  const harmonySwatches = useMemo(
    () => (harmonyMode === 'none' ? [] : computeHarmonyColors(activeHex, harmonyMode)),
    [activeHex, harmonyMode]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPaletteName.trim();
    if (!trimmed) return;
    onCreatePalette(trimmed);
    setNewPaletteName('');
    setShowNewPalette(false);
  };

  const handleExtractFile = (file: File) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const colors = extractPaletteFromImage(img, 8);
      const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 16) || 'Photo';
      onAddExtractedPalette(colors, `${cleanName} Mood`);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };

  return (
    <div className="glass-panel animate-spring-pop flex max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-120px)] w-[312px] max-w-[calc(100vw-env(safe-area-inset-left)-env(safe-area-inset-right)-24px)] flex-col overflow-hidden rounded-3xl">
      <input
        ref={photoInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleExtractFile(file);
          e.target.value = '';
        }}
      />

      {/* Header */}
      <div className="flex items-center justify-between border-b border-black/6 px-4 py-3">
        <div className="flex items-center gap-2">
          {/* Primary & Secondary Swatch Toggle (for brushes + Fade Fill) */}
          <button
            type="button"
            onClick={() => setEditingSlot('primary')}
            title="Primary brush color"
            className={`h-7 w-7 rounded-full transition active:scale-95 ${
              editingSlot === 'primary'
                ? 'ring-2 ring-[#1c1a17] ring-offset-2'
                : 'ring-1 ring-black/15 opacity-80'
            }`}
            style={{ backgroundColor: color }}
          />
          <button
            type="button"
            onClick={() => setEditingSlot('secondary')}
            title="Secondary color (for Fade Fill)"
            className={`h-6 w-6 rounded-full transition active:scale-95 ${
              editingSlot === 'secondary'
                ? 'ring-2 ring-[#1c1a17] ring-offset-2'
                : 'ring-1 ring-black/15 opacity-80'
            }`}
            style={{ backgroundColor: secondaryColor }}
          />
          <h2 className="ml-1 font-display text-base font-extrabold tracking-tight text-[#1c1a17]">
            Colors
          </h2>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onActivateEyedropper}
            title="Pick color from canvas"
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition active:scale-95 ${
              eyedropperActive
                ? 'bg-[#0e7c6b] text-white'
                : 'text-[#5b564e] hover:bg-black/5 hover:text-[#1c1a17]'
            }`}
          >
            <Pipette className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close colors panel"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#5b564e] transition hover:bg-black/5 hover:text-[#1c1a17] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mode Switch */}
      <div className="px-4 pt-3">
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-black/[0.05] p-1">
          <button
            type="button"
            onClick={() => setTab('palettes')}
            className={`h-9 rounded-xl text-xs font-semibold transition active:scale-95 whitespace-nowrap ${
              tab === 'palettes'
                ? 'bg-white text-[#1c1a17] shadow-sm'
                : 'text-[#625c53] hover:text-[#1c1a17]'
            }`}
          >
            Palettes
          </button>
          <button
            type="button"
            onClick={() => setTab('spectrum')}
            className={`flex h-9 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition active:scale-95 whitespace-nowrap ${
              tab === 'spectrum'
                ? 'bg-white text-[#1c1a17] shadow-sm'
                : 'text-[#625c53] hover:text-[#1c1a17]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Spectrum
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="studio-scroll flex-1 overflow-y-auto px-4 py-3.5">
        {tab === 'spectrum' ? (
          <div className="space-y-4">
            <div className="text-[11px] font-semibold text-[#736d63]">
              Editing {editingSlot === 'primary' ? 'Primary' : 'Gradient End'} color
            </div>
            <ColorSpectrumPicker
              color={activeHex}
              onChange={applyColor}
              onSaveSwatch={onSaveSwatch}
            />

            {/* Color Harmony Assistant */}
            <div className="border-t border-black/6 pt-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-[#1c1a17]">Color Harmony</span>
              </div>
              <div className="mb-2.5 grid grid-cols-5 gap-1 rounded-xl bg-black/[0.045] p-1">
                {HARMONY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setHarmonyMode(opt.id)}
                    className={`h-7 rounded-lg text-[10px] font-bold transition ${
                      harmonyMode === opt.id
                        ? 'bg-white text-[#1c1a17] shadow-sm'
                        : 'text-[#6b655c] hover:text-[#1c1a17]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {harmonySwatches.length > 0 && (
                <div className="grid grid-cols-5 gap-2">
                  {harmonySwatches.map((hex, i) => (
                    <button
                      key={`harm-${i}-${hex}`}
                      type="button"
                      onClick={() => applyColor(hex)}
                      title={`Use harmony ${hex.toUpperCase()}`}
                      className="h-9 w-full rounded-xl ring-1 ring-black/10 transition hover:scale-105 active:scale-95"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Active palette detail */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-[#1c1a17]">
                    {selectedPalette.name}
                  </div>
                  <div className="truncate text-xs text-[#736d63]">
                    {selectedPalette.description}
                  </div>
                </div>
                {selectedPalette.isCustom && customPalettes.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeletePalette(selectedPalette.id)}
                    aria-label={`Delete palette ${selectedPalette.name}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#8a847a] hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {selectedPalette.colors.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-black/15 px-3 py-5 text-center text-xs text-[#736d63]">
                  Switch to Spectrum to mix and save swatches here.
                </div>
              ) : (
                <div className="grid grid-cols-5 gap-2.5">
                  {selectedPalette.colors.map((swatch, idx) => {
                    const active = swatch.toLowerCase() === activeHex.toLowerCase();
                    return (
                      <div key={`${selectedPalette.id}-${swatch}-${idx}`} className="group relative">
                        <button
                          type="button"
                          onClick={() => applyColor(swatch)}
                          aria-label={`Select color ${swatch}`}
                          className={`flex h-11 w-full items-center justify-center rounded-2xl ring-1 ring-black/10 transition active:scale-95 ${
                            active
                              ? 'animate-swatch-active ring-2 ring-[#1c1a17] ring-offset-2 ring-offset-[#fffefb]'
                              : 'hover:scale-105'
                          }`}
                          style={{ backgroundColor: swatch }}
                        >
                          {active && (
                            <Check
                              className={`h-4 w-4 ${
                                isLightColor(swatch) ? 'text-[#1c1a17]' : 'text-white'
                              }`}
                              strokeWidth={2.75}
                            />
                          )}
                        </button>
                        {selectedPalette.isCustom && (
                          <button
                            type="button"
                            onClick={() => onRemoveSwatch(selectedPalette.id, swatch)}
                            aria-label={`Remove swatch ${swatch}`}
                            className="absolute -right-1 -top-1 hidden h-5 w-5 items-center justify-center rounded-full bg-[#1c1a17] text-white shadow group-hover:flex"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Extract Palette from Photo */}
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-2xl bg-[#0e7c6b]/10 text-xs font-bold text-[#0e7c6b] transition hover:bg-[#0e7c6b]/18 active:scale-[0.98]"
            >
              <ImagePlus className="h-4 w-4" />
              Extract Palette from Photo
            </button>

            {/* My Palettes */}
            <div className="border-t border-black/6 pt-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#5f5a51]">My Palettes</span>
                <button
                  type="button"
                  onClick={() => setShowNewPalette((v) => !v)}
                  className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#0e7c6b] transition hover:bg-[#0e7c6b]/10"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  New
                </button>
              </div>

              {showNewPalette && (
                <form onSubmit={handleCreate} className="mb-2.5 flex gap-1.5">
                  <input
                    type="text"
                    placeholder="Palette name"
                    value={newPaletteName}
                    onChange={(e) => setNewPaletteName(e.target.value)}
                    maxLength={24}
                    className="h-9 min-w-0 flex-1 rounded-xl border border-black/10 bg-white px-3 text-xs font-medium outline-none focus:border-[#0e7c6b]"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="h-9 rounded-xl bg-[#1c1a17] px-3 text-xs font-semibold text-white active:scale-95"
                  >
                    Add
                  </button>
                </form>
              )}

              <div className="space-y-1.5">
                {customPalettes.map((palette) => (
                  <PaletteRow
                    key={palette.id}
                    palette={palette}
                    active={palette.id === selectedPalette.id}
                    onSelect={() => onSelectPalette(palette.id)}
                  />
                ))}
              </div>
            </div>

            {/* Mood Palettes */}
            <div className="border-t border-black/6 pt-3">
              <div className="mb-2 text-xs font-semibold text-[#5f5a51]">Mood Palettes</div>
              <div className="space-y-1.5">
                {curatedPalettes.map((palette) => (
                  <PaletteRow
                    key={palette.id}
                    palette={palette}
                    active={palette.id === selectedPalette.id}
                    onSelect={() => onSelectPalette(palette.id)}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const PaletteRow: React.FC<{
  palette: ColorPalette;
  active: boolean;
  onSelect: () => void;
}> = ({ palette, active, onSelect }) => (
  <button
    type="button"
    onClick={onSelect}
    className={`flex w-full items-center justify-between gap-2 rounded-2xl px-2.5 py-2 text-left transition active:scale-[0.98] ${
      active
        ? 'bg-[#1c1a17]/[0.07] ring-1 ring-[#1c1a17]/15'
        : 'hover:bg-black/[0.04]'
    }`}
  >
    <span className="truncate text-xs font-semibold text-[#1c1a17]">{palette.name}</span>
    <span className="flex shrink-0 -space-x-1">
      {palette.colors.slice(0, 5).map((hex, i) => (
        <span
          key={`${palette.id}-p-${i}`}
          className="h-4 w-4 rounded-full ring-1 ring-white"
          style={{ backgroundColor: hex }}
        />
      ))}
      {palette.colors.length === 0 && (
        <span className="text-[11px] text-[#8a847a]">Empty</span>
      )}
    </span>
  </button>
);
