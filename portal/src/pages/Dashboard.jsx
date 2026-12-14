import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import TimeMachineModal from '../components/TimeMachineModal';
import { openKelviqPortal, startKelviqCheckout } from '../utils/kelviqCheckout';
import './Dashboard.css';

const TOOL_META = {
  storedude: {
    planIdentifier: 'storedude-pro',
    priceUsd: 11,
    label: 'StoreDude',
    image: '/images/products/storedude.png',
    launchUrl: 'https://storedude.ffufsa.com',
  },
  nextchef: {
    planIdentifier: 'nextchef-pro',
    priceUsd: 18,
    label: 'NextChef',
    image: '/images/products/nextchef.png',
    launchUrl: 'https://nextchef.ffufsa.com',
  },
  pharma: {
    planIdentifier: 'pharma-pro',
    priceUsd: 11,
    label: 'SmartBiz Pharma',
    image: '/images/products/pharma.svg',
    launchUrl: 'https://pharma.ffufsa.com',
  },
  weaving: {
    planIdentifier: 'weavemaster-pro',
    priceUsd: 54,
    label: 'WeaveMaster',
    image: '/images/products/weaving.png',
    launchUrl: 'https://weaving.ffufsa.com',
  },
};

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [tools, setTools] = useState([]);
  const [openMenuKey, setOpenMenuKey] = useState(null);
  const [portalLoading, setPortalLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [renewingTool, setRenewingTool] = useState('');
  const [timeMachineOpen, setTimeMachineOpen] = useState(false);
  const [activeDbForTimeMachine, setActiveDbForTimeMachine] = useState('');

  useEffect(() => {
    if (!openMenuKey) return;
    const handleOutside = () => setOpenMenuKey(null);
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpenMenuKey(null);
    };
    document.addEventListener('click', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('click', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [openMenuKey]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg('');
    fetch('/api/time-machine/tools', { credentials: 'include' })
      .then((r) => r.json())
      .then((data) => {
        if (data.success) setTools(data.databases || []);
        else setErrorMsg(data.error || 'Failed to load your workspaces.');
      })
      .catch(() => setErrorMsg('Failed to load your dashboard details.'))
      .finally(() => setLoading(false));
  }, [user, authLoading]);

  const handleOpenPortal = async () => {
    setNotice('');
    setPortalLoading(true);
    try {
      await openKelviqPortal();
    } catch (err) {
      setNotice(err.message || 'Billing portal is available after your first Kelviq subscription.');
    } finally {
      setPortalLoading(false);
    }
  };

  const handleRenewTool = async (toolKey, businessName) => {
    const meta = TOOL_META[toolKey];
    if (!meta) return;
    setNotice('');
    setRenewingTool(toolKey);
    try {
      await startKelviqCheckout({
        planIdentifier: meta.planIdentifier,
        chargePeriod: 'MONTHLY',
        businessName: businessName || '',
        theme: 'dark',
        onSuccess: ({ orderNumber }) => {
          navigate(`/checkout?status=success&order=${encodeURIComponent(orderNumber)}&plan=${encodeURIComponent(meta.planIdentifier)}`);
        },
        onError: (err) => setNotice(err.message || 'Could not launch checkout.'),
      });
    } catch (err) {
      setNotice(err.message || 'Could not launch renewal checkout.');
    } finally {
      setRenewingTool('');
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Active';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  if (!user && !loading && !authLoading) {
    return (
      <main className="dash-page">
        <div className="portal-shell dash-auth-gate">
          <div className="dash-auth-card">
            <p className="portal-mono dash-eyebrow">Protected Workspace</p>
            <h1>Sign In Required</h1>
            <p>
              Sign in to view your subscribed FFUFSA business systems, isolated databases, and billing.
            </p>
            <Link to="/login?redirect=/dashboard" className="dash-btn dash-btn--solid" style={{ width: '100%' }}>
              Sign In to Dashboard →
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="dash-page">
      <div className="portal-shell">
        <header className="dash-header">
          <div>
            <p className="portal-mono dash-eyebrow">FFUFSA · Account Dashboard</p>
            <h1 className="dash-title">My Business Systems</h1>
          </div>

          <div className="dash-header-actions">
            <button
              type="button"
              onClick={handleOpenPortal}
              disabled={portalLoading}
              className="dash-btn dash-btn--outline"
            >
              {portalLoading ? 'Opening Portal...' : 'Manage Billing'}
            </button>
            <Link to="/products" className="dash-btn dash-btn--solid">
              Browse Products →
            </Link>
          </div>
        </header>

        {errorMsg && <div className="dash-banner">{errorMsg}</div>}
        {notice && <div className="dash-banner">{notice}</div>}

        {loading ? (
          <div className="dash-loading">Loading your workspaces...</div>
        ) : tools.length === 0 ? (
          <div className="dash-empty">
            <h2>No Business Systems Activated Yet</h2>
            <p>
              Explore our catalog and activate StoreDude, NextChef, SmartBiz Pharma, or WeaveMaster with instant database provisioning.
            </p>
            <Link to="/products" className="dash-btn dash-btn--solid">
              Explore Products Catalog →
            </Link>
          </div>
        ) : (
          <section className="dash-grid" aria-label="My purchased products">
            {tools.map((tool) => {
              const dbPrefix = String(tool.databaseName || '').split('_')[0].toLowerCase();
              const rawKey = ['pharma', 'nextchef', 'storedude', 'weavemaster', 'weaving'].includes(dbPrefix)
                ? (dbPrefix === 'weavemaster' ? 'weaving' : dbPrefix)
                : (tool.toolName?.toLowerCase() === 'weavemaster' ? 'weaving' : tool.toolName?.toLowerCase() || 'storedude');
              const meta = TOOL_META[rawKey] || TOOL_META.storedude;
              const domainLabel = meta.launchUrl.replace(/^https?:\/\//, '');
              const isExpired = Boolean(tool.isExpired || tool.status === 'expired');
              const isExpiringSoon = Boolean(tool.isExpiringSoon && !isExpired);
              const cardKey = tool.id || tool.databaseName || rawKey;
              const isOpen = openMenuKey === cardKey;

              const handleTileActivate = () => {
                if (isExpired) {
                  setOpenMenuKey(cardKey);
                  return;
                }
                window.open(meta.launchUrl, '_blank', 'noopener,noreferrer');
              };

              return (
                <article
                  key={cardKey}
                  className={`dash-card ${isOpen ? 'is-open' : ''}`}
                >
                  <div
                    className={`dash-tile ${isExpired ? 'is-expired' : ''}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${meta.label} — ${tool.businessName || domainLabel}`}
                    onClick={handleTileActivate}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleTileActivate();
                      }
                    }}
                  >
                    <img
                      src={meta.image}
                      alt={`${meta.label} logo`}
                      className="dash-tile-img"
                      loading="eager"
                    />

                    {/* 3-Dots Info Trigger */}
                    <button
                      type="button"
                      className={`dash-dots-btn ${isOpen ? 'is-open' : ''}`}
                      aria-label={`Workspace details for ${meta.label}`}
                      aria-expanded={isOpen}
                      title="Details & actions"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenMenuKey(isOpen ? null : cardKey);
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <circle cx="5" cy="12" r="2" />
                        <circle cx="12" cy="12" r="2" />
                        <circle cx="19" cy="12" r="2" />
                      </svg>
                    </button>

                    {/* Monochrome Hover Redirect Bar */}
                    <div className="dash-hover-bar">
                      <div className="dash-hover-pill portal-mono">
                        <span>{isExpired ? 'Expired · Click ⋯' : `Open ${domainLabel}`}</span>
                        <span aria-hidden="true">{isExpired ? '⋯' : '↗'}</span>
                      </div>
                    </div>
                  </div>

                  {/* 3-Dots Popover Panel */}
                  {isOpen && (
                    <div
                      className="dash-popover"
                      role="dialog"
                      aria-label={`${meta.label} workspace details`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="dash-pop-head">
                        <div style={{ minWidth: 0 }}>
                          <h3 className="dash-pop-title">{tool.businessName || meta.label}</h3>
                          <p className="portal-mono dash-pop-sub">
                            {meta.label} · {domainLabel}
                          </p>
                        </div>
                        <span className={`portal-mono dash-pop-status ${isExpired ? 'is-expired' : ''}`}>
                          {isExpired ? 'Expired' : isExpiringSoon ? 'Expiring' : 'Active'}
                        </span>
                      </div>

                      <div className="dash-pop-rows">
                        <div className="dash-pop-row">
                          <span>Plan</span>
                          <strong>Standard ({tool.billingCycle || 'monthly'})</strong>
                        </div>
                        <div className="dash-pop-row">
                          <span>Expiration</span>
                          <strong>{formatDate(tool.endDate)}</strong>
                        </div>
                        <div className="dash-pop-row">
                          <span>Remaining</span>
                          <strong className="portal-mono" style={{ fontSize: 11 }}>
                            {isExpired
                              ? 'Expired'
                              : tool.daysRemaining !== null && tool.daysRemaining !== undefined
                              ? `${tool.daysRemaining} day${tool.daysRemaining === 1 ? '' : 's'} left`
                              : 'Active'}
                          </strong>
                        </div>
                      </div>

                      <div className="dash-pop-actions">
                        {isExpired ? (
                          <button
                            type="button"
                            disabled={renewingTool === rawKey}
                            onClick={() => handleRenewTool(rawKey, tool.businessName)}
                            className="dash-btn dash-btn--solid dash-pop-primary"
                          >
                            {renewingTool === rawKey ? 'Opening Checkout...' : `Renew Standard ($${meta.priceUsd}/mo)`}
                          </button>
                        ) : (
                          <a
                            href={meta.launchUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="dash-btn dash-btn--solid dash-pop-primary"
                          >
                            Open {domainLabel} ↗
                          </a>
                        )}

                        <div className="dash-pop-secondary-row">
                          <button
                            type="button"
                            className="dash-pop-sec-btn"
                            onClick={() => {
                              setOpenMenuKey(null);
                              setActiveDbForTimeMachine(tool.databaseName);
                              setTimeMachineOpen(true);
                            }}
                          >
                            Restore
                          </button>
                          <button
                            type="button"
                            className="dash-pop-sec-btn"
                            onClick={() => {
                              setOpenMenuKey(null);
                              window.location.href = `/api/time-machine/export-json?database=${encodeURIComponent(tool.databaseName)}`;
                            }}
                          >
                            Export JSON
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        )}
      </div>

      <TimeMachineModal
        isOpen={timeMachineOpen}
        onClose={() => setTimeMachineOpen(false)}
        initialDatabase={activeDbForTimeMachine}
      />
    </main>
  );
}
