import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import KelviqToolCheckoutModal from '../components/KelviqToolCheckoutModal';
import { fetchMyKelviqAccess } from '../utils/kelviqCheckout';
import {
  BUSINESS_PRODUCTS,
  PRODUCT_CATEGORIES,
  REQUIREMENT_PROMPTS,
  matchProductsByRequirement,
} from '../data/productsCatalog';

function readCachedAccess(userId) {
  if (!userId) return null;
  try {
    const raw = sessionStorage.getItem(`ffufsa_access_cache_v1:${userId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCachedAccess(userId, tools) {
  if (!userId || !tools) return;
  try {
    sessionStorage.setItem(`ffufsa_access_cache_v1:${userId}`, JSON.stringify(tools));
  } catch {
    // ignore storage errors
  }
}

export default function ProductsCatalog() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const highlightedTool = (searchParams.get('tool') || '').toLowerCase();
  const upgradeToken = searchParams.get('upgrade_token') || '';

  const [requirementQuery, setRequirementQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [accessMap, setAccessMap] = useState(() => readCachedAccess(user?.id) || {});
  const [accessResolved, setAccessResolved] = useState(() => Boolean(readCachedAccess(user?.id)));
  const [checkoutProduct, setCheckoutProduct] = useState(null);

  useEffect(() => {
    if (!user) {
      setAccessMap({});
      if (!authLoading) setAccessResolved(true);
      return;
    }

    const cached = readCachedAccess(user.id);
    if (cached) {
      setAccessMap(cached);
      setAccessResolved(true);
    } else {
      setAccessResolved(false);
    }

    let cancelled = false;
    fetchMyKelviqAccess()
      .then((res) => {
        if (!cancelled && res?.tools) {
          setAccessMap(res.tools);
          writeCachedAccess(user.id, res.tools);
        }
      })
      .catch(() => null)
      .finally(() => {
        if (!cancelled) setAccessResolved(true);
      });

    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  const isCheckingAccess = (!user && authLoading) || (Boolean(user) && !accessResolved);

  const displayedItems = useMemo(() => {
    const categoryFiltered = selectedCategory === 'all'
      ? BUSINESS_PRODUCTS
      : BUSINESS_PRODUCTS.filter((p) => p.categoryKey === selectedCategory);

    if (!requirementQuery.trim()) {
      const sorted = [...categoryFiltered];
      if (highlightedTool) {
        sorted.sort((a, b) => (a.toolKey === highlightedTool ? -1 : b.toolKey === highlightedTool ? 1 : 0));
      }
      return sorted.map((product) => ({ product, score: 0, matchedTerms: [] }));
    }

    return matchProductsByRequirement(requirementQuery, categoryFiltered);
  }, [requirementQuery, selectedCategory, highlightedTool]);

  const topMatchId = requirementQuery.trim() && displayedItems.length > 0 ? displayedItems[0].product.id : null;

  const handlePrimaryAction = (product) => {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(`/products?tool=${product.toolKey}`)}`);
      return;
    }
    const toolAccess = accessMap[product.toolKey];
    if (toolAccess?.active) {
      window.open(product.launchUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    setCheckoutProduct(product);
  };

  return (
    <main style={{ paddingBottom: 40 }}>
      {/* Hero + Business Requirement Search Bar */}
      <section style={{ padding: '72px 0 44px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div className="portal-shell">
          <div style={{ maxWidth: 860, margin: '0 auto', textAlign: 'center' }}>
            <div className="portal-pill portal-mono" style={{ marginBottom: 18 }}>
              FFUFSA BUSINESS SYSTEMS CATALOG
            </div>
            <h1 style={{ fontSize: 'clamp(2.2rem, 5vw, 3.8rem)', fontWeight: 600, lineHeight: 1.08, letterSpacing: '-0.03em', margin: '0 0 18px' }}>
              Find the Right Software <span className="portal-editorial">for Your Business</span>
            </h1>
            <p style={{ fontSize: 16, lineHeight: 1.65, color: '#a1a1aa', maxWidth: 660, margin: '0 auto 32px' }}>
              Describe your business type or operational problem below. FFUFSA matches you to production-ready POS, restaurant, clinical pharmacy, and textile manufacturing platforms backed by isolated cloud databases.
            </p>

            {/* Requirement Search Bar */}
            <div
              style={{
                position: 'relative',
                maxWidth: 740,
                margin: '0 auto 18px',
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#a1a1aa"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ position: 'absolute', left: 18, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="text"
                value={requirementQuery}
                onChange={(e) => setRequirementQuery(e.target.value)}
                placeholder="Describe your business requirement (e.g. pharmacy expiry & FBR POS, restaurant kitchen display, textile looms, retail shop)..."
                className="portal-input"
                style={{
                  padding: '16px 100px 16px 48px',
                  borderRadius: 999,
                  fontSize: 15,
                  background: '#0b0d13',
                  borderColor: requirementQuery ? 'rgba(170, 221, 255, 0.5)' : 'rgba(255,255,255,0.18)',
                }}
              />
              {requirementQuery && (
                <button
                  type="button"
                  onClick={() => setRequirementQuery('')}
                  style={{
                    position: 'absolute',
                    right: 12,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'rgba(255,255,255,0.1)',
                    border: 'none',
                    color: '#ffffff',
                    borderRadius: 999,
                    padding: '6px 14px',
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  Clear
                </button>
              )}
            </div>

            {/* Quick Requirement Chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 24 }}>
              {REQUIREMENT_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setRequirementQuery(prompt)}
                  className="portal-pill"
                  style={{
                    cursor: 'pointer',
                    borderColor: requirementQuery === prompt ? 'rgba(170,221,255,0.6)' : 'rgba(255,255,255,0.12)',
                    color: requirementQuery === prompt ? '#ffffff' : '#a1a1aa',
                  }}
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Category Filters */}
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
              {PRODUCT_CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setSelectedCategory(cat.key)}
                    className={`portal-btn ${active ? 'portal-btn--primary' : ''}`}
                    style={{ padding: '8px 16px', fontSize: 12 }}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Upgrade Token Notice if coming from StoreDude Desktop */}
      {upgradeToken && (
        <section style={{ paddingTop: 24 }}>
          <div className="portal-shell">
            <div
              style={{
                background: 'rgba(170, 221, 255, 0.08)',
                border: '1px solid rgba(170, 221, 255, 0.35)',
                borderRadius: 14,
                padding: '14px 18px',
                fontSize: 13.5,
                color: '#d8f0ff',
              }}
            >
              StoreDude Desktop upgrade session detected. Activate <strong>StoreDude Cloud Pro</strong> below and launch <strong>storedude.ffufsa.com</strong> to sync your desktop store.
            </div>
          </div>
        </section>
      )}

      {/* Catalog Grid */}
      <section style={{ paddingTop: 44 }}>
        <div className="portal-shell">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
            <div className="portal-mono" style={{ fontSize: 12, color: '#a1a1aa', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              {requirementQuery.trim()
                ? `${displayedItems.length} Matching System${displayedItems.length === 1 ? '' : 's'} for "${requirementQuery.trim()}"`
                : `Showing ${displayedItems.length} Production Business Systems`}
            </div>
            {user && (
              <button type="button" onClick={() => navigate('/dashboard')} className="portal-btn" style={{ padding: '7px 14px', fontSize: 12 }}>
                Open My Subscribed Dashboard →
              </button>
            )}
          </div>

          {displayedItems.length === 0 ? (
            <div className="portal-card" style={{ textAlign: 'center', padding: '56px 24px' }}>
              <h3 style={{ fontSize: 22, margin: '0 0 10px' }}>No exact match found for "{requirementQuery}"</h3>
              <p style={{ color: '#a1a1aa', fontSize: 14, maxWidth: 520, margin: '0 auto 24px', lineHeight: 1.6 }}>
                Try searching by industry or feature such as retail POS, restaurant kitchen display, pharmacy FBR expiry, or textile weaving looms — or contact our team for custom enterprise builds.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
                <button type="button" onClick={() => { setRequirementQuery(''); setSelectedCategory('all'); }} className="portal-btn portal-btn--primary">
                  Show All 4 Systems
                </button>
                <a href="/contact" className="portal-btn">
                  Request Custom Software →
                </a>
              </div>
            </div>
          ) : (
            <div className="portal-grid-2">
              {displayedItems.map(({ product, matchedTerms }) => {
                const access = accessMap[product.toolKey];
                const isActive = Boolean(access?.active);
                const isBestMatch = topMatchId === product.id || highlightedTool === product.toolKey;

                return (
                  <article
                    key={product.id}
                    className={`portal-card ${isBestMatch ? 'portal-card--highlight' : ''}`}
                    style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 20 }}
                  >
                    <div>
                      {/* Card Top Badges */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
                        <span className="portal-pill">{product.badge}</span>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {isBestMatch && (
                            <span className="portal-pill portal-pill--match">
                              {requirementQuery.trim() ? 'Best Match' : 'Selected'}
                            </span>
                          )}
                          {isActive && (
                            <span className="portal-pill portal-pill--active">● Active Workspace</span>
                          )}
                        </div>
                      </div>

                      {/* Title & Price Row */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 12 }}>
                        <div>
                          <div className="portal-mono" style={{ fontSize: 11, color: '#71717a', textTransform: 'uppercase', marginBottom: 4 }}>
                            {product.category}
                          </div>
                          <h2 style={{ fontSize: 25, fontWeight: 600, margin: 0, letterSpacing: '-0.02em', color: '#ffffff' }}>
                            {product.name}
                          </h2>
                        </div>
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <div style={{ fontSize: 28, fontWeight: 700, lineHeight: 1, color: '#ffffff' }}>
                            ${product.priceUsd}
                            <span style={{ fontSize: 13, fontWeight: 400, color: '#a1a1aa' }}>/mo</span>
                          </div>
                          <div className="portal-mono" style={{ fontSize: 11, color: '#71717a', marginTop: 4 }}>
                            ~Rs. {product.approxPkr.toLocaleString()}
                          </div>
                        </div>
                      </div>

                      <p style={{ fontSize: 15, fontWeight: 500, color: '#e4e4e7', lineHeight: 1.5, margin: '0 0 10px' }}>
                        {product.tagline}
                      </p>
                      <p style={{ fontSize: 13.5, color: '#a1a1aa', lineHeight: 1.6, margin: '0 0 16px' }}>
                        {product.description}
                      </p>

                      {matchedTerms.length > 0 && (
                        <div style={{ marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                          <span className="portal-mono" style={{ fontSize: 10, color: '#93c5fd', textTransform: 'uppercase' }}>
                            Matched:
                          </span>
                          {matchedTerms.map((term) => (
                            <span key={term} className="portal-pill portal-pill--match" style={{ padding: '2px 9px', fontSize: 10 }}>
                              {term}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Highlights */}
                      <div
                        style={{
                          background: '#07090e',
                          border: '1px solid rgba(255,255,255,0.08)',
                          borderRadius: 14,
                          padding: '16px 18px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 9,
                        }}
                      >
                        <div className="portal-mono" style={{ fontSize: 10, color: '#71717a', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 2 }}>
                          Included Capabilities &amp; Kelviq Entitlements
                        </div>
                        {product.highlights.map((feat) => (
                          <div key={feat} style={{ display: 'flex', alignItems: 'flex-start', gap: 9, fontSize: 13, color: '#d4d4d8', lineHeight: 1.45 }}>
                            <span style={{ color: '#86efac', fontWeight: 700, marginTop: 1 }}>✓</span>
                            <span>{feat}</span>
                          </div>
                        ))}
                      </div>

                      {product.offlineNote && (
                        <p style={{ fontSize: 12, color: '#a1a1aa', margin: '12px 0 0', lineHeight: 1.5 }}>
                          {product.offlineNote}
                        </p>
                      )}
                    </div>

                    {/* Card Action Row */}
                    <div
                      style={{
                        paddingTop: 16,
                        borderTop: '1px solid rgba(255,255,255,0.08)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 12,
                      }}
                    >
                      <div className="portal-mono" style={{ fontSize: 11, color: '#71717a' }}>
                        {product.launchUrl.replace('https://', '')}
                      </div>

                      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        {isCheckingAccess ? (
                          <button
                            type="button"
                            disabled
                            className="portal-btn"
                            style={{ opacity: 0.65, cursor: 'default', minWidth: 180 }}
                          >
                            Checking status...
                          </button>
                        ) : isActive ? (
                          <a
                            href={product.launchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="portal-btn portal-btn--primary"
                          >
                            Open {product.shortName} →
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handlePrimaryAction(product)}
                            className="portal-btn portal-btn--primary"
                          >
                            {user ? `Subscribe & Launch · $${product.priceUsd}/mo →` : `Sign In to Activate · $${product.priceUsd}/mo →`}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {checkoutProduct && user && (
        <KelviqToolCheckoutModal
          isOpen={Boolean(checkoutProduct)}
          onClose={() => setCheckoutProduct(null)}
          planIdentifier={checkoutProduct.planIdentifier}
          toolLabel={checkoutProduct.name}
          priceUsd={checkoutProduct.priceUsd}
          approxPkr={checkoutProduct.approxPkr}
          dbLabel={checkoutProduct.dbLabel}
          businessPlaceholder={checkoutProduct.businessPlaceholder}
          existingBusinessName={accessMap[checkoutProduct.toolKey]?.businessName || ''}
          userEmail={user.email}
          onSuccess={() => {
            fetchMyKelviqAccess()
              .then((res) => {
                if (res?.tools) {
                  setAccessMap(res.tools);
                  if (user?.id) writeCachedAccess(user.id, res.tools);
                }
              })
              .catch(() => null);
          }}
        />
      )}
    </main>
  );
}
