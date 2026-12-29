'use client';

import { parse as parseFont, type Font } from 'opentype.js';
import { useEffect, useState } from 'react';

/**
 * Loads bundled static Roboto-Bold.ttf once for client-side opentype.js text-to-path outlining.
 * Falls back to null (standard SVG <text>) if loading fails.
 */
export function useBundledFont(): Font | null {
  const [bundledFont, setBundledFont] = useState<Font | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/fonts/Roboto-Bold.ttf')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load bundled font');
        return res.arrayBuffer();
      })
      .then((buf) => {
        if (!cancelled) {
          setBundledFont(parseFont(buf));
        }
      })
      .catch(() => {
        // Fallback to standard SVG <text> if font fails to load
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return bundledFont;
}
