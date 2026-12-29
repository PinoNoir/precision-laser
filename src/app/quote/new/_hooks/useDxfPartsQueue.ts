'use client';

import { useCallback, useMemo, useState } from 'react';
import {
  SAMPLE_BRACKET_DXF,
  SAMPLE_DFM_WARNING_DXF,
  buildDefaultLayerMapping,
  parseDxfString,
  reinterpretDocumentUnit,
} from '@/lib/laser/dxfParser';
import type {
  LaserOperation,
  LayerMapping,
  NormalizedDocument,
  PhysicalUnit,
} from '@/lib/laser/types';

export interface UploadedPartItem {
  id: string;
  doc: NormalizedDocument;
  layerMapping: LayerMapping;
}

export type SampleDxfKind = 'bracket' | 'warning';

function createInitialDxfPart(): UploadedPartItem {
  const doc = parseDxfString(SAMPLE_BRACKET_DXF, 'ksc_gse_bracket_sample.dxf');
  return {
    id: 'sample_bracket',
    doc,
    layerMapping: buildDefaultLayerMapping(doc.layers),
  };
}

export function useDxfPartsQueue() {
  const [dxfParts, setDxfParts] = useState<UploadedPartItem[]>(() => [createInitialDxfPart()]);
  const [activeDxfId, setActiveDxfId] = useState<string>('sample_bracket');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const activeDxfItem = useMemo(
    () => dxfParts.find((p) => p.id === activeDxfId) ?? dxfParts[0],
    [activeDxfId, dxfParts]
  );

  const ingestFiles = useCallback(
    async (files: FileList | File[], onActivated?: (unit: PhysicalUnit) => void) => {
      setUploadError(null);
      const list = Array.from(files);
      if (list.length === 0) return;

      const added: UploadedPartItem[] = [];
      for (const file of list) {
        if (file.size > 10 * 1024 * 1024) {
          setUploadError(`"${file.name}" exceeds the 10 MB Phase 1 upload limit.`);
          continue;
        }
        if (!file.name.toLowerCase().endsWith('.dxf')) {
          setUploadError(`"${file.name}" is not a .dxf file. Drop ASCII .dxf exports here.`);
          continue;
        }
        try {
          const text = await file.text();
          const doc = parseDxfString(text, file.name);
          added.push({
            id: `dxf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            doc,
            layerMapping: buildDefaultLayerMapping(doc.layers),
          });
        } catch (err) {
          setUploadError(
            `Failed to parse "${file.name}": ${err instanceof Error ? err.message : 'Unknown error'}`
          );
        }
      }

      if (added.length > 0) {
        setDxfParts((prev) => [...prev, ...added]);
        setActiveDxfId(added[0].id);
        onActivated?.(added[0].doc.unit);
      }
    },
    []
  );

  const loadSample = useCallback((kind: SampleDxfKind, onActivated?: () => void) => {
    setUploadError(null);
    const filename =
      kind === 'bracket' ? 'ksc_gse_bracket_sample.dxf' : 'dfm_open_contour_test.dxf';
    const raw = kind === 'bracket' ? SAMPLE_BRACKET_DXF : SAMPLE_DFM_WARNING_DXF;
    const id = `sample_${kind}`;

    setDxfParts((prev) => {
      const existing = prev.find((p) => p.id === id);
      if (existing) return prev;
      const doc = parseDxfString(raw, filename);
      return [...prev, { id, doc, layerMapping: buildDefaultLayerMapping(doc.layers) }];
    });
    setActiveDxfId(id);
    onActivated?.();
  }, []);

  const selectPart = useCallback((item: UploadedPartItem, onSelected?: (unit: PhysicalUnit) => void) => {
    setActiveDxfId(item.id);
    onSelected?.(item.doc.unit);
  }, []);

  const removePart = useCallback(
    (id: string, onFallbackUnit?: (unit: PhysicalUnit) => void) => {
      if (dxfParts.length <= 1) return;
      const remaining = dxfParts.filter((item) => item.id !== id);
      setDxfParts(remaining);
      if (id === activeDxfItem.id && remaining[0]) {
        setActiveDxfId(remaining[0].id);
        onFallbackUnit?.(remaining[0].doc.unit);
      }
    },
    [activeDxfItem.id, dxfParts]
  );

  const reinterpretActiveUnit = useCallback(
    (nextUnit: PhysicalUnit) => {
      setDxfParts((prev) =>
        prev.map((item) =>
          item.id === activeDxfItem.id
            ? { ...item, doc: reinterpretDocumentUnit(item.doc, nextUnit) }
            : item
        )
      );
    },
    [activeDxfItem.id]
  );

  const updateActiveLayerOperation = useCallback(
    (layerName: string, op: LaserOperation) => {
      setDxfParts((prev) =>
        prev.map((item) =>
          item.id === activeDxfItem.id
            ? {
                ...item,
                layerMapping: { ...item.layerMapping, [layerName]: op },
              }
            : item
        )
      );
    },
    [activeDxfItem.id]
  );

  return {
    dxfParts,
    activeDxfItem,
    uploadError,
    ingestFiles,
    loadSample,
    selectPart,
    removePart,
    reinterpretActiveUnit,
    updateActiveLayerOperation,
  };
}
