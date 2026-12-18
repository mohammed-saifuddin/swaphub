import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Film,
  ImagePlus,
  Star,
  Trash2,
  UploadCloud,
  UserCheck,
  Video,
  X,
} from 'lucide-react';
import { CATEGORIES, CONDITIONS, LOCATIONS } from '../data/categories';
import {
  formatDuration,
  formatFileSize,
  readVideoDuration,
} from '../utils/formatters';

const MAX_MEDIA_ITEMS = 8;
const MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024;
const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;

export default function SellProductModal({
  isOpen,
  onClose,
  onPublish,
  currency,
  currentUser,
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('electronics');
  const [condition, setCondition] = useState('Like New');
  const [price, setPrice] = useState('');
  const [location, setLocation] = useState('Bengaluru, KA');
  const [description, setDescription] = useState('');
  const [mediaFiles, setMediaFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const mediaFilesRef = useRef([]);
  mediaFilesRef.current = mediaFiles;

  useEffect(() => {
    return () => {
      mediaFilesRef.current.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, []);

  if (!isOpen) return null;

  const sellCategories = CATEGORIES.filter((c) => c.id !== 'all');
  const sellLocations = LOCATIONS.filter((l) => l !== 'All Locations');

  const processIncomingFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const nextErrors = { ...errors };
    delete nextErrors.media;

    const remainingSlots = MAX_MEDIA_ITEMS - mediaFiles.length;
    if (remainingSlots <= 0) {
      setErrors({
        ...nextErrors,
        media: `Maximum ${MAX_MEDIA_ITEMS} images/videos allowed per ad.`,
      });
      return;
    }

    const accepted = [];
    for (const file of files.slice(0, remainingSlots)) {
      const isImage = file.type.startsWith('image/');
      const isVideo = file.type.startsWith('video/');

      if (!isImage && !isVideo) {
        nextErrors.media =
          'Only image (JPG, PNG, WebP) and video (MP4, WebM, MOV) files are supported.';
        continue;
      }

      if (isVideo && file.size > MAX_VIDEO_SIZE_BYTES) {
        nextErrors.media = `${file.name} exceeds 100 MB video size limit.`;
        continue;
      }

      if (isImage && file.size > MAX_IMAGE_SIZE_BYTES) {
        nextErrors.media = `${file.name} exceeds 10 MB image size limit.`;
        continue;
      }

      const previewUrl = URL.createObjectURL(file);
      const duration = isVideo ? await readVideoDuration(file) : null;

      accepted.push({
        id: `upload-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        kind: isVideo ? 'video' : 'image',
        name: file.name,
        size: file.size,
        duration,
        previewUrl,
      });
    }

    setErrors(nextErrors);
    if (accepted.length) {
      setMediaFiles((prev) => [...prev, ...accepted]);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    processIncomingFiles(e.dataTransfer.files);
  };

  const handleRemoveMedia = (id) => {
    setMediaFiles((prev) => {
      const target = prev.find((m) => m.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((m) => m.id !== id);
    });
  };

  const handleSetCover = (id) => {
    setMediaFiles((prev) => {
      const idx = prev.findIndex((m) => m.id === id);
      if (idx <= 0) return prev;
      const copy = [...prev];
      const [picked] = copy.splice(idx, 1);
      copy.unshift(picked);
      return copy;
    });
  };

  const validate = () => {
    const next = {};
    if (!title.trim() || title.trim().length < 4) {
      next.title = 'Enter a product title (at least 4 characters).';
    }
    const numericPrice = Number(price);
    if (!price || Number.isNaN(numericPrice) || numericPrice <= 0) {
      next.price = 'Enter a valid positive price.';
    }
    if (!description.trim() || description.trim().length < 10) {
      next.description = 'Add a short description (at least 10 characters).';
    }
    if (mediaFiles.length === 0) {
      next.media = 'Please upload at least 1 photo or video of your product.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    setUploadProgress(0);
    try {
      await onPublish(
        {
          title: title.trim(),
          category,
          condition,
          price: Number(price),
          location,
          description: description.trim(),
          mediaFiles,
        },
        setUploadProgress
      );
      mediaFiles.forEach((m) => {
        if (m.previewUrl) URL.revokeObjectURL(m.previewUrl);
      });
      setMediaFiles([]);
      setTitle('');
      setPrice('');
      setDescription('');
      setErrors({});
      setUploadProgress(0);
      onClose();
    } catch (err) {
      setErrors({
        submit: err?.message || 'Could not publish listing. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const photoCount = mediaFiles.filter((m) => m.kind === 'image').length;
  const videoCount = mediaFiles.filter((m) => m.kind === 'video').length;

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Sell a product"
    >
      <div className="modal-card sell-modal">
        <div className="modal-header">
          <h2>
            <UploadCloud size={20} color="#002f34" />
            <span>Post Your Ad — Sell with Photos &amp; Videos</span>
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close sell modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body-scroll">
          <form className="sell-form" onSubmit={handleSubmit}>
            <div className="form-section">
              <h3 className="form-section-title">
                <Camera size={16} />
                <span>
                  1. Upload Product Photos &amp; Videos ({mediaFiles.length}/
                  {MAX_MEDIA_ITEMS})
                </span>
              </h3>

              <div
                className={`upload-dropzone ${isDragging ? 'dragging' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
              >
                <div className="upload-dropzone-icons">
                  <ImagePlus size={28} />
                  <Video size={28} />
                </div>
                <h4>Drag &amp; drop product images or videos here</h4>
                <p>
                  Supports JPG, PNG, WebP images and MP4, WebM, MOV videos. Uploaded
                  files are saved to the server and streamable by all buyers.
                </p>

                <div className="upload-btn-row">
                  <button
                    type="button"
                    className="upload-trigger-btn primary"
                    onClick={() => imageInputRef.current?.click()}
                  >
                    <ImagePlus size={15} />
                    <span>Upload Photos</span>
                  </button>
                  <button
                    type="button"
                    className="upload-trigger-btn"
                    onClick={() => videoInputRef.current?.click()}
                  >
                    <Film size={15} />
                    <span>Upload Video</span>
                  </button>
                </div>

                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => {
                    processIncomingFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  multiple
                  hidden
                  onChange={(e) => {
                    processIncomingFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
              </div>

              {errors.media && (
                <div className="field-error" style={{ marginTop: 8 }}>
                  {errors.media}
                </div>
              )}

              {mediaFiles.length > 0 && (
                <>
                  <div
                    style={{
                      marginTop: 10,
                      fontSize: 12.5,
                      color: '#406367',
                      fontWeight: 600,
                    }}
                  >
                    Selected: {photoCount} {photoCount === 1 ? 'photo' : 'photos'},{' '}
                    {videoCount} {videoCount === 1 ? 'video' : 'videos'}. Click
                    &ldquo;Cover&rdquo; to set the main thumbnail.
                  </div>
                  <div className="uploaded-preview-grid">
                    {mediaFiles.map((item, index) => (
                      <div
                        key={item.id}
                        className={`preview-tile ${index === 0 ? 'is-cover' : ''}`}
                      >
                        <div className="preview-media-wrap">
                          {item.kind === 'video' ? (
                            <video
                              src={item.previewUrl}
                              controls
                              muted
                              playsInline
                              preload="metadata"
                            />
                          ) : (
                            <img src={item.previewUrl} alt={item.name} />
                          )}

                          <button
                            type="button"
                            className={`preview-cover-btn ${index === 0 ? 'active' : ''}`}
                            onClick={() => handleSetCover(item.id)}
                          >
                            {index === 0 ? (
                              <span
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 3,
                                }}
                              >
                                <Star size={10} fill="currentColor" /> Cover
                              </span>
                            ) : (
                              'Set Cover'
                            )}
                          </button>

                          <button
                            type="button"
                            className="preview-remove-btn"
                            onClick={() => handleRemoveMedia(item.id)}
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                        <div className="preview-tile-meta">
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontWeight: 700,
                            }}
                          >
                            {item.kind === 'video' ? (
                              <>
                                <Film size={12} />
                                <span>
                                  {item.duration
                                    ? formatDuration(item.duration)
                                    : 'Video'}
                                </span>
                              </>
                            ) : (
                              <>
                                <Camera size={12} />
                                <span>Photo</span>
                              </>
                            )}
                          </span>
                          <span>{formatFileSize(item.size)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="form-section">
              <h3 className="form-section-title">2. Product Details &amp; Pricing</h3>
              <div className="form-grid">
                <div className="field full">
                  <label htmlFor="sell-title">Ad Title *</label>
                  <input
                    id="sell-title"
                    type="text"
                    placeholder="e.g. Apple MacBook Pro 14 M3 / Royal Enfield Classic 350"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={90}
                  />
                  {errors.title && <span className="field-error">{errors.title}</span>}
                </div>

                <div className="field">
                  <label htmlFor="sell-category">Category *</label>
                  <select
                    id="sell-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {sellCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="sell-condition">Condition *</label>
                  <select
                    id="sell-condition"
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                  >
                    {CONDITIONS.map((cond) => (
                      <option key={cond} value={cond}>
                        {cond}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="sell-price">
                    Price ({currency === 'USD' ? '$' : '₹'}) *
                  </label>
                  <input
                    id="sell-price"
                    type="number"
                    min="1"
                    placeholder={currency === 'USD' ? '450' : '25000'}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                  {errors.price && <span className="field-error">{errors.price}</span>}
                </div>

                <div className="field">
                  <label htmlFor="sell-location">Location *</label>
                  <select
                    id="sell-location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  >
                    {sellLocations.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field full">
                  <label htmlFor="sell-description">Description *</label>
                  <textarea
                    id="sell-description"
                    rows={3}
                    placeholder="Describe key features, age, accessories included, and reason for selling..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                  {errors.description && (
                    <span className="field-error">{errors.description}</span>
                  )}
                </div>
              </div>
            </div>

            {currentUser && (
              <div className="posting-as-banner">
                <UserCheck size={16} color="#00695c" />
                <span>
                  Posting as <strong>{currentUser.name}</strong> ({currentUser.email})
                </span>
              </div>
            )}

            {isSubmitting && (
              <div className="upload-progress-wrap">
                <div className="upload-progress-label">
                  <span>Uploading media to server...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="upload-progress-track">
                  <div
                    className="upload-progress-bar"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {errors.submit && <div className="field-error">{errors.submit}</div>}

            <div className="form-submit-row">
              <button
                type="button"
                className="btn-secondary"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={isSubmitting}>
                <CheckCircle2 size={17} />
                <span>
                  {isSubmitting ? `Uploading (${uploadProgress}%)...` : 'Post Ad Now'}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
