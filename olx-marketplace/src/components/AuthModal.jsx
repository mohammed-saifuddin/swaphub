import React, { useState } from 'react';
import { LogIn, Sparkles, UserPlus, X } from 'lucide-react';
import { loginUser, registerUser } from '../api/client';

export default function AuthModal({ isOpen, onClose, onAuthSuccess, subtitle }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data =
        mode === 'login'
          ? await loginUser({ email, password })
          : await registerUser({ name, email, phone, password });
      onAuthSuccess(data);
      onClose();
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const data = await loginUser({
        email: 'rohan@swaphub.local',
        password: 'demo1234',
      });
      onAuthSuccess(data);
      onClose();
    } catch (err) {
      setError(err.message || 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Account authentication"
    >
      <div className="modal-card auth-modal">
        <div className="modal-header">
          <h2>
            {mode === 'login' ? <LogIn size={19} /> : <UserPlus size={19} />}
            <span>{mode === 'login' ? 'Sign In to SwapHub' : 'Create Account'}</span>
          </h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            disabled={loading}
            aria-label="Close auth modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body-scroll">
          {subtitle && (
            <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#406367' }}>
              {subtitle}
            </p>
          )}

          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
              }}
            >
              Create Account
            </button>
          </div>

          <form className="sell-form" onSubmit={handleSubmit}>
            {mode === 'register' && (
              <>
                <div className="field">
                  <label htmlFor="auth-name">Full Name *</label>
                  <input
                    id="auth-name"
                    type="text"
                    placeholder="e.g. Arjun Mehta"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="auth-phone">Phone Number (Optional)</label>
                  <input
                    id="auth-phone"
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="field">
              <label htmlFor="auth-email">Email Address *</label>
              <input
                id="auth-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password *</label>
              <input
                id="auth-password"
                type="password"
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && <div className="field-error">{error}</div>}

            <button
              type="submit"
              className="btn-primary"
              style={{ width: '100%', justifyContent: 'center' }}
              disabled={loading}
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>

            <button
              type="button"
              className="btn-secondary"
              style={{
                width: '100%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
              onClick={handleDemoLogin}
              disabled={loading}
            >
              <Sparkles size={15} color="#00796b" />
              <span>Quick Demo Sign In (Rohan Sharma)</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
