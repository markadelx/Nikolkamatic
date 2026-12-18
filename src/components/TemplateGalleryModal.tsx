import React from 'react';
import { Upload, X } from 'lucide-react';
import { ColoringTemplate } from '../types';
import { svgToDataUrl } from '../data/templates';

interface TemplateGalleryModalProps {
  templates: ColoringTemplate[];
  activeTemplateId: string | null;
  onSelectTemplate: (template: ColoringTemplate) => void;
  onTriggerImport: () => void;
  onClose: () => void;
}

export const TemplateGalleryModal: React.FC<TemplateGalleryModalProps> = ({
  templates,
  activeTemplateId,
  onSelectTemplate,
  onTriggerImport,
  onClose,
}) => {
  return (
    <div
      className="modal-safe fixed inset-0 z-50 flex items-center justify-center bg-[#1c1a17]/35 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="glass-panel animate-spring-pop flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-black/6 px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-tight text-[#1c1a17]">
              Templates &amp; Pages
            </h2>
            <p className="text-xs text-[#736d63]">
              Start with a built-in illustration or import any PNG, JPG, WEBP, or PDF coloring book.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close templates"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[#5b564e] hover:bg-black/5 active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="studio-scroll flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {templates.map((tpl) => {
              const active = tpl.id === activeTemplateId;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => onSelectTemplate(tpl)}
                  className={`group flex flex-col overflow-hidden rounded-2xl bg-white text-left transition active:scale-[0.98] ${
                    active
                      ? 'shadow-md ring-2 ring-[#0e7c6b]'
                      : 'ring-1 ring-black/8 hover:-translate-y-0.5 hover:shadow-lg'
                  }`}
                >
                  <div className="flex aspect-[4/4.4] w-full items-center justify-center overflow-hidden bg-[#faf8f4] p-3">
                    <img
                      src={svgToDataUrl(tpl.svg)}
                      alt={tpl.name}
                      className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="border-t border-black/6 px-3.5 py-3">
                    <div className="truncate font-display text-sm font-bold text-[#1c1a17]">
                      {tpl.name}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-[#736d63]">
                      {tpl.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Import Action Strip */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onTriggerImport();
            }}
            className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-2xl border border-dashed border-black/20 bg-white/70 px-5 py-4 text-sm font-semibold text-[#1c1a17] transition hover:border-[#0e7c6b] hover:bg-white active:scale-[0.99]"
          >
            <Upload className="h-4 w-4 text-[#0e7c6b]" />
            Import Image or Multi-Page PDF
          </button>
        </div>
      </div>
    </div>
  );
};
