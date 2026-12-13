import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { pollKelviqOrder } from '../utils/kelviqCheckout';

export default function Checkout() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const status = searchParams.get('status') || '';
  const orderNumber = searchParams.get('order') || '';

  const [loading, setLoading] = useState(Boolean(orderNumber && status === 'success'));
  const [orderInfo, setOrderInfo] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!user || !orderNumber || status !== 'success') {
      setLoading(false);
      return;
    }

    let cancelled = false;
    async function verifyOrder() {
      setLoading(true);
      setErrorMsg('');
      try {
        const res = await pollKelviqOrder(orderNumber, 6, 1200);
        if (!cancelled) {
          if (res) setOrderInfo(res);
          else setErrorMsg('Order recorded. Provisioning may take a few seconds—check your Dashboard.');
        }
      } catch (err) {
        if (!cancelled) setErrorMsg(err.message || 'Could not verify order status.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    verifyOrder();
    return () => { cancelled = true; };
  }, [user, orderNumber, status]);

  const isCanceled = status === 'cancel';
  const isSuccess = status === 'success';
  const targetUrl = orderInfo?.launchUrl || '/dashboard';
  const isExternal = /^https?:\/\//i.test(targetUrl);

  return (
    <main className="portal-shell" style={{ paddingTop: 72, paddingBottom: 60 }}>
      <div style={{ maxWidth: 640, margin: '0 auto' }}>
        <div className="portal-pill portal-mono" style={{ marginBottom: 16 }}>KELVIQ CHECKOUT</div>

        {isCanceled ? (
          <div className="portal-card">
            <h1 style={{ fontSize: 32, margin: '0 0 12px' }}>Checkout cancelled</h1>
            <p style={{ color: '#a1a1aa', lineHeight: 1.6, marginBottom: 24 }}>
              No payment was collected. You can resume checkout anytime from the FFUFSA Products Catalog.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link to="/products" className="portal-btn portal-btn--primary">Back to Products →</Link>
              <Link to="/dashboard" className="portal-btn">Go to Dashboard</Link>
            </div>
          </div>
        ) : isSuccess ? (
          <div className="portal-card">
            <div className="portal-mono" style={{ fontSize: 11, color: '#86efac', marginBottom: 10 }}>
              {loading ? 'CONFIRMING PAYMENT...' : orderInfo?.isCompleted ? 'SUBSCRIPTION ACTIVE' : 'ORDER RECEIVED'}
            </div>
            <h1 style={{ fontSize: 32, margin: '0 0 12px' }}>
              {loading
                ? 'Provisioning your workspace...'
                : orderInfo?.isCompleted
                ? `Welcome to ${orderInfo.planName || 'your workspace'}`
                : 'Thanks — activating your access'}
            </h1>
            <p style={{ color: '#a1a1aa', lineHeight: 1.6, marginBottom: 22 }}>
              {loading
                ? 'Confirming your Kelviq checkout and preparing your isolated tenant database.'
                : errorMsg || `Order ${orderNumber} is confirmed. Your cloud workspace is ready to use.`}
            </p>

            {orderNumber && (
              <div style={{ background: '#07090e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: '14px 16px', marginBottom: 24, fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: '#a1a1aa' }}>Order Reference</span>
                  <strong className="portal-mono">{orderNumber}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#a1a1aa' }}>Status</span>
                  <strong style={{ textTransform: 'capitalize' }}>
                    {loading ? 'Verifying...' : orderInfo?.paymentStatus || 'Completed'}
                  </strong>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {isExternal ? (
                <a href={targetUrl} target="_blank" rel="noopener noreferrer" className="portal-btn portal-btn--primary">
                  Launch {orderInfo?.planName || 'Workspace'} →
                </a>
              ) : (
                <Link to={targetUrl} className="portal-btn portal-btn--primary">Open Dashboard →</Link>
              )}
              <Link to="/dashboard" className="portal-btn">Go to Dashboard</Link>
            </div>
          </div>
        ) : (
          <div className="portal-card">
            <h1 style={{ fontSize: 30, margin: '0 0 12px' }}>Choose a Business System</h1>
            <p style={{ color: '#a1a1aa', lineHeight: 1.6, marginBottom: 24 }}>
              All subscriptions and workspaces are managed securely through Kelviq on FFUFSA.
            </p>
            <Link to="/products" className="portal-btn portal-btn--primary">
              Browse FFUFSA Products →
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
