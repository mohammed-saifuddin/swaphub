import React, { useEffect, useState } from 'react';
import {
  Camera,
  Film,
  Heart,
  MapPin,
  MessageSquare,
  Phone,
  Share2,
  ShieldCheck,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import MediaViewer from './MediaViewer';
import { CATEGORIES } from '../data/categories';
import { formatPrice, formatTimeAgo } from '../utils/formatters';

export default function ListingDetailModal({
  listing,
  currency,
  currentUser,
  isFavorited,
  onToggleFavorite,
  onClose,
  onDeleteListing,
  messages,
  onLoadMessages,
  onSendMessage,
  onRequireAuth,
  onNotify,
}) {
  const [chatOpen, setChatOpen] = useState(false);
  const [draftMsg, setDraftMsg] = useState('');
  const [showPhone, setShowPhone] = useState(false);
  const [sendingMsg, setSendingMsg] = useState(false);

  useEffect(() => {
    setChatOpen(false);
    setShowPhone(false);
    setDraftMsg('');
  }, [listing?.id]);

  if (!listing) return null;

  const isOwnAd = Boolean(currentUser && listing.sellerId === currentUser.id);
  const categoryLabel =
    CATEGORIES.find((c) => c.id === listing.category)?.label || listing.category;
  const media = listing.media || [];
  const imageCount = media.filter((m) => m.kind === 'image').length;
  const videoCount = media.filter((m) => m.kind === 'video').length;

  const handleShare = async () => {
    const text = `${listing.title} - ${formatPrice(listing.price, currency)} (${listing.location})`;
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        onNotify('Listing details copied to clipboard!');
        return;
      } catch {
        // Ignore clipboard errors in restricted contexts
      }
    }
    onNotify('Ready to share: ' + listing.title);
  };

  const handleToggleChat = () => {
    if (!currentUser) {
      onRequireAuth('Sign in to chat with the seller or make an offer.');
      return;
    }
    const nextOpen = !chatOpen;
    setChatOpen(nextOpen);
    if (nextOpen) {
      onLoadMessages(listing.id);
    }
  };

  const handleSubmitMessage = async (e) => {
    e.preventDefault();
    const trimmed = draftMsg.trim();
    if (!trimmed || sendingMsg) return;
    setSendingMsg(true);
    try {
      await onSendMessage(listing.id, trimmed);
      setDraftMsg('');
    } finally {
      setSendingMsg(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={listing.title}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h2>
            <span>{listing.title}</span>
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close details"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body-scroll">
          <div className="detail-layout">
            <div>
              <MediaViewer media={media} title={listing.title} />

              <div className="detail-box" style={{ marginTop: 14 }}>
                <h3 className="detail-desc-title">Description</h3>
                <p className="detail-desc-text">{listing.description}</p>
              </div>
            </div>

            <div className="detail-panel">
              <div className="detail-box">
                <div className="detail-price-row">
                  <div className="detail-price">
                    {formatPrice(listing.price, currency)}
                  </div>
                  <div className="detail-actions-row">
                    <button
                      type="button"
                      className="circle-action-btn"
                      onClick={handleShare}
                      title="Copy listing summary"
                    >
                      <Share2 size={17} />
                    </button>
                    <button
                      type="button"
                      className={`circle-action-btn ${isFavorited ? 'favorited' : ''}`}
                      onClick={() => onToggleFavorite(listing.id)}
                      title={isFavorited ? 'Remove from saved' : 'Save ad'}
                    >
                      <Heart size={18} fill={isFavorited ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </div>

                <h3 className="detail-title">{listing.title}</h3>

                <div className="detail-tags">
                  <span className="detail-tag">
                    <Tag size={13} />
                    <span>{categoryLabel}</span>
                  </span>
                  <span className="detail-tag">
                    <ShieldCheck size={13} />
                    <span>Condition: {listing.condition}</span>
                  </span>
                  {imageCount > 0 && (
                    <span className="detail-tag">
                      <Camera size={13} />
                      <span>
                        {imageCount} {imageCount === 1 ? 'Photo' : 'Photos'}
                      </span>
                    </span>
                  )}
                  {videoCount > 0 && (
                    <span
                      className="detail-tag"
                      style={{ background: '#e0f2f1', color: '#004d40' }}
                    >
                      <Film size={13} />
                      <span>
                        {videoCount} {videoCount === 1 ? 'Video' : 'Videos'}
                      </span>
                    </span>
                  )}
                </div>

                <div className="detail-loc-time">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <MapPin size={14} />
                    <span>{listing.location}</span>
                  </span>
                  <span>Posted {formatTimeAgo(listing.createdAt)}</span>
                </div>
              </div>

              <div className="detail-box">
                <div className="seller-header">
                  <div className="seller-avatar">
                    {(listing.sellerName || 'S').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="seller-name">{listing.sellerName}</div>
                    <div className="seller-sub">
                      {isOwnAd ? 'Your published listing' : 'Verified SwapHub member'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <button
                    type="button"
                    className="chat-btn"
                    onClick={handleToggleChat}
                  >
                    <MessageSquare size={17} />
                    <span>
                      {chatOpen ? 'Hide Chat' : 'Chat with Seller / Make Offer'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="btn-secondary"
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 7,
                    }}
                    onClick={() => setShowPhone((prev) => !prev)}
                  >
                    <Phone size={15} />
                    <span>
                      {showPhone
                        ? listing.sellerPhone || '+91 98765 43210'
                        : 'Show Seller Phone Number'}
                    </span>
                  </button>
                </div>

                {chatOpen && (
                  <div className="chat-box">
                    <div className="chat-messages">
                      {messages.length === 0 ? (
                        <div className="chat-bubble seller-reply">
                          No messages yet. Ask about the item or make an offer below!
                        </div>
                      ) : (
                        messages.map((msg) => {
                          const isMine = currentUser && msg.senderId === currentUser.id;
                          return (
                            <div
                              key={msg.id}
                              className={`chat-bubble ${isMine ? '' : 'seller-reply'}`}
                            >
                              <div
                                style={{
                                  fontSize: 11,
                                  fontWeight: 700,
                                  opacity: 0.75,
                                  marginBottom: 2,
                                }}
                              >
                                {isMine ? 'You' : msg.senderName}
                              </div>
                              <div>{msg.text}</div>
                            </div>
                          );
                        })
                      )}
                    </div>
                    <form className="chat-input-row" onSubmit={handleSubmitMessage}>
                      <input
                        type="text"
                        placeholder="Ask about condition or make an offer..."
                        value={draftMsg}
                        onChange={(e) => setDraftMsg(e.target.value)}
                      />
                      <button
                        type="submit"
                        className="chat-send-btn"
                        disabled={sendingMsg}
                      >
                        {sendingMsg ? '...' : 'Send'}
                      </button>
                    </form>
                  </div>
                )}
              </div>

              {isOwnAd && (
                <button
                  type="button"
                  className="delete-ad-btn"
                  onClick={() => onDeleteListing(listing)}
                >
                  <Trash2 size={15} />
                  <span>Delete My Ad</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
