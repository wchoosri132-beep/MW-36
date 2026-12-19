import React from 'react';
import { Download, X } from 'lucide-react';
import type { OfficialAssetItem } from '../data/officialAssets';

interface ImageLightboxModalProps {
  asset: OfficialAssetItem | null;
  onClose: () => void;
}

export const ImageLightboxModal: React.FC<ImageLightboxModalProps> = ({ asset, onClose }) => {
  if (!asset) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1A0B]/75 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#EADAB6] bg-[#FFFDF7] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#EFE2C6] bg-[#FFF7E2] px-5 py-3.5">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#9A5B13]">{asset.categoryLabel}</div>
            <h3 className="truncate font-display text-base font-semibold text-[#4E2A0E]">
              {asset.title}
            </h3>
            <p className="truncate text-xs text-[#7C5D3E]">{asset.subtitle}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={asset.path}
              download
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#8C5214] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#6E3E0D] transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              ดาวน์โหลดภาพ
            </a>
            <button
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
              className="rounded-lg p-1.5 text-[#7C5D3E] hover:bg-[#F3E2BA] hover:text-[#4E2A0E] transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-[#FAF3E0] p-4 sm:p-6 flex items-center justify-center">
          <img
            src={asset.path}
            alt={asset.title}
            className="max-h-[75vh] w-auto max-w-full rounded-xl object-contain shadow-sm"
          />
        </div>
      </div>
    </div>
  );
};
