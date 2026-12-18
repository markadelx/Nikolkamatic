import React, { useMemo, useState } from 'react';
import { Dices, RefreshCw, Wand2, X } from 'lucide-react';
import { GeneratorCategory } from '../types';
import { GENERATOR_CATEGORIES, generateColoringPageSvg } from '../utils/pageGenerator';
import { svgToDataUrl } from '../data/templates';

interface GeneratePageModalProps {
  onLoadGenerated: (payload: { svg: string; width: number; height: number; name: string }) => void;
  onClose: () => void;
}

export const GeneratePageModal: React.FC<GeneratePageModalProps> = ({
  onLoadGenerated,
  onClose,
}) => {
  const [category, setCategory] = useState<GeneratorCategory>('mandalas');
  const [complexity, setComplexity] = useState(2); // 1 = Simple, 2 = Medium, 3 = Intricate
  const [lineThickness, setLineThickness] = useState(5);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 9000) + 1000);
  const [popKey, setPopKey] = useState(0);

  const generated = useMemo(
    () => generateColoringPageSvg(category, seed, complexity, lineThickness),
    [category, seed, complexity, lineThickness]
  );

  const previewUrl = useMemo(() => svgToDataUrl(generated.svg), [generated.svg]);

  const handleRandomize = () => {
    setSeed((prev) => prev + Math.floor(Math.random() * 900) + 17);
    setPopKey((k) => k + 1);
  };

  const handleSurpriseMe = () => {
    const others = GENERATOR_CATEGORIES.filter((c) => c.id !== category);
    const chosen = others[Math.floor(Math.random() * others.length)];
    setCategory(chosen.id);
    setComplexity(Math.floor(Math.random() * 3) + 1);
    setSeed(Math.floor(Math.random() * 99999) + 1);
    setPopKey((k) => k + 1);
  };

  return (
    <div
      className="modal-safe fixed inset-0 z-50 flex items-center justify-center bg-[#1c1a17]/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="glass-panel animate-spring-pop flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-black/6 px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-[#1c1a17]">
              Generate Coloring Page
            </h2>
            <p className="text-xs text-[#736d63]">
              Infinite closed-line vector illustrations generated offline right in your studio.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close page generator"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[#5b564e] hover:bg-black/5 active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="studio-scroll flex flex-1 flex-col gap-5 overflow-y-auto p-5 md:flex-row md:p-6">
          {/* Left Preview Stage */}
          <div className="flex flex-col items-center gap-3 md:w-[46%]">
            <div className="paper-shadow flex aspect-square w-full max-w-[360px] items-center justify-center overflow-hidden rounded-2xl bg-white p-3">
              <img
                key={popKey}
                src={previewUrl}
                alt={generated.name}
                className="animate-spring-pop h-full w-full object-contain"
              />
            </div>

            <div className="flex w-full max-w-[360px] items-center gap-2">
              <button
                type="button"
                onClick={handleRandomize}
                className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-black/[0.06] px-3 text-xs font-bold text-[#1c1a17] transition hover:bg-black/[0.11] active:scale-95"
              >
                <RefreshCw className="h-4 w-4" />
                New Seed
              </button>
              <button
                type="button"
                onClick={handleSurpriseMe}
                className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#e86f51] px-3 text-xs font-bold text-white shadow-[0_6px_18px_-4px_rgba(232,111,81,0.55)] transition hover:bg-[#d96144] active:scale-95"
              >
                <Dices className="h-4 w-4" />
                Surprise Me
              </button>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex flex-1 flex-col justify-between gap-5">
            <div>
              <div className="mb-2.5 text-xs font-bold text-[#5b564e]">Category</div>
              <div className="grid grid-cols-2 gap-2">
                {GENERATOR_CATEGORIES.map((cat) => {
                  const active = cat.id === category;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setCategory(cat.id);
                        setSeed((s) => s + 11);
                        setPopKey((k) => k + 1);
                      }}
                      className={`rounded-2xl px-3.5 py-2.5 text-left transition active:scale-[0.97] ${
                        active
                          ? 'bg-[#1c1a17] text-white shadow-md'
                          : 'bg-white/75 text-[#1c1a17] ring-1 ring-black/8 hover:bg-white'
                      }`}
                    >
                      <div className="truncate font-display text-xs font-bold">{cat.name}</div>
                      <div
                        className={`truncate text-[11px] ${
                          active ? 'text-white/70' : 'text-[#736d63]'
                        }`}
                      >
                        {cat.tagline}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Complexity & Thickness Sliders */}
              <div className="mt-5 space-y-4 rounded-2xl bg-white/70 p-4 ring-1 ring-black/6">
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#5b564e]">Complexity</span>
                    <span className="font-bold text-[#1c1a17]">
                      {complexity === 1 ? 'Simple' : complexity === 2 ? 'Medium' : 'Intricate'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { v: 1, label: 'Simple' },
                      { v: 2, label: 'Medium' },
                      { v: 3, label: 'Intricate' },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => {
                          setComplexity(opt.v);
                          setPopKey((k) => k + 1);
                        }}
                        className={`h-9 rounded-xl text-xs font-bold transition active:scale-95 ${
                          complexity === opt.v
                            ? 'bg-[#0e7c6b] text-white'
                            : 'bg-black/[0.05] text-[#4e4941] hover:bg-black/[0.09]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#5b564e]">Line Thickness</span>
                    <span className="font-bold tabular-nums text-[#1c1a17]">
                      {lineThickness.toFixed(1)} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2.5}
                    max={9}
                    step={0.5}
                    value={lineThickness}
                    onChange={(e) => setLineThickness(parseFloat(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onLoadGenerated(generated)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#0e7c6b] text-sm font-bold text-white shadow-[0_8px_22px_-6px_rgba(14,124,107,0.6)] transition hover:bg-[#0b6859] active:scale-[0.98]"
            >
              <Wand2 className="h-4 w-4" />
              Open on Canvas · {generated.name}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
