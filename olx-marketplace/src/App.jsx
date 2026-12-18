import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, CheckCircle2, Film, Plus, RotateCcw, Sparkles } from 'lucide-react';
import {
  addFavorite,
  createListingWithProgress,
  deleteListing,
  fetchCurrentUser,
  fetchFavorites,
  fetchListings,
  fetchMessages,
  getAuthToken,
  removeFavorite,
  sendMessage,
  setAuthToken,
} from './api/client';
import AuthModal from './components/AuthModal';
import CategoryBar from './components/CategoryBar';
import Header from './components/Header';
import ListingCard from './components/ListingCard';
import ListingDetailModal from './components/ListingDetailModal';
import SellProductModal from './components/SellProductModal';
import { getOrCreateSampleVideo } from './utils/sampleVideoSynthesizer';

export default function App() {
  const [listings, setListings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [currentUser, setCurrentUser] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [chats, setChats] = useState({});

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedLocation, setSelectedLocation] = useState('All Locations');
  const [mediaFilter, setMediaFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [showMyAdsOnly, setShowMyAdsOnly] = useState(false);
  const [currency, setCurrency] = useState('INR');

  const [selectedListingId, setSelectedListingId] = useState(null);
  const [sellModalOpen, setSellModalOpen] = useState(false);
  const [authModalState, setAuthModalState] = useState({
    open: false,
    subtitle: '',
    pendingAction: null,
  });

  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef(null);
  const synthCacheRef = useRef({});

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 3400);
  }, []);

  const requireAuth = useCallback((subtitle, pendingAction = null) => {
    setAuthModalState({ open: true, subtitle, pendingAction });
  }, []);

  // Restore session on mount
  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      if (!getAuthToken()) return;
      try {
        const [{ user }, { listingIds }] = await Promise.all([
          fetchCurrentUser(),
          fetchFavorites(),
        ]);
        if (!cancelled) {
          setCurrentUser(user);
          setFavorites(listingIds || []);
        }
      } catch {
        setAuthToken('');
      }
    }
    restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadListings = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const data = await fetchListings({
        q: searchQuery,
        category: selectedCategory,
        location: selectedLocation,
        mediaType: mediaFilter,
        sort: sortBy,
        favoritesOnly: showFavoritesOnly,
        myAdsOnly: showMyAdsOnly,
      });
      const rows = Array.isArray(data?.listings) ? data.listings : [];

      // Apply any already-synthesized sample walkthrough video URLs immediately
      const patched = rows.map((item) => ({
        ...item,
        media: (item.media || []).map((m) => {
          if (m.url?.startsWith('sample-synth:') && synthCacheRef.current[m.url]) {
            return { ...m, url: synthCacheRef.current[m.url] };
          }
          return m;
        }),
      }));
      setListings(patched);
    } catch (err) {
      setLoadError(
        err.message || 'Could not reach backend server. Make sure olx-backend is running.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [
    searchQuery,
    selectedCategory,
    selectedLocation,
    mediaFilter,
    sortBy,
    showFavoritesOnly,
    showMyAdsOnly,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadListings();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadListings]);

  // Synthesize sample walkthrough videos for seeded demo entries marked with sample-synth:
  useEffect(() => {
    let cancelled = false;
    async function synthesizeDemoVideos() {
      for (const listing of listings) {
        for (const item of listing.media || []) {
          if (item.kind === 'video' && item.url?.startsWith('sample-synth:')) {
            const synthKey = item.url;
            if (synthCacheRef.current[synthKey]) continue;

            const imageSrc = synthKey.slice('sample-synth:'.length);
            const result = await getOrCreateSampleVideo({
              storageId: `sample-video-db-${listing.id}-${item.id}`,
              imageSrc,
              title: listing.title,
              subtitle: `${listing.condition} • ${listing.location}`,
              durationSeconds: item.duration || 3,
            });

            if (cancelled || !result?.url) continue;
            synthCacheRef.current[synthKey] = result.url;

            setListings((prev) =>
              prev.map((l) =>
                l.id !== listing.id
                  ? l
                  : {
                      ...l,
                      media: l.media.map((m) =>
                        m.id === item.id
                          ? { ...m, url: result.url, duration: result.duration }
                          : m
                      ),
                    }
              )
            );
          }
        }
      }
    }
    synthesizeDemoVideos();
    return () => {
      cancelled = true;
    };
  }, [listings]);

  const selectedListing = useMemo(
    () => listings.find((l) => l.id === selectedListingId) || null,
    [listings, selectedListingId]
  );

  const myAdsCount = useMemo(() => {
    if (!currentUser) return 0;
    return listings.filter((l) => l.sellerId === currentUser.id).length;
  }, [listings, currentUser]);

  const handleAuthSuccess = async ({ token, user }) => {
    setAuthToken(token);
    setCurrentUser(user);
    try {
      const { listingIds } = await fetchFavorites();
      setFavorites(listingIds || []);
    } catch {
      setFavorites([]);
    }
    showToast(`Welcome, ${user.name}!`);

    const pending = authModalState.pendingAction;
    if (pending === 'sell') {
      setSellModalOpen(true);
    } else if (pending === 'favorites') {
      setShowFavoritesOnly(true);
      setShowMyAdsOnly(false);
    } else if (pending === 'myAds') {
      setShowMyAdsOnly(true);
      setShowFavoritesOnly(false);
    }
  };

  const handleLogout = () => {
    setAuthToken('');
    setCurrentUser(null);
    setFavorites([]);
    setChats({});
    setShowFavoritesOnly(false);
    setShowMyAdsOnly(false);
    showToast('Signed out.');
  };

  const handleOpenSell = () => {
    if (!currentUser) {
      requireAuth('Sign in or create a free account to post your ad.', 'sell');
      return;
    }
    setSellModalOpen(true);
  };

  const handleToggleFavorite = async (id) => {
    if (!currentUser) {
      requireAuth('Sign in to save your favorite listings.');
      return;
    }
    const exists = favorites.includes(id);
    try {
      if (exists) {
        await removeFavorite(id);
        setFavorites((prev) => prev.filter((x) => x !== id));
        showToast('Removed from Saved ads');
      } else {
        await addFavorite(id);
        setFavorites((prev) => [...prev, id]);
        showToast('Saved to your favorites!');
      }
    } catch (err) {
      showToast(err.message || 'Could not update favorite.');
    }
  };

  const handlePublishListing = async (formDataObj, onProgress) => {
    const payload = new FormData();
    payload.append('title', formDataObj.title);
    payload.append('category', formDataObj.category);
    payload.append('condition', formDataObj.condition);
    payload.append('price', String(formDataObj.price));
    payload.append('location', formDataObj.location);
    payload.append('description', formDataObj.description);

    const durations = formDataObj.mediaFiles.map((item) => item.duration ?? null);
    payload.append('durations', JSON.stringify(durations));

    for (const item of formDataObj.mediaFiles) {
      payload.append('media', item.file);
    }

    const { listing } = await createListingWithProgress(payload, onProgress);
    setListings((prev) => [listing, ...prev]);
    setSelectedCategory('all');
    setShowFavoritesOnly(false);
    setShowMyAdsOnly(false);
    showToast('Your ad and uploaded media are saved on the server!');
  };

  const handleDeleteListing = async (listing) => {
    try {
      await deleteListing(listing.id);
      setListings((prev) => prev.filter((item) => item.id !== listing.id));
      setFavorites((prev) => prev.filter((id) => id !== listing.id));
      if (selectedListingId === listing.id) setSelectedListingId(null);
      showToast('Your ad and uploaded files have been deleted.');
    } catch (err) {
      showToast(err.message || 'Failed to delete listing.');
    }
  };

  const handleLoadMessages = async (listingId) => {
    try {
      const { messages } = await fetchMessages(listingId);
      setChats((prev) => ({ ...prev, [listingId]: messages }));
    } catch (err) {
      showToast(err.message || 'Could not load chat messages.');
    }
  };

  const handleSendMessage = async (listingId, text) => {
    try {
      const { message } = await sendMessage(listingId, text);
      setChats((prev) => ({
        ...prev,
        [listingId]: [...(prev[listingId] || []), message],
      }));
    } catch (err) {
      showToast(err.message || 'Failed to send message.');
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedLocation('All Locations');
    setMediaFilter('all');
    setSortBy('newest');
    setShowFavoritesOnly(false);
    setShowMyAdsOnly(false);
  };

  return (
    <div>
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedLocation={selectedLocation}
        onLocationChange={setSelectedLocation}
        favoritesCount={favorites.length}
        showFavoritesOnly={showFavoritesOnly}
        onToggleFavoritesOnly={() => {
          if (!currentUser) {
            requireAuth('Sign in to view your saved listings.', 'favorites');
            return;
          }
          setShowFavoritesOnly((prev) => !prev);
          setShowMyAdsOnly(false);
        }}
        myAdsCount={myAdsCount}
        showMyAdsOnly={showMyAdsOnly}
        onToggleMyAdsOnly={() => {
          if (!currentUser) {
            requireAuth('Sign in to view ads you have posted.', 'myAds');
            return;
          }
          setShowMyAdsOnly((prev) => !prev);
          setShowFavoritesOnly(false);
        }}
        currency={currency}
        onToggleCurrency={() =>
          setCurrency((prev) => (prev === 'INR' ? 'USD' : 'INR'))
        }
        currentUser={currentUser}
        onOpenAuth={() => requireAuth('Sign in to post ads, save items, and chat.')}
        onLogout={handleLogout}
        onOpenSell={handleOpenSell}
        onResetFilters={handleResetFilters}
      />

      <CategoryBar
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
      />

      <main className="main-content">
        <section className="hero-banner">
          <div className="hero-copy">
            <h1>Buy &amp; Sell Nearby with Photos &amp; Video Walkthroughs</h1>
            <p>
              Inspect real product photos and playable walkthrough videos before
              you buy, or list your own items in seconds by uploading images and
              videos.
            </p>
          </div>
          <div className="hero-actions">
            <button
              type="button"
              className="hero-btn-primary"
              onClick={handleOpenSell}
            >
              <Plus size={18} strokeWidth={2.8} />
              <span>Sell Your Product</span>
            </button>
            <button
              type="button"
              className="hero-btn-secondary"
              onClick={() =>
                setMediaFilter((prev) => (prev === 'video' ? 'all' : 'video'))
              }
            >
              <Film size={16} />
              <span>
                {mediaFilter === 'video' ? 'Show All Media' : 'Watch Video Ads'}
              </span>
            </button>
          </div>
        </section>

        <div className="toolbar">
          <div className="toolbar-left">
            <h2 className="section-heading">
              {showMyAdsOnly
                ? 'My Posted Ads'
                : showFavoritesOnly
                  ? 'Saved Ads'
                  : 'Fresh Recommendations'}
            </h2>
            <span className="results-count">
              {listings.length} {listings.length === 1 ? 'listing' : 'listings'}
            </span>
          </div>

          <div className="toolbar-right">
            <div className="media-filter-group" role="group" aria-label="Filter by media type">
              <button
                type="button"
                className={`media-filter-btn ${mediaFilter === 'all' ? 'active' : ''}`}
                onClick={() => setMediaFilter('all')}
              >
                <Sparkles size={14} />
                <span>All</span>
              </button>
              <button
                type="button"
                className={`media-filter-btn ${mediaFilter === 'video' ? 'active' : ''}`}
                onClick={() => setMediaFilter('video')}
              >
                <Film size={14} />
                <span>With Video</span>
              </button>
              <button
                type="button"
                className={`media-filter-btn ${mediaFilter === 'image' ? 'active' : ''}`}
                onClick={() => setMediaFilter('image')}
              >
                <Camera size={14} />
                <span>Photos</span>
              </button>
            </div>

            <select
              className="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort listings"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {loadError ? (
          <div className="empty-state">
            <h3>Backend Connection Issue</h3>
            <p>{loadError}</p>
            <button type="button" className="btn-primary" onClick={loadListings}>
              <RotateCcw size={16} />
              <span>Retry</span>
            </button>
          </div>
        ) : isLoading ? (
          <div className="empty-state">
            <h3>Loading marketplace listings...</h3>
          </div>
        ) : listings.length === 0 ? (
          <div className="empty-state">
            <h3>No matching listings found</h3>
            <p>
              Try clearing your search or filters, or post your own product with
              photos and videos.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleResetFilters}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <RotateCcw size={15} />
                <span>Reset Filters</span>
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={handleOpenSell}
              >
                <Plus size={16} />
                <span>Sell a Product</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="listings-grid">
            {listings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                currency={currency}
                isOwnAd={Boolean(currentUser && listing.sellerId === currentUser.id)}
                isFavorited={favorites.includes(listing.id)}
                onToggleFavorite={handleToggleFavorite}
                onSelect={(item) => setSelectedListingId(item.id)}
              />
            ))}
          </div>
        )}
      </main>

      <ListingDetailModal
        listing={selectedListing}
        currency={currency}
        currentUser={currentUser}
        isFavorited={
          selectedListing ? favorites.includes(selectedListing.id) : false
        }
        onToggleFavorite={handleToggleFavorite}
        onClose={() => setSelectedListingId(null)}
        onDeleteListing={handleDeleteListing}
        messages={selectedListing ? chats[selectedListing.id] || [] : []}
        onLoadMessages={handleLoadMessages}
        onSendMessage={handleSendMessage}
        onRequireAuth={requireAuth}
        onNotify={showToast}
      />

      <SellProductModal
        isOpen={sellModalOpen}
        onClose={() => setSellModalOpen(false)}
        onPublish={handlePublishListing}
        currency={currency}
        currentUser={currentUser}
      />

      <AuthModal
        isOpen={authModalState.open}
        subtitle={authModalState.subtitle}
        onClose={() =>
          setAuthModalState({ open: false, subtitle: '', pendingAction: null })
        }
        onAuthSuccess={handleAuthSuccess}
      />

      {toastMsg && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircle2 size={18} color="#23e5db" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
