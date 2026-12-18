import React, { useEffect, useState } from 'react';
import { Palette, Sparkles, X } from 'lucide-react';
import { convertPhotoToLineArt, extractPaletteFromImage } from '../utils/imageProcessing';

interface PhotoConverterModalProps {
  image: HTMLImageElement;
  fileName: string;
  onImport: (canvasOrImg: HTMLCanvasElement | HTMLImageElement, title: string) => void;
  onExtractPalette: (colors: string[], paletteName: string) => void;
  onClose: () => void;
}

export const PhotoConverterModal: React.FC<PhotoConverterModalProps> = ({
  image,
  fileName,
  onImport,
  onExtractPalette,
  onClose,
}) => {
  const [convertToLines, setConvertToLines] = useState(false);
  const [detail, setDetail] = useState(55);
  const [cleanup, setCleanup] = useState(72);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [processedCanvas, setProcessedCanvas] = useState<HTMLCanvasElement | null>(null);
  const [extracted, setExtracted] = useState<string[]>([]);

  useEffect(() => {
    setExtracted(extractPaletteFromImage(image, 8));
  }, [image]);

  useEffect(() => {
    if (!convertToLines) {
      setProcessedCanvas(null);
      setPreviewUrl(image.src);
      return;
    }

    const timer = window.setTimeout(() => {
      const converted = convertPhotoToLineArt(image, { detail, cleanup, maxDim: 1100 });
      setProcessedCanvas(converted);
      setPreviewUrl(converted.toDataURL('image/png'));
    }, 60);

    return () => window.clearTimeout(timer);
  }, [convertToLines, detail, cleanup, image]);

  return (
    <div
      className="modal-safe fixed inset-0 z-50 flex items-center justify-center bg-[#1c1a17]/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="glass-panel animate-spring-pop flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-black/6 px-6 py-4">
          <div className="min-w-0">
            <h2 className="truncate font-display text-xl font-extrabold tracking-tight text-[#1c1a17]">
              Import Image
            </h2>
            <p className="truncate text-xs text-[#736d63]">
              {fileName} · Use as-is or convert any photo into crisp coloring lines
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close image importer"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[#5b564e] hover:bg-black/5 active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="studio-scroll flex flex-1 flex-col gap-5 overflow-y-auto p-5 md:flex-row md:p-6">
          {/* Preview */}
          <div className="flex flex-1 items-center justify-center">
            <div className="paper-shadow flex aspect-[4/4.5] max-h-[380px] w-full items-center justify-center overflow-hidden rounded-2xl bg-white p-2">
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt={fileName}
                  className="h-full w-full object-contain"
                />
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-col justify-between gap-4 md:w-[290px]">
            <div className="space-y-4">
              {/* Toggle Convert Photo to Line Art */}
              <button
                type="button"
                onClick={() => setConvertToLines((v) => !v)}
                className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left transition active:scale-[0.98] ${
                  convertToLines
                    ? 'bg-[#0e7c6b] text-white shadow-md'
                    : 'bg-white/80 text-[#1c1a17] ring-1 ring-black/10 hover:bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-bold">
                    <Sparkles className="h-4 w-4" />
                    Convert Photo to Line Art
                  </div>
                  <div
                    className={`mt-0.5 text-[11px] ${
                      convertToLines ? 'text-white/80' : 'text-[#736d63]'
                    }`}
                  >
                    Real-time Sobel edge detection
                  </div>
                </div>
                <span
                  className={`h-6 w-10 shrink-0 rounded-full p-0.5 transition ${
                    convertToLines ? 'bg-white/30' : 'bg-black/12'
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      convertToLines ? 'translate-x-4' : 'translate-x-0'
                    }`}
                  />
                </span>
              </button>

              {convertToLines && (
                <div className="animate-spring-pop space-y-3 rounded-2xl bg-white/75 p-4 ring-1 ring-black/6">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#5b564e]">Line Detail</span>
                      <span className="font-bold tabular-nums text-[#1c1a17]">
                        {detail < 38 ? 'Simple' : detail < 72 ? 'Balanced' : 'Detailed'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={2}
                      value={detail}
                      onChange={(e) => setDetail(parseInt(e.target.value, 10))}
                      className="studio-slider w-full"
                    />
                  </div>
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#5b564e]">Contrast / Cleanup</span>
                      <span className="font-bold tabular-nums text-[#1c1a17]">{cleanup}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      step={2}
                      value={cleanup}
                      onChange={(e) => setCleanup(parseInt(e.target.value, 10))}
                      className="studio-slider w-full"
                    />
                  </div>
                </div>
              )}

              {/* Extracted Color Palette from Photo */}
              <div className="rounded-2xl bg-white/75 p-4 ring-1 ring-black/6">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1c1a17]">Dominant Photo Tones</span>
                  <span className="text-[11px] tabular-nums text-[#736d63]">
                    {extracted.length} colors
                  </span>
                </div>
                <div className="mb-3 grid grid-cols-8 gap-1.5">
                  {extracted.map((hex, i) => (
                    <span
                      key={`${hex}-${i}`}
                      className="aspect-square rounded-lg ring-1 ring-black/10"
                      style={{ backgroundColor: hex }}
                      title={hex.toUpperCase()}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onExtractPalette(extracted, `${fileName.slice(0, 14)} Tones`)}
                  className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-black/[0.06] text-xs font-bold text-[#1c1a17] transition hover:bg-black/[0.11] active:scale-95"
                >
                  <Palette className="h-3.5 w-3.5" />
                  Save to My Palettes
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onImport(
                  convertToLines && processedCanvas ? processedCanvas : image,
                  fileName
                )
              }
              className="h-12 w-full rounded-2xl bg-[#1c1a17] text-sm font-bold text-white transition hover:bg-[#322f2a] active:scale-[0.98]"
            >
              Load onto Canvas
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
