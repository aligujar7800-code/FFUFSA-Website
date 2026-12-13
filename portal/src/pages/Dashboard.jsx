import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import TimeMachineModal from '../components/TimeMachineModal';
import { openKelviqPortal, startKelviqCheckout } from '../utils/kelviqCheckout';

const TOOL_META = {
  storedude: {
    planIdentifier: 'storedude-pro',
    priceUsd: 11,
    label: 'StoreDude POS',
    launchUrl: 'https://storedude.ffufsa.com',
  },
  nextchef: {
    planIdentifier: 'nextchef-pro',
    priceUsd: 18,
    label: 'NextChef Cloud',
    launchUrl: 'https://nextchef.ffufsa.com',
  },
  pharma: {
    planIdentifier: 'pharma-pro',
    priceUsd: 11,
    label: 'SmartBiz Pharma',
    launchUrl: 'https://pharma.ffufsa.com',
  },
  weaving: {
    planIdentifier: 'weavemaster-pro',
    priceUsd: 54,
    label: 'WeaveMaster ERP',
    launchUrl: 'https://weaving.ffufsa.com',
  },
};

export default function Dashboard() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [tools, setTools] = useState([]);
  const [portalLoading, setPortalLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [renewingTool, setRenewingTool] = useState('');
  const [timeMachineOpen, setTimeMachineOpen] = useState(false);
  const [activeDbForTimeMachine, setActiveDbForTimeMachine] = useState('');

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
      <div className="portal-shell" style={{ padding: '90px 24px', textAlign: 'center' }}>
        <div className="portal-card" style={{ maxWidth: 440, margin: '0 auto' }}>
          <div className="portal-mono" style={{ fontSize: 11, color: '#a1a1aa', textTransform: 'uppercase', marginBottom: 10 }}>
            Protected Workspace
          </div>
          <h1 style={{ fontSize: 26, margin: '0 0 12px' }}>Sign In Required</h1>
          <p style={{ color: '#a1a1aa', fontSize: 14, lineHeight: 1.6, marginBottom: 24 }}>
            Sign in to view your subscribed FFUFSA business systems, isolated databases, and Kelviq billing.
          </p>
          <Link to="/login?redirect=/dashboard" className="portal-btn portal-btn--primary" style={{ width: '100%' }}>
            Sign In to Dashboard →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <main className="portal-shell" style={{ paddingTop: 52, paddingBottom: 40 }}>
      <div
        style={{
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          paddingBottom: 24,
          marginBottom: 32,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 16,
        }}
      >
        <div>
          <div className="portal-mono" style={{ fontSize: 11, color: '#a1a1aa', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>
            FFUFSA · Account Dashboard
          </div>
          <h1 style={{ fontSize: 'clamp(28px, 4vw, 40px)', margin: 0, fontWeight: 600 }}>
            My Business Systems
          </h1>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <button type="button" onClick={handleOpenPortal} disabled={portalLoading} className="portal-btn">
            {portalLoading ? 'Opening Portal...' : 'Manage Kelviq Billing'}
          </button>
          <Link to="/products" className="portal-btn portal-btn--primary">
            Browse Products →
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)', borderRadius: 12, padding: '12px 16px', color: '#fca5a5', fontSize: 13, marginBottom: 24 }}>
          {errorMsg}
        </div>
      )}
      {notice && (
        <div style={{ background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.35)', borderRadius: 12, padding: '12px 16px', color: '#fcd34d', fontSize: 13, marginBottom: 24 }}>
          {notice}
        </div>
      )}

      {loading ? (
        <div style={{ padding: '40px 0', color: '#a1a1aa', fontSize: 14 }}>Loading your workspaces...</div>
      ) : tools.length === 0 ? (
        <div className="portal-card" style={{ textAlign: 'center', padding: '56px 24px' }}>
          <h2 style={{ fontSize: 22, margin: '0 0 10px' }}>No Business Systems Activated Yet</h2>
          <p style={{ color: '#a1a1aa', fontSize: 14, maxWidth: 500, margin: '0 auto 24px', lineHeight: 1.6 }}>
            Explore our catalog and activate StoreDude, NextChef, SmartBiz Pharma, or WeaveMaster with instant database provisioning.
          </p>
          <Link to="/products" className="portal-btn portal-btn--primary">
            Explore Products Catalog →
          </Link>
        </div>
      ) : (
        <div className="portal-grid-2">
          {tools.map((tool) => {
            const dbPrefix = String(tool.databaseName || '').split('_')[0].toLowerCase();
            const rawKey = ['pharma', 'nextchef', 'storedude', 'weavemaster', 'weaving'].includes(dbPrefix)
              ? (dbPrefix === 'weavemaster' ? 'weaving' : dbPrefix)
              : (tool.toolName?.toLowerCase() === 'weavemaster' ? 'weaving' : tool.toolName?.toLowerCase() || 'storedude');
            const meta = TOOL_META[rawKey] || TOOL_META.storedude;
            const isExpired = tool.isExpired || tool.status === 'expired';
            const isExpiringSoon = tool.isExpiringSoon && !isExpired;

            return (
              <div key={tool.id || tool.databaseName} className="portal-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <span className="portal-pill">{meta.label}</span>
                    <span className={`portal-pill ${isExpired ? 'portal-pill--danger' : isExpiringSoon ? 'portal-pill--warn' : 'portal-pill--active'}`}>
                      {isExpired ? 'Expired / Suspended' : isExpiringSoon ? 'Expiring Soon' : 'Active'}
                    </span>
                  </div>

                  <h3 style={{ fontSize: 21, fontWeight: 600, margin: '0 0 14px', color: '#ffffff' }}>
                    {tool.businessName}
                  </h3>

                  <div style={{ background: '#07090e', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 12, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#a1a1aa' }}>Plan</span>
                      <strong style={{ textTransform: 'capitalize' }}>{tool.planName || 'Pro'} ({tool.billingCycle || 'monthly'})</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#a1a1aa' }}>Expiration</span>
                      <strong style={{ color: isExpired ? '#fca5a5' : '#ffffff' }}>{formatDate(tool.endDate)}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#a1a1aa' }}>Time Remaining</span>
                      <strong className="portal-mono" style={{ fontSize: 12, color: isExpired ? '#fca5a5' : '#ffffff' }}>
                        {isExpired
                          ? 'Expired'
                          : tool.daysRemaining !== null
                          ? `${tool.daysRemaining} day${tool.daysRemaining === 1 ? '' : 's'} left`
                          : 'Active'}
                      </strong>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                  {isExpired ? (
                    <button
                      type="button"
                      disabled={renewingTool === rawKey}
                      onClick={() => handleRenewTool(rawKey, tool.businessName)}
                      className="portal-btn portal-btn--primary"
                      style={{ flex: 1 }}
                    >
                      {renewingTool === rawKey ? 'Opening Checkout...' : `Renew ($${meta.priceUsd}/mo) →`}
                    </button>
                  ) : (
                    <a
                      href={meta.launchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="portal-btn portal-btn--primary"
                      style={{ flex: 1 }}
                    >
                      Open {meta.label} →
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDbForTimeMachine(tool.databaseName);
                      setTimeMachineOpen(true);
                    }}
                    className="portal-btn"
                  >
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      window.location.href = `/api/time-machine/export-json?database=${encodeURIComponent(tool.databaseName)}`;
                    }}
                    className="portal-btn"
                  >
                    Export JSON
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TimeMachineModal
        isOpen={timeMachineOpen}
        onClose={() => setTimeMachineOpen(false)}
        initialDatabase={activeDbForTimeMachine}
      />
    </main>
  );
}
