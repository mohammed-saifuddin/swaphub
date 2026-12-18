import React from 'react';
import {
  MapPin,
  Search,
  X,
  Heart,
  Plus,
  Package,
  IndianRupee,
  DollarSign,
  LogIn,
  LogOut,
  User,
} from 'lucide-react';
import { LOCATIONS } from '../data/categories';

export default function Header({
  searchQuery,
  onSearchChange,
  selectedLocation,
  onLocationChange,
  favoritesCount,
  showFavoritesOnly,
  onToggleFavoritesOnly,
  myAdsCount,
  showMyAdsOnly,
  onToggleMyAdsOnly,
  currency,
  onToggleCurrency,
  currentUser,
  onOpenAuth,
  onLogout,
  onOpenSell,
  onResetFilters,
}) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <button
          type="button"
          className="brand-logo"
          onClick={onResetFilters}
          title="Back to all listings"
        >
          <span className="brand-mark">SH</span>
          <span className="brand-text">
            <span className="brand-name">SwapHub</span>
            <span className="brand-tag">OLX-Style Marketplace</span>
          </span>
        </button>

        <div className="location-box">
          <MapPin size={18} color="#002f34" />
          <select
            aria-label="Filter by location"
            value={selectedLocation}
            onChange={(e) => onLocationChange(e.target.value)}
          >
            {LOCATIONS.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <form
          className="search-box"
          onSubmit={(e) => e.preventDefault()}
          role="search"
        >
          <input
            type="text"
            placeholder="Find Cars, Mobile Phones, Cameras, Videos and more..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search products"
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <X size={16} />
            </button>
          )}
          <button type="submit" className="search-submit-btn" aria-label="Search">
            <Search size={18} />
          </button>
        </form>

        <div className="header-actions">
          <button
            type="button"
            className="icon-pill-btn"
            onClick={onToggleCurrency}
            title="Switch display currency"
          >
            {currency === 'INR' ? <IndianRupee size={15} /> : <DollarSign size={15} />}
            <span>{currency}</span>
          </button>

          <button
            type="button"
            className={`icon-pill-btn ${showMyAdsOnly ? 'active' : ''}`}
            onClick={onToggleMyAdsOnly}
            title="View ads you posted"
          >
            <Package size={16} />
            <span>My Ads</span>
            {myAdsCount > 0 && <span className="badge-count">{myAdsCount}</span>}
          </button>

          <button
            type="button"
            className={`icon-pill-btn ${showFavoritesOnly ? 'active' : ''}`}
            onClick={onToggleFavoritesOnly}
            title="View saved ads"
          >
            <Heart size={16} fill={showFavoritesOnly ? 'currentColor' : 'none'} />
            <span>Saved</span>
            {favoritesCount > 0 && (
              <span className="badge-count">{favoritesCount}</span>
            )}
          </button>

          {currentUser ? (
            <div className="user-pill">
              <User size={15} />
              <span className="user-pill-name">{currentUser.name.split(' ')[0]}</span>
              <button
                type="button"
                className="user-logout-btn"
                onClick={onLogout}
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="icon-pill-btn"
              onClick={onOpenAuth}
              title="Sign in or create an account"
            >
              <LogIn size={16} />
              <span>Login</span>
            </button>
          )}

          <div className="sell-cta-wrap">
            <button type="button" className="sell-cta-btn" onClick={onOpenSell}>
              <Plus size={18} strokeWidth={2.8} />
              <span>SELL</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
