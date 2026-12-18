import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, X } from 'lucide-react';
import { ReplayFrame } from '../types';

interface ReplayModalProps {
  frames: ReplayFrame[];
  title: string;
  onClose: () => void;
}

export const ReplayModal: React.FC<ReplayModalProps> = ({ frames, title, onClose }) => {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(frames.length > 1);
  const [speed, setSpeed] = useState<2 | 4 | 8>(4);

  useEffect(() => {
    if (!playing || frames.length <= 1) return;
    const intervalMs = Math.max(40, Math.round(480 / speed));
    const id = window.setInterval(() => {
      setIndex((prev) => {
        if (prev >= frames.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [playing, speed, frames.length]);

  const currentFrame = frames[Math.min(index, Math.max(0, frames.length - 1))];

  return (
    <div
      className="modal-safe fixed inset-0 z-50 flex items-center justify-center bg-[#1c1a17]/48 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="glass-panel animate-spring-pop flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-black/6 px-6 py-4">
          <div className="min-w-0">
            <h2 className="truncate font-display text-xl font-extrabold tracking-tight text-[#1c1a17]">
              Time-Lapse Replay
            </h2>
            <p className="truncate text-xs tabular-nums text-[#736d63]">
              {title} · {frames.length} {frames.length === 1 ? 'snapshot' : 'steps'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close replay"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[#5b564e] hover:bg-black/5 active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-1 flex-col items-center gap-4 p-5">
          <div className="paper-shadow flex aspect-[4/4.2] max-h-[52dvh] w-full items-center justify-center overflow-hidden rounded-2xl bg-white p-2">
            {currentFrame ? (
              <img
                src={currentFrame.url}
                alt={`Step ${index + 1}`}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="text-center text-sm text-[#736d63]">
                Start coloring to record your time-lapse replay.
              </div>
            )}
          </div>

          {frames.length > 0 && (
            <div className="w-full space-y-3">
              {/* Scrubbable Timeline */}
              <div className="flex items-center gap-3">
                <span className="w-10 text-xs font-bold tabular-nums text-[#5b564e]">
                  {index + 1}
                </span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, frames.length - 1)}
                  step={1}
                  value={index}
                  onChange={(e) => {
                    setPlaying(false);
                    setIndex(parseInt(e.target.value, 10));
                  }}
                  aria-label="Replay progress"
                  className="studio-slider flex-1"
                />
                <span className="w-10 text-right text-xs font-bold tabular-nums text-[#5b564e]">
                  {frames.length}
                </span>
              </div>

              {/* Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (index >= frames.length - 1) setIndex(0);
                      setPlaying((p) => !p);
                    }}
                    disabled={frames.length <= 1}
                    className="flex h-10 items-center gap-1.5 rounded-2xl bg-[#1c1a17] px-4 text-xs font-bold text-white transition hover:bg-[#322f2a] active:scale-95 disabled:opacity-40"
                  >
                    {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    {playing ? 'Pause' : 'Play'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIndex(0);
                      setPlaying(frames.length > 1);
                    }}
                    aria-label="Restart replay"
                    className="flex h-10 w-10 items-center justify-center rounded-2xl bg-black/[0.06] text-[#1c1a17] transition hover:bg-black/[0.11] active:scale-95"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1 rounded-2xl bg-black/[0.05] p-1">
                  {([2, 4, 8] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSpeed(s)}
                      className={`h-8 min-w-[44px] rounded-xl text-xs font-bold tabular-nums transition active:scale-95 ${
                        speed === s
                          ? 'bg-white text-[#1c1a17] shadow-sm'
                          : 'text-[#625c53] hover:text-[#1c1a17]'
                      }`}
                    >
                      {s}×
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
