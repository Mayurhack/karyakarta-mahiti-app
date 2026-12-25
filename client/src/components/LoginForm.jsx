import React, { useState } from 'react';
import { LogIn, Eye, EyeOff, ShieldCheck, User, Home } from 'lucide-react';
import { getTranslator } from '../constants/i18n.js';
import LanguageToggle from './LanguageToggle.jsx';

export default function LoginForm({
  lang,
  onLangChange,
  onLogin,
  demoMode,
  firebaseReady,
  loading,
  error,
  onCancel
}) {
  const t = getTranslator(lang);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    onLogin(email.trim(), password);
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <div className="login-page">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">ॐ</div>
            <div>
              <h1 className="brand-title">स्वयंसेवक</h1>
              <p className="brand-subtitle">अकोटा भाग</p>
            </div>
          </div>
          <div className="topbar-actions">
            <LanguageToggle lang={lang} onChange={onLangChange} />
            {onCancel && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel}>
                <Home size={15} />
                {t('homeBtn')}
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => document.getElementById('login-email')?.focus()}
            >
              <LogIn size={15} />
              {t('loginBtn')}
            </button>
          </div>
        </div>
      </header>

      <div className="login-card" id="login-form">
        <div className="login-header">
          <div className="login-logo">{lang === 'en' ? 'K' : 'કા'}</div>
          <h1 style={{ margin: '0 0 6px', fontSize: '1.4rem' }}>
            {t('portalTitle')}
          </h1>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {t('loginSubtitle')}
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {!demoMode && !firebaseReady && (
          <div className="alert alert-error">{t('firebaseClientMissing')}</div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 14 }}>
            <label className="field-label" htmlFor="login-email">
              {t('emailLabel')}
            </label>
            <input
              id="login-email"
              type="email"
              className="input"
              placeholder={t('emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div style={{ marginBottom: 18 }}>
            <label className="field-label" htmlFor="login-password">
              {t('passwordLabel')}
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="input"
                style={{ paddingRight: 42 }}
                placeholder={t('passwordPlaceholder')}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? t('hidePassword') : t('showPassword')}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'var(--primary)',
                  color: '#fff',
                  borderRadius: 6,
                  cursor: 'pointer',
                  padding: 4
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '11px 16px' }}
            disabled={loading}
          >
            <LogIn size={18} />
            {loading ? t('loggingIn') : t('loginBtn')}
          </button>
        </form>

        {demoMode && (
          <div className="demo-credentials">
            <div style={{ fontWeight: 700, marginBottom: 4 }}>{t('demoTitle')}</div>
            <div>{t('demoAdminLine')}</div>
            <div>{t('demoUserLine')}</div>
            <div className="demo-btn-row">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemo('admin@sangh.local', 'Admin@123')}
              >
                <ShieldCheck size={15} />
                {t('fillAdminDemo')}
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemo('user@sangh.local', 'User@123')}
              >
                <User size={15} />
                {t('fillUserDemo')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
