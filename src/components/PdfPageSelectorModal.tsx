import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { PdfDocumentProxy, renderPdfPageToCanvas } from '../utils/pdfLoader';

interface PdfPageSelectorModalProps {
  doc: PdfDocumentProxy;
  fileName: string;
  onSelectPage: (pageNumber: number) => void;
  onClose: () => void;
}

export const PdfPageSelectorModal: React.FC<PdfPageSelectorModalProps> = ({
  doc,
  fileName,
  onSelectPage,
  onClose,
}) => {
  const [thumbnails, setThumbnails] = useState<Record<number, string>>({});
  const [loadingPage, setLoadingPage] = useState<number | null>(null);
  const pageNumbers = Array.from({ length: doc.numPages }, (_, i) => i + 1);

  useEffect(() => {
    let cancelled = false;

    const renderAll = async () => {
      for (const pageNum of pageNumbers) {
        if (cancelled) return;
        try {
          const canvas = await renderPdfPageToCanvas(doc, pageNum, 280);
          if (cancelled) return;
          const url = canvas.toDataURL('image/jpeg', 0.82);
          setThumbnails((prev) => ({ ...prev, [pageNum]: url }));
        } catch {
          // Skip failed page thumbnail silently so remaining pages remain usable
        }
      }
    };

    void renderAll();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc]);

  return (
    <div
      className="modal-safe fixed inset-0 z-50 flex items-center justify-center bg-[#1c1a17]/40 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="glass-panel animate-spring-pop flex max-h-[86dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-black/6 px-6 py-4">
          <div className="min-w-0">
            <h2 className="truncate font-display text-xl font-extrabold tracking-tight text-[#1c1a17]">
              Choose a Page
            </h2>
            <p className="truncate text-xs tabular-nums text-[#736d63]">
              {fileName} · {doc.numPages} {doc.numPages === 1 ? 'page' : 'pages'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close PDF selector"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[#5b564e] hover:bg-black/5 active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="studio-scroll flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {pageNumbers.map((pageNum) => {
              const thumb = thumbnails[pageNum];
              const isLoading = loadingPage === pageNum;
              return (
                <button
                  key={pageNum}
                  type="button"
                  disabled={loadingPage !== null}
                  onClick={() => {
                    setLoadingPage(pageNum);
                    onSelectPage(pageNum);
                  }}
                  className="group flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-black/8 transition hover:-translate-y-0.5 hover:shadow-lg hover:ring-[#0e7c6b] active:scale-[0.98] disabled:opacity-60"
                >
                  <div className="relative flex aspect-[3/4] w-full items-center justify-center bg-[#faf8f4] p-2">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={`Page ${pageNum}`}
                        className="h-full w-full rounded-lg object-contain shadow-sm transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <Loader2 className="h-5 w-5 animate-spin text-[#8a847a]" />
                    )}
                    {isLoading && (
                      <div className="absolute inset-0 flex items-center justify-center bg-white/75 backdrop-blur-[2px]">
                        <Loader2 className="h-6 w-6 animate-spin text-[#0e7c6b]" />
                      </div>
                    )}
                  </div>
                  <div className="border-t border-black/6 py-2 text-center text-xs font-bold tabular-nums text-[#1c1a17]">
                    Page {pageNum}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
