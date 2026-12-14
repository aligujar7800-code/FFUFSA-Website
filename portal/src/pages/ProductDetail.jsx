import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import './ProductDetail.css';

export default function ProductDetail({
  product,
  user,
  isSubscribed,
  isCheckingAccess,
  onSubscribe,
  catalogSearch,
}) {
  const demoContainerRef = useRef(null);
  const [demoState, setDemoState] = useState({
    loading: true,
    iframeLoaded: false,
    resetting: false,
    mode: 'browser-storage',
    embedUrl: '',
    displayUrl: `${product.launchUrl}/?demo=1`,
    error: '',
    frameKey: 0,
  });

  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${product.shortName} — ${product.referenceName} | FFUFSA`;
    return () => {
      document.title = previousTitle;
    };
  }, [product]);

  const loadDemoSession = useCallback(async (incrementKey = false, resetDemo = false) => {
    setDemoState((prev) => ({
      ...prev,
      loading: true,
      iframeLoaded: false,
      error: '',
      frameKey: incrementKey ? prev.frameKey + 1 : prev.frameKey,
    }));

    try {
      const res = await fetch(`/api/demo/session/${encodeURIComponent(product.id)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reset: resetDemo }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success || !data.embedUrl) {
        throw new Error(data?.error || 'Unable to start live app demo session.');
      }

      setDemoState((prev) => ({
        ...prev,
        loading: false,
        mode: data.mode || 'browser-storage',
        embedUrl: data.embedUrl,
        displayUrl: data.displayUrl || `${product.launchUrl}/?demo=1`,
        error: '',
      }));
    } catch (err) {
      setDemoState((prev) => ({
        ...prev,
        loading: false,
        error: err.message || 'Live demo service is temporarily unavailable.',
      }));
    }
  }, [product.id, product.launchUrl]);

  useEffect(() => {
    loadDemoSession(false, false);
  }, [loadDemoSession]);

  const handleResetDemo = async () => {
    setDemoState((prev) => ({ ...prev, resetting: true, iframeLoaded: false, error: '' }));
    try {
      if (demoState.mode === 'server-db') {
        await fetch(`/api/demo/reset/${encodeURIComponent(product.id)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        });
      }
    } catch {
      // ignore and still reload fresh demo session
    } finally {
      setDemoState((prev) => ({ ...prev, resetting: false }));
      await loadDemoSession(true, true);
    }
  };

  const handleToggleFullscreen = () => {
    const el = demoContainerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => null);
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => null);
    }
  };

  const domainLabel = product.launchUrl.replace(/^https?:\/\//, '');
  const plans = product.plans && product.plans.length > 0
    ? product.plans
    : [
        {
          id: 'standard',
          name: 'Standard',
          tag: 'Cloud Access',
          planIdentifier: product.planIdentifier,
          priceUsd: product.priceUsd,
          approxPkr: product.approxPkr,
          billingLabel: product.billingLabel || 'per month',
          features: product.highlights || [],
        },
      ];

  return (
    <main className="pdetail-page">
      <div className="portal-shell">
        <div className="pdetail-top">
          <Link
            className="pdetail-back portal-mono"
            to={{ pathname: '/products', search: catalogSearch || '' }}
          >
            ← All Products
          </Link>
        </div>

        {/* Monochrome Product Hero */}
        <section className="pdetail-hero">
          <div className="pdetail-hero-left">
            <div className="pdetail-logo-tile">
              <img src={product.image} alt={`${product.shortName} logo`} />
            </div>
            <div className="pdetail-hero-copy">
              <p className="portal-mono pdetail-ref">{product.referenceName}</p>
              <h1 className="pdetail-title">{product.shortName}</h1>
              <p className="pdetail-intro">{product.intro}</p>
            </div>
          </div>

          <div className="pdetail-hero-actions">
            <a href="#live-demo" className="pdetail-btn pdetail-btn--solid">
              Try Live Demo ↓
            </a>
            {isCheckingAccess ? (
              <button type="button" disabled className="pdetail-btn pdetail-btn--outline is-disabled">
                Checking status...
              </button>
            ) : isSubscribed ? (
              <a
                href={product.launchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="pdetail-btn pdetail-btn--outline"
              >
                Open {domainLabel} ↗
              </a>
            ) : (
              <a href="#pricing" className="pdetail-btn pdetail-btn--outline">
                Standard · ${product.priceUsd}/mo
              </a>
            )}
          </div>
        </section>

        {/* Real Running App Embedded Live Demo */}
        <section id="live-demo" className="pdetail-section">
          <div className="pdetail-section-head">
            <p className="portal-mono pdetail-section-label">Live Interactive App Demo</p>
            <p className="portal-mono pdetail-section-note">
              {demoState.mode === 'browser-storage'
                ? 'Real running application · Private browser demo · Saved in your browser'
                : 'Real running application · Isolated demo workspace · Resets automatically'}
            </p>
          </div>

          <div ref={demoContainerRef} className="pdetail-demo-frame">
            <div className="pdetail-demo-bar">
              <div className="pdetail-demo-url-wrap">
                <span className="pdetail-demo-dot" aria-hidden="true" />
                <span className="pdetail-demo-url portal-mono">{demoState.displayUrl}</span>
              </div>
              <div className="pdetail-demo-controls">
                <button
                  type="button"
                  onClick={handleResetDemo}
                  disabled={demoState.resetting || demoState.loading}
                  className="pdetail-demo-ctrl portal-mono"
                >
                  {demoState.resetting ? 'Resetting...' : 'Reset Demo'}
                </button>
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  className="pdetail-demo-ctrl portal-mono"
                >
                  Fullscreen ⤢
                </button>
                {demoState.embedUrl && (
                  <a
                    href={demoState.embedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pdetail-demo-ctrl portal-mono"
                  >
                    New Tab ↗
                  </a>
                )}
              </div>
            </div>

            <div className="pdetail-demo-viewport">
              {demoState.error ? (
                <div className="pdetail-demo-overlay">
                  <p className="portal-mono pdetail-demo-overlay-eyebrow">Live Demo Unavailable</p>
                  <h3>{demoState.error}</h3>
                  <button
                    type="button"
                    onClick={() => loadDemoSession(true)}
                    className="pdetail-btn pdetail-btn--solid"
                  >
                    Retry Live Demo
                  </button>
                </div>
              ) : (
                <>
                  {(demoState.loading || !demoState.iframeLoaded) && (
                    <div className="pdetail-demo-overlay pdetail-demo-overlay--loading">
                      <div className="pdetail-spinner" aria-hidden="true" />
                      <p className="portal-mono pdetail-demo-overlay-eyebrow">
                        Connecting to live {product.shortName} demo...
                      </p>
                    </div>
                  )}
                  {demoState.embedUrl && (
                    <iframe
                      key={`${product.id}-${demoState.frameKey}`}
                      src={demoState.embedUrl}
                      title={`${product.shortName} Live Interactive Demo`}
                      className="pdetail-demo-iframe"
                      onLoad={() => setDemoState((prev) => ({ ...prev, iframeLoaded: true }))}
                      allow="clipboard-read; clipboard-write; fullscreen"
                    />
                  )}
                </>
              )}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="pdetail-section">
          <div className="pdetail-section-head">
            <p className="portal-mono pdetail-section-label">How It Works</p>
          </div>
          <div className="pdetail-workflows">
            {product.workflows.map(([title, copy], idx) => (
              <div key={title} className="pdetail-workflow-card">
                <span className="portal-mono pdetail-workflow-num">0{idx + 1}</span>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
            ))}
          </div>

          <div className="pdetail-overview-box">
            <div>
              <p className="portal-mono pdetail-section-label">Overview</p>
              <p className="pdetail-overview-text">{product.description}</p>
              {product.offlineNote && (
                <p className="pdetail-overview-note">{product.offlineNote}</p>
              )}
            </div>
          </div>
        </section>

        {/* Pricing — Single Standard Plan (Extensible for future tiers) */}
        <section id="pricing" className="pdetail-section pdetail-pricing">
          <div className="pdetail-pricing-head">
            <p className="portal-mono pdetail-section-label">Pricing</p>
            <h2>Simple Plan</h2>
            <p>Everything needed to run {product.shortName} in the cloud with an isolated database.</p>
          </div>

          <div className={`pdetail-plans-grid ${plans.length === 1 ? 'is-single' : ''}`}>
            {plans.map((plan) => (
              <div key={plan.id} className="pdetail-plan-card">
                <div className="pdetail-plan-top">
                  <h3>{plan.name}</h3>
                  {plan.tag && <span className="portal-mono pdetail-plan-tag">{plan.tag}</span>}
                </div>

                <div className="pdetail-plan-price">
                  <span className="pdetail-plan-amount">${plan.priceUsd}</span>
                  <span className="pdetail-plan-period">/ month</span>
                  {plan.approxPkr && (
                    <span className="portal-mono pdetail-plan-pkr">
                      ≈ Rs. {plan.approxPkr.toLocaleString('en-US')}
                    </span>
                  )}
                </div>

                <div className="pdetail-plan-rule" aria-hidden="true" />

                <ul className="pdetail-plan-features">
                  {plan.features.map((feat) => (
                    <li key={feat}>
                      <span className="portal-mono pdetail-plan-dash" aria-hidden="true">—</span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                {isCheckingAccess ? (
                  <button
                    type="button"
                    disabled
                    className="pdetail-btn pdetail-btn--outline pdetail-plan-cta is-disabled"
                  >
                    Checking status...
                  </button>
                ) : isSubscribed ? (
                  <a
                    href={product.launchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="pdetail-btn pdetail-btn--solid pdetail-plan-cta"
                  >
                    Active — Open {domainLabel} ↗
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSubscribe(plan)}
                    className="pdetail-btn pdetail-btn--solid pdetail-plan-cta"
                  >
                    {user ? `Subscribe to ${plan.name}` : `Sign In for ${plan.name}`}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
