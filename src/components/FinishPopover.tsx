import React from 'react';
import { SunMedium, X } from 'lucide-react';
import { AmbientLighting, PaperTexture } from '../types';

interface FinishPopoverProps {
  paperTexture: PaperTexture;
  ambientLighting: AmbientLighting;
  onPaperTextureChange: (tex: PaperTexture) => void;
  onAmbientLightingChange: (light: AmbientLighting) => void;
  onClose: () => void;
}

const PAPER_OPTIONS: { id: PaperTexture; label: string; sample: string }[] = [
  { id: 'none', label: 'Clean Smooth', sample: '#ffffff' },
  {
    id: 'coldpress',
    label: 'Cold-Press',
    sample: 'repeating-radial-gradient(circle at 30% 40%, #ebe5da 0, #f5f2ec 3px, #e8e1d5 5px)',
  },
  {
    id: 'sketchbook',
    label: 'Sketch Tooth',
    sample: 'repeating-linear-gradient(125deg, #f7f5f0 0px, #f7f5f0 2px, #ebe6dc 3px)',
  },
  {
    id: 'canvas',
    label: 'Canvas Weave',
    sample:
      'repeating-linear-gradient(0deg, #ede9e2 0 1px, transparent 1px 6px), repeating-linear-gradient(90deg, #ede9e2 0 1px, #f8f6f2 1px 6px)',
  },
];

const LIGHTING_OPTIONS: { id: AmbientLighting; label: string; swatch: string }[] = [
  { id: 'none', label: 'Neutral', swatch: '#f5f5f4' },
  {
    id: 'golden',
    label: 'Golden Hour',
    swatch: 'linear-gradient(135deg, #ffda85, #f29a5e 60%, #8c4152)',
  },
  {
    id: 'moonlight',
    label: 'Moonlight',
    swatch: 'linear-gradient(135deg, #c9e2ff, #5479b8 65%, #1d2d57)',
  },
  {
    id: 'lamp',
    label: 'Desk Lamp',
    swatch: 'radial-gradient(circle, #ffe9b8 15%, #9e7348 70%, #2c2019)',
  },
  {
    id: 'neon',
    label: 'Neon Haze',
    swatch: 'linear-gradient(135deg, #ff2d94, #7c5cff 50%, #00e5ff)',
  },
  {
    id: 'vignette',
    label: 'Soft Vignette',
    swatch: 'radial-gradient(circle, #ffffff 32%, #4a453f 100%)',
  },
];

export const FinishPopover: React.FC<FinishPopoverProps> = ({
  paperTexture,
  ambientLighting,
  onPaperTextureChange,
  onAmbientLightingChange,
  onClose,
}) => {
  return (
    <div className="glass-panel studio-scroll animate-spring-pop max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-120px)] w-[304px] max-w-[calc(100vw-env(safe-area-inset-left)-env(safe-area-inset-right)-24px)] overflow-y-auto rounded-3xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SunMedium className="h-4 w-4 text-[#0e7c6b]" />
          <h2 className="font-display text-base font-extrabold tracking-tight text-[#1c1a17]">
            Finish &amp; Vibe
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close finish settings"
          className="flex h-8 w-8 items-center justify-center rounded-xl text-[#5b564e] hover:bg-black/5 active:scale-95"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Paper Texture */}
      <div className="mb-4">
        <div className="mb-2 text-xs font-semibold text-[#5b564e]">Paper Texture</div>
        <div className="grid grid-cols-2 gap-2">
          {PAPER_OPTIONS.map((opt) => {
            const active = opt.id === paperTexture;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onPaperTextureChange(opt.id)}
                className={`flex items-center gap-2 rounded-2xl p-2 text-left transition active:scale-95 ${
                  active
                    ? 'bg-[#1c1a17] text-white shadow-sm'
                    : 'bg-white/75 text-[#1c1a17] ring-1 ring-black/8 hover:bg-white'
                }`}
              >
                <span
                  className="h-7 w-7 shrink-0 rounded-lg ring-1 ring-black/15"
                  style={{ background: opt.sample }}
                />
                <span className="truncate text-xs font-semibold">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Ambient Mood Lighting */}
      <div>
        <div className="mb-2 text-xs font-semibold text-[#5b564e]">Ambient Lighting</div>
        <div className="grid grid-cols-3 gap-2">
          {LIGHTING_OPTIONS.map((opt) => {
            const active = opt.id === ambientLighting;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onAmbientLightingChange(opt.id)}
                className={`flex flex-col items-center gap-1.5 rounded-2xl p-2 transition active:scale-95 ${
                  active
                    ? 'bg-[#0e7c6b]/12 ring-2 ring-[#0e7c6b]'
                    : 'bg-white/75 ring-1 ring-black/8 hover:bg-white'
                }`}
              >
                <span
                  className="h-8 w-full rounded-xl ring-1 ring-black/10"
                  style={{ background: opt.swatch }}
                />
                <span className="w-full truncate text-center text-[10px] font-bold text-[#1c1a17]">
                  {opt.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
