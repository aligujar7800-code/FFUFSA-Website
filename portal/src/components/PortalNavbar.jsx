import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function PortalNavbar() {
  const { user, loading: authLoading, logout } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="portal-nav">
      <div className="portal-shell portal-nav__inner">
        <a href="/" aria-label="FFUFSA Home" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img src="/images/logo.png" alt="FFUFSA" style={{ height: 42, width: 'auto' }} />
        </a>

        <nav className="portal-nav__links" aria-label="Portal Navigation">
          <a href="/">Home</a>
          <a href="/work">Work</a>
          <a href="/services">Services</a>
          <Link to="/products" className={location.pathname.startsWith('/products') ? 'is-active' : ''}>
            Products
          </Link>
          {user && (
            <Link to="/dashboard" className={location.pathname === '/dashboard' ? 'is-active' : ''}>
              Dashboard
            </Link>
          )}
          <a href="/about">About</a>
          <a href="/contact">Contact</a>
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {user ? (
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="portal-btn"
                onClick={() => setMenuOpen((o) => !o)}
                style={{ padding: '8px 14px' }}
              >
                <span
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: '#ffffff',
                    color: '#040508',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  {(user.fullName || user.email || 'U').charAt(0).toUpperCase()}
                </span>
                <span>{user.fullName?.split(' ')[0] || 'Account'}</span>
              </button>

              {menuOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 10px)',
                    right: 0,
                    width: 240,
                    background: '#0c0e14',
                    border: '1px solid rgba(255,255,255,0.16)',
                    borderRadius: 16,
                    padding: 14,
                    boxShadow: '0 24px 50px rgba(0,0,0,0.75)',
                    zIndex: 95,
                  }}
                >
                  <div style={{ paddingBottom: 10, borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: 10 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#ffffff' }}>{user.fullName || 'User'}</div>
                    <div style={{ fontSize: 11, color: '#a1a1aa', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {user.email}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <Link
                      to="/products"
                      onClick={() => setMenuOpen(false)}
                      className="portal-btn"
                      style={{ width: '100%', padding: '8px 14px', fontSize: 12 }}
                    >
                      Products Catalog
                    </Link>
                    <Link
                      to="/dashboard"
                      onClick={() => setMenuOpen(false)}
                      className="portal-btn portal-btn--primary"
                      style={{ width: '100%', padding: '8px 14px', fontSize: 12 }}
                    >
                      My Dashboard →
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        logout();
                      }}
                      className="portal-btn"
                      style={{
                        width: '100%',
                        padding: '8px 14px',
                        fontSize: 12,
                        borderColor: 'rgba(252, 165, 165, 0.35)',
                        color: '#fca5a5',
                      }}
                    >
                      Log out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : authLoading ? (
            <div style={{ width: 140, height: 38 }} aria-hidden="true" />
          ) : (
            <>
              <Link to="/login" className="portal-btn" style={{ padding: '8px 16px' }}>
                Log in
              </Link>
              <Link to="/signup" className="portal-btn portal-btn--primary" style={{ padding: '8px 16px' }}>
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
