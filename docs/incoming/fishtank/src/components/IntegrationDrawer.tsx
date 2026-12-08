import React, { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { WIDGET_BUNDLE_FILES } from '../utils/exportWidgetZip';

interface IntegrationDrawerProps {
  open: boolean;
  onClose: () => void;
  onDownloadZip: () => void;
}

const HOST_SNIPPET = `import { GarageAquariumWidget } from './widgets/garage-aquarium';

export function GarageTankMiniGame() {
  return (
    <GarageAquariumWidget
      garageBackdropUrl="/assets/aistudio/Garage_Hero_da7a334f.jpg"
      soundEnabled={true}
      fish={[]}
      onSelectTank={(tank) => console.log('Selected tank:', tank?.id)}
      onWaterTap={({ tankId, normX, normY }) => {
        console.log('Water disturbed:', tankId, normX, normY);
      }}
    />
  );
}`;

const FISH_HOOK_SNIPPET = `// When your host project adds unlockable fish:
<GarageAquariumWidget
  fish={unlockedFish}
  renderFishLayer={(ctx, tank, fishInTank, { width, height, waterTopY, floorY, time }) => {
    // Render swimming fish directly into the cel-shaded water column
  }}
/>`;

export const IntegrationDrawer: React.FC<IntegrationDrawerProps> = ({
  open,
  onClose,
  onDownloadZip,
}) => {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(HOST_SNIPPET);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Export and Connect Widget"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#120e0c]/80 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto border-2 border-[#181311] bg-[#231d19] p-6 text-[#f5efe6] shadow-[8px_8px_0_#181311]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b-2 border-[#181311] pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f5efe6]">
              Portable Widget Bundle
            </h2>
            <p className="mt-1 text-sm text-[#cfc4b4]">
              Drop the exported folder into any React + Tailwind project and connect your fish unlock state via props.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close integration panel"
            className="border-2 border-[#181311] bg-[#2e2621] p-1.5 text-[#e8dfd1] transition-colors hover:bg-[#3d332c]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <h3 className="text-xs font-semibold text-[#cfc4b4]">
              Included in garage-aquarium-widget.zip ({WIDGET_BUNDLE_FILES.length} files)
            </h3>
            <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {WIDGET_BUNDLE_FILES.map((file) => (
                <div
                  key={file.path}
                  className="flex items-center justify-between border-b border-[#181311] py-1.5 font-mono text-xs text-[#efe7da]"
                >
                  <span className="truncate">{file.path}</span>
                  <span className="ml-2 shrink-0 text-[11px] tabular-nums text-[#a89c8c]">
                    {(file.content.length / 1024).toFixed(1)} KB
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#cfc4b4]">
                Host Project Drop-In
              </h3>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 border border-[#181311] bg-[#2e2621] px-2.5 py-1 text-xs font-semibold text-[#f4b942] transition-colors hover:bg-[#3d332c]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Code
                  </>
                )}
              </button>
            </div>
            <pre className="mt-2 overflow-x-auto border-2 border-[#181311] bg-[#161210] p-3.5 font-mono text-xs leading-relaxed text-[#efe7da]">
              <code>{HOST_SNIPPET}</code>
            </pre>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#cfc4b4]">
              Future Fish Layer Connection
            </h3>
            <pre className="mt-2 overflow-x-auto border-2 border-[#181311] bg-[#161210] p-3.5 font-mono text-xs leading-relaxed text-[#cfc4b4]">
              <code>{FISH_HOOK_SNIPPET}</code>
            </pre>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t-2 border-[#181311] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="whitespace-nowrap shrink-0 border-2 border-[#181311] bg-[#2e2621] px-4 py-2 text-xs font-semibold text-[#e8dfd1] transition-colors hover:bg-[#3d332c]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={onDownloadZip}
            className="inline-flex whitespace-nowrap shrink-0 items-center gap-2 border-2 border-[#181311] bg-[#f4b942] px-4 py-2 text-xs font-bold text-[#181311] shadow-[3px_3px_0_#181311] transition-transform active:translate-x-[1px] active:translate-y-[1px] active:shadow-none hover:bg-[#ffd06b]"
          >
            <Download className="h-3.5 w-3.5" />
            Download Widget (.zip)
          </button>
        </div>
      </div>
    </div>
  );
};
