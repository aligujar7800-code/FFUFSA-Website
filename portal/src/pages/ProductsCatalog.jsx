import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ProductDetail from './ProductDetail';
import { useAuth } from '../context/AuthContext';
import KelviqToolCheckoutModal from '../components/KelviqToolCheckoutModal';
import { fetchMyKelviqAccess } from '../utils/kelviqCheckout';
import {
  BUSINESS_PRODUCTS,
  PRODUCT_CATEGORIES,
  matchProductsByRequirement,
} from '../data/productsCatalog';
import './ProductsCatalog.css';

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
  const location = useLocation();
  const { productId } = useParams();
  const catalogScroll = useRef(0);
  const product = BUSINESS_PRODUCTS.find((item) => item.id === productId);

  useLayoutEffect(() => {
    if (productId) {
      window.scrollTo(0, 0);
    } else if (catalogScroll.current) {
      window.scrollTo(0, catalogScroll.current);
      catalogScroll.current = 0;
    }
  }, [productId]);

  const highlightedTool = (searchParams.get('tool') || '').toLowerCase();
  const upgradeToken = searchParams.get('upgrade_token') || '';

  const [requirementQuery, setRequirementQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [accessMap, setAccessMap] = useState(() => readCachedAccess(user?.id) || {});
  const [accessResolved, setAccessResolved] = useState(() => Boolean(readCachedAccess(user?.id)));
  const [checkoutTarget, setCheckoutTarget] = useState(null);

  useEffect(() => {
    setCheckoutTarget(null);
  }, [productId]);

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
      return sorted.map((item) => ({ product: item, score: 0, matchedTerms: [] }));
    }

    return matchProductsByRequirement(requirementQuery, categoryFiltered);
  }, [requirementQuery, selectedCategory, highlightedTool]);

  const handleSubscribe = (targetProduct, plan) => {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(`/products/${targetProduct.id}`)}`);
      return;
    }
    setCheckoutTarget({
      product: targetProduct,
      plan: plan || targetProduct.plans?.[0] || {
        name: 'Standard',
        planIdentifier: targetProduct.planIdentifier,
        priceUsd: targetProduct.priceUsd,
        approxPkr: targetProduct.approxPkr,
      },
    });
  };

  const openProductPage = (targetProduct) => {
    catalogScroll.current = window.scrollY;
    navigate(`/products/${targetProduct.id}`, {
      state: { catalogSearch: location.search },
    });
  };

  const checkoutModal = checkoutTarget && user && (
    <KelviqToolCheckoutModal
      isOpen={Boolean(checkoutTarget)}
      onClose={() => setCheckoutTarget(null)}
      planIdentifier={checkoutTarget.plan.planIdentifier}
      toolLabel={`${checkoutTarget.product.shortName} — ${checkoutTarget.plan.name}`}
      priceUsd={checkoutTarget.plan.priceUsd}
      approxPkr={checkoutTarget.plan.approxPkr}
      dbLabel={checkoutTarget.product.dbLabel}
      businessPlaceholder={checkoutTarget.product.businessPlaceholder}
      existingBusinessName={accessMap[checkoutTarget.product.toolKey]?.businessName || ''}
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
  );

  if (productId) {
    if (!product) return <Navigate to="/products" replace />;
    const isSubscribed = Boolean(accessMap[product.toolKey]?.active);
    return (
      <>
        <ProductDetail
          key={product.id}
          product={product}
          user={user}
          isSubscribed={isSubscribed}
          isCheckingAccess={isCheckingAccess}
          onSubscribe={(plan) => handleSubscribe(product, plan)}
          catalogSearch={location.state?.catalogSearch}
        />
        {checkoutModal}
      </>
    );
  }

  return (
    <main className="catalog-page">
      <div className="portal-shell">
        <header className="catalog-header">
          <p className="portal-mono catalog-eyebrow">Product Catalog</p>
          <h1 className="catalog-heading">Business Systems</h1>
          <p className="catalog-subtitle">
            Find the right software for your business. Select any product to explore its live app demo, details, and Standard plan.
          </p>

          <div className="catalog-search-wrap">
            <svg
              className="catalog-search-icon"
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7.5" />
              <path d="m20.5 20.5-3.8-3.8" />
            </svg>
            <input
              type="text"
              aria-label="Search products by business requirement"
              value={requirementQuery}
              onChange={(e) => setRequirementQuery(e.target.value)}
              placeholder="Search by business requirement — wholesale, restaurant, pharmacy, weaving..."
              className="catalog-search-input"
            />
            {requirementQuery && (
              <button
                type="button"
                onClick={() => setRequirementQuery('')}
                className="catalog-search-clear"
              >
                Clear
              </button>
            )}
          </div>

          <div className="catalog-filters" role="group" aria-label="Filter by category">
            {PRODUCT_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setSelectedCategory(cat.key)}
                  aria-pressed={active}
                  className={`catalog-filter-btn ${active ? 'is-active' : ''}`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </header>

        {upgradeToken && (
          <div className="catalog-notice">
            StoreDude Desktop upgrade session detected. Open <strong>StoreDude</strong> below to activate the Standard cloud plan and sync your store.
          </div>
        )}

        <div className="catalog-divider" aria-hidden="true" />

        {displayedItems.length === 0 ? (
          <div className="catalog-empty">
            <h2>No system matched "{requirementQuery}"</h2>
            <p>
              Try searching by business type such as wholesale, restaurant, pharmacy, or textile weaving.
            </p>
            <button
              type="button"
              onClick={() => {
                setRequirementQuery('');
                setSelectedCategory('all');
              }}
              className="catalog-reset-btn"
            >
              Show All Systems
            </button>
          </div>
        ) : (
          <section className="catalog-grid" aria-label="Business systems">
            {displayedItems.map(({ product: item }) => {
              const isSubscribed = !isCheckingAccess && Boolean(accessMap[item.toolKey]?.active);
              const domainLabel = item.launchUrl.replace(/^https?:\/\//, '');

              return (
                <article
                  key={item.id}
                  className={`catalog-tile-card ${isSubscribed ? 'is-subscribed' : ''}`}
                  onClick={() => openProductPage(item)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openProductPage(item);
                    }
                  }}
                  role="link"
                  tabIndex={0}
                  aria-label={`${item.shortName} — ${item.referenceName}`}
                >
                  <div className="catalog-tile-media">
                    <img
                      src={item.image}
                      alt={`${item.shortName} logo`}
                      className="catalog-tile-img"
                      loading="eager"
                    />
                    {isSubscribed && (
                      <div className="catalog-tile-hover-link">
                        <a
                          href={item.launchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="catalog-redirect-pill portal-mono"
                          title={`Open ${domainLabel}`}
                        >
                          <span>Open {domainLabel}</span>
                          <span aria-hidden="true">↗</span>
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="catalog-tile-meta">
                    <h2 className="catalog-tile-name">{item.shortName}</h2>
                    <p className="catalog-tile-ref">{item.referenceName}</p>
                    <p className="catalog-tile-desc">{item.shortDesc}</p>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>

      {checkoutModal}
    </main>
  );
}
