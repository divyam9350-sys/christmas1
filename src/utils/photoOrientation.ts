import { useEffect, useState } from 'react';

const rotatedCache = new Map<string, string>();
const inFlight = new Map<string, Promise<string>>();

/**
 * Generates a cached upright blob URL for a photo that was saved sideways (e.g. -90 deg).
 * Returns the original URL immediately if no rotation is needed.
 */
export function getUprightImageUrl(url: string, rotationDeg = 0): Promise<string> {
  if (!url || !rotationDeg) return Promise.resolve(url);

  const key = `${url}::${rotationDeg}`;
  const cached = rotatedCache.get(key);
  if (cached) return Promise.resolve(cached);

  const pending = inFlight.get(key);
  if (pending) return pending;

  const task = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const rad = (rotationDeg * Math.PI) / 180;
        const swap = Math.abs(rotationDeg % 180) === 90;
        const canvas = document.createElement('canvas');
        canvas.width = swap ? img.naturalHeight : img.naturalWidth;
        canvas.height = swap ? img.naturalWidth : img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(url);
          return;
        }
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(rad);
        ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(url);
              return;
            }
            const outUrl = URL.createObjectURL(blob);
            rotatedCache.set(key, outUrl);
            resolve(outUrl);
          },
          'image/jpeg',
          0.92,
        );
      } catch {
        resolve(url);
      }
    };
    img.onerror = () => resolve(url);
    img.src = url;
  }).finally(() => {
    inFlight.delete(key);
  });

  inFlight.set(key, task);
  return task;
}

export function useUprightImageUrl(url?: string, rotationDeg = 0): string {
  const cleanUrl = url?.trim() ?? '';
  const [resolved, setResolved] = useState<string>(cleanUrl);

  useEffect(() => {
    if (!cleanUrl || !rotationDeg) {
      setResolved(cleanUrl);
      return;
    }
    let cancelled = false;
    getUprightImageUrl(cleanUrl, rotationDeg).then((out) => {
      if (!cancelled) setResolved(out);
    });
    return () => {
      cancelled = true;
    };
  }, [cleanUrl, rotationDeg]);

  return resolved;
}
