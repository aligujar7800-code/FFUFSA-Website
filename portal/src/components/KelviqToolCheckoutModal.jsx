import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { startKelviqCheckout } from '../utils/kelviqCheckout';

export default function KelviqToolCheckoutModal({
  isOpen,
  onClose,
  planIdentifier,
  toolLabel,
  priceUsd,
  approxPkr,
  dbLabel,
  businessPlaceholder = 'e.g. Al-Madina Trading Co.',
  existingBusinessName = '',
  userEmail,
  onSuccess,
}) {
  const navigate = useNavigate();
  const [businessName, setBusinessName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;
  const isRenewal = Boolean(existingBusinessName && existingBusinessName.trim());

  const handleCheckout = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await startKelviqCheckout({
        planIdentifier,
        chargePeriod: 'MONTHLY',
        businessName: isRenewal ? existingBusinessName.trim() : businessName.trim(),
        theme: 'dark',
        onSuccess: ({ orderNumber }) => {
          onClose();
          if (onSuccess) onSuccess();
          navigate(`/checkout?status=success&order=${encodeURIComponent(orderNumber)}&plan=${encodeURIComponent(planIdentifier)}`);
        },
        onError: (err) => {
          setErrorMsg(err.message || 'Checkout session could not be opened.');
        },
      });
    } catch (err) {
      setErrorMsg(err.message || 'Failed to launch Kelviq checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0, 0, 0, 0.72)',
        backdropFilter: 'blur(8px)',
        padding: 16,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <form
        onSubmit={handleCheckout}
        className="portal-card"
        style={{ maxWidth: 500, width: '100%', padding: 30, background: '#0c0e14', borderColor: 'rgba(255,255,255,0.18)' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <span className="portal-mono" style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#86efac' }}>
            Kelviq Instant Provisioning
          </span>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: 'none',
              color: '#ffffff',
              width: 30,
              height: 30,
              borderRadius: '50%',
              cursor: 'pointer',
            }}
          >
            ✕
          </button>
        </div>

        <h3 style={{ fontSize: 22, fontWeight: 600, margin: '0 0 8px', color: '#ffffff' }}>
          {isRenewal ? `Renew ${toolLabel}` : `Activate ${toolLabel}`}
        </h3>
        <p style={{ fontSize: 13.5, color: '#a1a1aa', lineHeight: 1.6, marginBottom: 20 }}>
          <strong style={{ color: '#ffffff' }}>${priceUsd} / month</strong> (~Rs. {Number(approxPkr || 0).toLocaleString()} PKR).{' '}
          {isRenewal
            ? `Your existing workspace and database (${dbLabel}) will be reactivated immediately with zero data loss.`
            : `As soon as Kelviq checkout completes, your isolated database (${dbLabel}) is provisioned automatically.`}
        </p>

        {!isRenewal && (
          <div style={{ marginBottom: 16 }}>
            <label className="portal-mono" style={{ display: 'block', fontSize: 11, color: '#a1a1aa', marginBottom: 8, textTransform: 'uppercase' }}>
              Business / Workspace Name (Optional)
            </label>
            <input
              type="text"
              className="portal-input"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder={businessPlaceholder}
            />
          </div>
        )}

        <div
          style={{
            background: '#07090e',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 12,
            padding: '12px 14px',
            fontSize: 12.5,
            color: '#a1a1aa',
            marginBottom: 18,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          {isRenewal && (
            <div>
              Workspace: <strong style={{ color: '#ffffff' }}>{existingBusinessName}</strong>
            </div>
          )}
          <div>
            Billing email: <strong style={{ color: '#ffffff' }}>{userEmail}</strong>
          </div>
        </div>

        {errorMsg && (
          <div
            style={{
              marginBottom: 14,
              padding: '10px 12px',
              borderRadius: 10,
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: '#fca5a5',
              fontSize: 12.5,
            }}
          >
            {errorMsg}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button type="submit" disabled={submitting} className="portal-btn portal-btn--primary" style={{ width: '100%', padding: '13px 20px' }}>
            {submitting
              ? 'Opening Kelviq Checkout...'
              : isRenewal
              ? `Renew & Reactivate · $${priceUsd}/mo →`
              : `Subscribe & Launch · $${priceUsd}/mo →`}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#71717a', fontSize: 13, cursor: 'pointer', padding: 6 }}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
