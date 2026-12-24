import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ImageOff, X } from 'lucide-react';
import type { MemoryRecord } from '../data/contentTypes';
import { useGameStore } from '../state/useGameStore';
import { useUprightImageUrl } from '../utils/photoOrientation';

function GalleryPhotoThumb({
  memory,
  broken,
  onError,
}: {
  memory: MemoryRecord;
  broken: boolean;
  onError: () => void;
}) {
  const src = useUprightImageUrl(memory.imageUrl, memory.rotationDeg ?? 0);
  if (!memory.imageUrl || broken) {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '11px',
          padding: '6px',
          color: '#ffe8b2',
        }}
      >
        {memory.title}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={memory.title}
      referrerPolicy="no-referrer"
      style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 25%', display: 'block' }}
      onError={onError}
    />
  );
}

export function PhotoGalleryModal() {
  const showGallery = useGameStore((s) => s.showGallery);
  const activeGalleryIndex = useGameStore((s) => s.activeGalleryIndex);
  const memories = useGameStore((s) => s.memories);
  const closeGallery = useGameStore((s) => s.closeGallery);
  const openGallery = useGameStore((s) => s.openGallery);

  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});
  const active = memories[activeGalleryIndex] ?? memories[0];
  const activeSrc = useUprightImageUrl(active?.imageUrl, active?.rotationDeg ?? 0);

  useEffect(() => {
    if (!showGallery) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeGallery();
      } else if (e.key === 'ArrowLeft' && memories.length > 1) {
        e.preventDefault();
        openGallery((activeGalleryIndex - 1 + memories.length) % memories.length);
      } else if (e.key === 'ArrowRight' && memories.length > 1) {
        e.preventDefault();
        openGallery((activeGalleryIndex + 1) % memories.length);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeGalleryIndex, closeGallery, memories.length, openGallery, showGallery]);

  if (!showGallery) return null;

  return (
    <div className="modal-backdrop" onClick={closeGallery}>
      <div
        className="modal-card"
        style={{ maxWidth: '840px', padding: '26px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '18px',
          }}
        >
          <div>
            <div style={{ fontSize: '11px', letterSpacing: '0.16em', color: '#f5cd73', textTransform: 'uppercase' }}>
              Memory Gallery Castle · {memories.length} {memories.length === 1 ? 'Photo' : 'Photos'}
            </div>
            <h2 className="font-display" style={{ margin: '2px 0 0', fontSize: '24px' }}>
              Our Memories
            </h2>
          </div>
          <button className="btn-glass" onClick={closeGallery} aria-label="Close gallery">
            <X size={16} />
          </button>
        </div>

        {memories.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '44px 20px',
              borderRadius: '16px',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px dashed rgba(255, 222, 148, 0.35)',
            }}
          >
            <p style={{ fontSize: '16px', color: '#fff3d6', margin: '0 0 8px' }}>
              Castle Photo Frames Are Ready
            </p>
            <p style={{ fontSize: '13px', opacity: 0.74, maxWidth: '460px', margin: '0 auto', lineHeight: 1.6 }}>
              Share your 8–12 real photos and captions right in chat and they will be saved to the database and hung on the Castle walls.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {/* Lightbox Viewer */}
            {active && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '18px',
                  padding: '14px',
                  borderRadius: '16px',
                  background: 'rgba(0, 0, 0, 0.32)',
                  border: '1px solid rgba(255, 222, 148, 0.22)',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    aspectRatio: '4 / 3',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    background: 'linear-gradient(135deg, #162242, #36172a)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {active.imageUrl && !brokenIds[active.id] ? (
                    <img
                      src={activeSrc}
                      alt={active.title}
                      referrerPolicy="no-referrer"
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      onError={() => setBrokenIds((prev) => ({ ...prev, [active.id]: true }))}
                    />
                  ) : (
                    <div style={{ textAlign: 'center', opacity: 0.65, padding: '20px' }}>
                      <ImageOff size={28} style={{ marginBottom: '8px' }} />
                      <div style={{ fontSize: '12px' }}>Photo image loading or missing URL</div>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {active.dateLabel && (
                    <div style={{ fontSize: '11px', letterSpacing: '0.12em', color: '#f5cd73', textTransform: 'uppercase' }}>
                      {active.dateLabel}
                    </div>
                  )}
                  <h3 className="font-display" style={{ margin: 0, fontSize: '20px', color: '#fff6e0' }}>
                    {active.title}
                  </h3>
                  {active.caption && (
                    <p
                      className="font-serif-lyric"
                      style={{
                        fontSize: '18px',
                        lineHeight: 1.55,
                        color: '#e8efff',
                        margin: '4px 0 8px',
                        whiteSpace: 'pre-wrap',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {active.caption}
                    </p>
                  )}

                  {memories.length > 1 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: 'auto' }}>
                      <button
                        className="btn-glass"
                        aria-label="Previous photo"
                        onClick={() =>
                          openGallery((activeGalleryIndex - 1 + memories.length) % memories.length)
                        }
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <span style={{ fontSize: '12px', opacity: 0.75 }}>
                        {activeGalleryIndex + 1} / {memories.length}
                      </span>
                      <button
                        className="btn-glass"
                        aria-label="Next photo"
                        onClick={() => openGallery((activeGalleryIndex + 1) % memories.length)}
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Thumbnail Strip */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
                gap: '10px',
              }}
            >
              {memories.map((m, i) => (
                <button
                  key={m.id}
                  onClick={() => openGallery(i)}
                  style={{
                    padding: 0,
                    borderRadius: '10px',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    background: 'rgba(15, 24, 48, 0.85)',
                    border:
                      i === activeGalleryIndex
                        ? '2px solid #f5cd73'
                        : '1px solid rgba(255, 255, 255, 0.14)',
                    aspectRatio: '4 / 3',
                    position: 'relative',
                  }}
                >
                  <GalleryPhotoThumb
                    memory={m}
                    broken={Boolean(brokenIds[m.id])}
                    onError={() => setBrokenIds((prev) => ({ ...prev, [m.id]: true }))}
                  />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
