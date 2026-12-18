import React, { useEffect, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, Film, Play } from 'lucide-react';
import { resolveMediaUrl } from '../api/client';
import { formatDuration } from '../utils/formatters';

export default function MediaViewer({ media = [], title = '' }) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [media]);

  useEffect(() => {
    if (media.length <= 1) return undefined;
    const handleKey = (e) => {
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev - 1 + media.length) % media.length);
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev + 1) % media.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [media.length]);

  if (!media.length) {
    return (
      <div className="media-viewer-wrap">
        <div className="media-stage" style={{ color: '#9cb4b7' }}>
          No photos or videos available
        </div>
      </div>
    );
  }

  const safeIndex = Math.min(activeIndex, media.length - 1);
  const current = media[safeIndex];

  return (
    <div className="media-viewer-wrap">
      <div className="media-stage">
        <span className="stage-type-badge">
          {current.kind === 'video' ? (
            <>
              <Film size={13} color="#23e5db" />
              <span>
                VIDEO{current.duration ? ` • ${formatDuration(current.duration)}` : ''}
              </span>
            </>
          ) : (
            <>
              <Camera size={13} />
              <span>PHOTO</span>
            </>
          )}
        </span>

        <span className="stage-counter">
          {safeIndex + 1} / {media.length}
        </span>

        {current.kind === 'video' ? (
          current.url && !current.url.startsWith('sample-synth:') ? (
            <video
              key={current.url}
              src={resolveMediaUrl(current.url)}
              controls
              playsInline
              preload="metadata"
            />
          ) : (
            <div style={{ color: '#cfe7e9', textAlign: 'center', padding: 24 }}>
              <Film size={32} color="#23e5db" style={{ margin: '0 auto 10px' }} />
              <div style={{ fontWeight: 700, fontSize: 15 }}>
                Preparing product walkthrough video...
              </div>
              <div style={{ fontSize: 12.5, color: '#8bb4b8', marginTop: 4 }}>
                This takes just a couple seconds on first visit.
              </div>
            </div>
          )
        ) : (
          <img src={resolveMediaUrl(current.url)} alt={`${title} - ${safeIndex + 1}`} />
        )}

        {media.length > 1 && (
          <>
            <button
              type="button"
              className="stage-nav-btn prev"
              onClick={() =>
                setActiveIndex((prev) => (prev - 1 + media.length) % media.length)
              }
              aria-label="Previous media"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              className="stage-nav-btn next"
              onClick={() => setActiveIndex((prev) => (prev + 1) % media.length)}
              aria-label="Next media"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>

      {media.length > 1 && (
        <div className="thumb-strip">
          {media.map((item, idx) => (
            <button
              key={item.id || idx}
              type="button"
              className={`thumb-item ${idx === safeIndex ? 'active' : ''}`}
              onClick={() => setActiveIndex(idx)}
              aria-label={`View ${item.kind} ${idx + 1}`}
            >
              {item.kind === 'video' ? (
                <>
                  {item.url && !item.url.startsWith('sample-synth:') ? (
                    <video src={resolveMediaUrl(item.url)} muted preload="metadata" />
                  ) : (
                    <div style={{ width: '100%', height: '100%', background: '#0c272b' }} />
                  )}
                  <span className="thumb-video-overlay">
                    <Play size={18} fill="currentColor" />
                  </span>
                </>
              ) : (
                <img src={resolveMediaUrl(item.url)} alt={`Thumbnail ${idx + 1}`} />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
