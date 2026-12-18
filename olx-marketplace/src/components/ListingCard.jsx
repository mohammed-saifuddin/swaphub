import React, { useRef } from 'react';
import { Camera, Film, Heart, MapPin, Play } from 'lucide-react';
import { resolveMediaUrl } from '../api/client';
import { formatDuration, formatPrice, formatTimeAgo } from '../utils/formatters';

export default function ListingCard({
  listing,
  currency,
  isOwnAd,
  isFavorited,
  onToggleFavorite,
  onSelect,
}) {
  const videoRef = useRef(null);
  const media = listing.media || [];
  const cover = media[0];
  const imageCount = media.filter((m) => m.kind === 'image').length;
  const videoCount = media.filter((m) => m.kind === 'video').length;
  const firstVideo = media.find((m) => m.kind === 'video');

  const handleMouseEnter = () => {
    if (cover?.kind === 'video' && videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  };

  const handleMouseLeave = () => {
    if (cover?.kind === 'video' && videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  };

  return (
    <article
      className={`listing-card ${listing.featured ? 'featured' : ''}`}
      onClick={() => onSelect(listing)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="card-media-box">
        {cover ? (
          cover.kind === 'video' ? (
            <video
              ref={videoRef}
              src={resolveMediaUrl(cover.url)}
              muted
              loop
              playsInline
              preload="metadata"
            />
          ) : (
            <img src={resolveMediaUrl(cover.url)} alt={listing.title} loading="lazy" />
          )
        ) : null}

        {isOwnAd ? (
          <span className="card-own-tag">Your Ad</span>
        ) : listing.featured ? (
          <span className="card-featured-tag">Featured</span>
        ) : null}

        <button
          type="button"
          className={`card-fav-btn ${isFavorited ? 'favorited' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(listing.id);
          }}
          aria-label={isFavorited ? 'Remove from saved' : 'Save listing'}
          title={isFavorited ? 'Remove from saved' : 'Save listing'}
        >
          <Heart size={17} fill={isFavorited ? 'currentColor' : 'none'} />
        </button>

        <div className="card-media-badges">
          <div style={{ display: 'flex', gap: 5 }}>
            {imageCount > 0 && (
              <span className="media-pill">
                <Camera size={12} />
                <span>{imageCount}</span>
              </span>
            )}
            {videoCount > 0 && (
              <span className="media-pill video-pill">
                <Film size={12} />
                <span>
                  {videoCount > 1
                    ? `${videoCount} Videos`
                    : firstVideo?.duration
                      ? `Video ${formatDuration(firstVideo.duration)}`
                      : 'Video'}
                </span>
              </span>
            )}
          </div>

          {cover?.kind === 'video' && (
            <span className="media-pill video-pill">
              <Play size={11} fill="currentColor" />
            </span>
          )}
        </div>
      </div>

      <div className="card-body">
        <div className="card-price">{formatPrice(listing.price, currency)}</div>
        <h3 className="card-title">{listing.title}</h3>
        <div className="card-meta-row">
          <span className="condition-pill">{listing.condition}</span>
          {videoCount > 0 && (
            <span className="condition-pill" style={{ color: '#00695c', background: '#e0f2f1' }}>
              Video Walkthrough
            </span>
          )}
        </div>
        <div className="card-footer">
          <span className="card-location">
            <MapPin size={12} />
            <span>{listing.location}</span>
          </span>
          <span>{formatTimeAgo(listing.createdAt)}</span>
        </div>
      </div>
    </article>
  );
}
