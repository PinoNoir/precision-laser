'use client';

import { Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { SampleDxfKind, UploadedPartItem } from '../_hooks/useDxfPartsQueue';

interface DxfIntakePanelProps {
  dxfParts: UploadedPartItem[];
  activePartId: string;
  uploadError: string | null;
  onIngestFiles: (files: FileList | File[]) => void;
  onLoadSample: (kind: SampleDxfKind) => void;
  onSelectPart: (item: UploadedPartItem) => void;
  onRemovePart: (id: string) => void;
}

export default function DxfIntakePanel({
  dxfParts,
  activePartId,
  uploadError,
  onIngestFiles,
  onLoadSample,
  onSelectPart,
  onRemovePart,
}: DxfIntakePanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [showOnboardingGuide, setShowOnboardingGuide] = useState(true);

  return (
    <div
      data-intake-region="dxf-onboarding"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingFile(false);
        onIngestFiles(e.dataTransfer.files);
      }}
      className="space-y-3 rounded-2xl border border-border bg-card p-3.5"
    >
      {showOnboardingGuide && (
        <div
          data-intake-part="guide"
          className="flex items-start justify-between gap-3 rounded-xl border border-primary/35 bg-primary/10 px-3.5 py-2.5"
        >
          <div className="min-w-0">
            <p className="font-heading text-xs font-semibold text-foreground">
              Start with a .DXF part
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Drop an ASCII .dxf file below, then confirm units, map CAD layers, and export a
              LightBurn SVG on the right.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label="Dismiss start guide"
            onClick={() => setShowOnboardingGuide(false)}
            className="shrink-0 text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </Button>
        </div>
      )}

      <div data-intake-part="dropzone" className="space-y-2">
        <input
          ref={fileInputRef}
          type="file"
          accept=".dxf"
          multiple
          onChange={(e) => {
            if (e.target.files) onIngestFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />

        <div
          onClick={() => fileInputRef.current?.click()}
          className={`flex cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed px-3.5 py-3 transition ${
            isDraggingFile
              ? 'border-primary bg-primary/10'
              : 'border-border bg-muted/25 hover:border-foreground/25'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              size="sm"
              variant="default"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
            >
              <Upload className="size-3.5" />
              Choose .DXF File(s)
            </Button>
            <span className="text-xs text-muted-foreground">
              or drag &amp; drop ASCII .dxf anywhere here
            </span>
          </div>
          <span className="font-mono text-[11px] text-muted-foreground">
            ASCII .dxf · 10 MB max
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Try an example:</span>
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => onLoadSample('bracket')}
              className="font-mono text-[11px]"
            >
              GSE Bracket
            </Button>
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => onLoadSample('warning')}
              className="font-mono text-[11px]"
            >
              DFM Warning Test
            </Button>
          </div>
          <span className="text-[11px] text-muted-foreground">
            Commercial / Non-ITAR files only. Do not upload export-controlled defense data.
          </span>
        </div>
      </div>

      {/* Multi-file parts queue strip */}
      <div data-intake-part="queue" className="space-y-2 border-t border-border pt-2.5">
        <div className="flex items-center justify-between">
          <span className="font-heading text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Uploaded parts
          </span>
          <Badge variant="secondary" className="font-mono text-[10px]">
            {dxfParts.length} {dxfParts.length === 1 ? 'file' : 'files'}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {dxfParts.map((item) => {
            const isActive = item.id === activePartId;
            const dimsLabel =
              item.doc.unit === 'in'
                ? `${item.doc.bounds.width.toFixed(2)}" × ${item.doc.bounds.height.toFixed(2)}"`
                : `${item.doc.bounds.width.toFixed(1)} × ${item.doc.bounds.height.toFixed(1)} mm`;

            return (
              <div
                key={item.id}
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 transition ${
                  isActive
                    ? 'border-primary/50 bg-primary/15 text-foreground'
                    : 'border-border bg-muted/25 text-muted-foreground hover:border-foreground/25 hover:text-foreground'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectPart(item)}
                  className="inline-flex items-baseline gap-2 text-left"
                >
                  <span className="font-mono text-xs font-medium text-foreground">
                    {item.doc.filename}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                    {dimsLabel}
                  </span>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  disabled={dxfParts.length <= 1}
                  aria-label={`Remove ${item.doc.filename}`}
                  onClick={() => onRemovePart(item.id)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" />
                </Button>
              </div>
            );
          })}
        </div>
      </div>

      {uploadError && (
        <div className="rounded-md bg-destructive/15 px-2.5 py-1.5 text-xs text-destructive">
          {uploadError}
        </div>
      )}
    </div>
  );
}
