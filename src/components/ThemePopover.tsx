import React from 'react';
import { Moon, RotateCcw, Sun, X } from 'lucide-react';

export interface AppThemeConfig {
  id: string;
  name: string;
  desk: string;
  accent: string;
  dark: boolean;
}

export const THEME_PRESETS: AppThemeConfig[] = [
  { id: 'linen', name: 'Warm Linen', desk: '#f2efea', accent: '#0e7c6b', dark: false },
  { id: 'rose', name: 'Rose Quartz', desk: '#f7edf0', accent: '#c44d6d', dark: false },
  { id: 'matcha', name: 'Matcha Tea', desk: '#edf3ec', accent: '#487a52', dark: false },
  { id: 'lavender', name: 'Lavender Mist', desk: '#f0edf7', accent: '#6d55b8', dark: false },
  { id: 'honey', name: 'Honey Butter', desk: '#f9f2e4', accent: '#d6742f', dark: false },
  { id: 'sky', name: 'Sky Daydream', desk: '#ecf3f8', accent: '#2b6da8', dark: false },
  { id: 'midnight', name: 'Midnight', desk: '#1b1a23', accent: '#a78bfa', dark: true },
  { id: 'plum', name: 'Velvet Plum', desk: '#231924', accent: '#f472b6', dark: true },
];

interface ThemePopoverProps {
  theme: AppThemeConfig;
  onChange: (next: AppThemeConfig) => void;
  onClose: () => void;
}

export const ThemePopover: React.FC<ThemePopoverProps> = ({ theme, onChange, onClose }) => {
  return (
    <div className="glass-panel studio-scroll animate-spring-pop max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-120px)] w-[308px] max-w-[calc(100vw-env(safe-area-inset-left)-env(safe-area-inset-right)-24px)] overflow-y-auto rounded-3xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-extrabold tracking-tight text-[var(--app-ink)]">
            Studio Theme
          </h2>
          <p className="text-[11px] text-[var(--app-muted)]">
            Match Nikolkamatic to your mood
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close theme settings"
          className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--app-muted)] hover:bg-black/5 active:scale-95"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Light / Dark Quick Switch */}
      <div className="mb-3.5 grid grid-cols-2 gap-1 rounded-2xl bg-black/[0.06] p-1">
        <button
          type="button"
          onClick={() =>
            onChange({
              ...theme,
              id: 'custom',
              dark: false,
              desk: theme.dark ? '#f2efea' : theme.desk,
            })
          }
          className={`flex h-9 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition active:scale-95 ${
            !theme.dark
              ? 'bg-white text-[#1c1a17] shadow-sm'
              : 'text-[var(--app-muted)] hover:text-[var(--app-ink)]'
          }`}
        >
          <Sun className="h-3.5 w-3.5" />
          Light
        </button>
        <button
          type="button"
          onClick={() =>
            onChange({
              ...theme,
              id: 'custom',
              dark: true,
              desk: !theme.dark ? '#1b1a23' : theme.desk,
            })
          }
          className={`flex h-9 items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition active:scale-95 ${
            theme.dark
              ? 'bg-white/15 text-white shadow-sm'
              : 'text-[var(--app-muted)] hover:text-[var(--app-ink)]'
          }`}
        >
          <Moon className="h-3.5 w-3.5" />
          Cozy Dark
        </button>
      </div>

      {/* Mood Theme Presets */}
      <div className="mb-3.5">
        <div className="mb-2 text-xs font-semibold text-[var(--app-muted)]">Mood Themes</div>
        <div className="grid grid-cols-2 gap-2">
          {THEME_PRESETS.map((preset) => {
            const active =
              theme.desk.toLowerCase() === preset.desk.toLowerCase() &&
              theme.accent.toLowerCase() === preset.accent.toLowerCase();
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange(preset)}
                className={`flex items-center gap-2 rounded-2xl p-2 text-left transition active:scale-95 ${
                  active
                    ? 'ring-2 ring-[var(--app-accent)] bg-black/[0.06]'
                    : 'ring-1 ring-black/8 hover:bg-black/[0.04]'
                }`}
              >
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl ring-1 ring-black/15"
                  style={{ backgroundColor: preset.desk }}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full shadow-sm"
                    style={{ backgroundColor: preset.accent }}
                  />
                </span>
                <span className="truncate text-xs font-semibold text-[var(--app-ink)]">
                  {preset.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Accent & Desk Color Pickers */}
      <div className="space-y-2.5 border-t border-black/8 pt-3">
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-black/[0.04] px-3 py-2">
          <span className="text-xs font-semibold text-[var(--app-ink)]">Accent Color</span>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tabular-nums text-[var(--app-muted)]">
              {theme.accent}
            </span>
            <input
              type="color"
              value={theme.accent}
              onChange={(e) => onChange({ ...theme, id: 'custom', accent: e.target.value })}
              className="h-7 w-9 cursor-pointer rounded-lg border-0 bg-transparent p-0"
              aria-label="Pick custom accent color"
            />
          </div>
        </label>

        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-black/[0.04] px-3 py-2">
          <span className="text-xs font-semibold text-[var(--app-ink)]">Canvas Desk Tint</span>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tabular-nums text-[var(--app-muted)]">
              {theme.desk}
            </span>
            <input
              type="color"
              value={theme.desk}
              onChange={(e) => onChange({ ...theme, id: 'custom', desk: e.target.value })}
              className="h-7 w-9 cursor-pointer rounded-lg border-0 bg-transparent p-0"
              aria-label="Pick custom desk background color"
            />
          </div>
        </label>

        <button
          type="button"
          onClick={() => onChange(THEME_PRESETS[0])}
          className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-black/[0.05] text-xs font-semibold text-[var(--app-muted)] transition hover:bg-black/[0.09] hover:text-[var(--app-ink)] active:scale-95"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to Warm Linen
        </button>
      </div>
    </div>
  );
};
