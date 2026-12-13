import React, { useEffect, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [error, setError] = useState('');
  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState('');

  useEffect(() => {
    if (!token) {
      setError('No verification token provided in link.');
      setLoading(false);
      return;
    }
    fetch(`/api/auth/verify-email?token=${encodeURIComponent(token.trim())}`)
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (ok && d.success) {
          setVerified(true);
          setUserEmail(d.email || '');
          setTimeout(() => navigate(`/login?verified=true&email=${encodeURIComponent(d.email || '')}`), 2800);
        } else {
          setError(d.error || 'Failed to verify email.');
          if (d.email) setResendEmail(d.email);
        }
      })
      .catch(() => setError('Network error. Please try again.'))
      .finally(() => setLoading(false));
  }, [token, navigate]);

  const handleResend = async (e) => {
    e.preventDefault();
    if (!resendEmail.trim()) return;
    setResending(true);
    setResendMsg('');
    setError('');
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resendEmail.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.success) setResendMsg(data.message || 'Verification link sent!');
      else setError(data.error || 'Failed to resend.');
    } catch {
      setError('Network error.');
    } finally {
      setResending(false);
    }
  };

  return (
    <section style={{ minHeight: '78vh', display: 'grid', placeItems: 'center', padding: '60px 24px' }}>
      <div className="portal-card" style={{ width: '100%', maxWidth: 450, textAlign: 'center' }}>
        {loading && (
          <>
            <h1 style={{ fontSize: 26, margin: '0 0 10px' }}>Verifying your email...</h1>
            <p style={{ color: '#a1a1aa', fontSize: 14 }}>Confirming your FFUFSA account activation.</p>
          </>
        )}
        {!loading && verified && (
          <>
            <div className="portal-pill portal-pill--active" style={{ marginBottom: 14 }}>Account Activated</div>
            <h1 style={{ fontSize: 30, margin: '0 0 12px' }}>Email Verified!</h1>
            <p style={{ color: '#a1a1aa', fontSize: 14, lineHeight: 1.6, marginBottom: 24 }}>
              Your email <strong style={{ color: '#ffffff' }}>{userEmail}</strong> is verified. Redirecting to Log In...
            </p>
            <Link to={`/login?verified=true&email=${encodeURIComponent(userEmail)}`} className="portal-btn portal-btn--primary" style={{ width: '100%' }}>
              Continue to Log In →
            </Link>
          </>
        )}
        {!loading && !verified && (
          <>
            <div className="portal-pill portal-pill--danger" style={{ marginBottom: 14 }}>Verification Failed</div>
            <h1 style={{ fontSize: 28, margin: '0 0 12px' }}>Link Invalid or Expired</h1>
            <p style={{ color: '#a1a1aa', fontSize: 14, lineHeight: 1.6, marginBottom: 22 }}>{error}</p>
            {resendMsg ? (
              <div style={{ color: '#86efac', fontSize: 13, marginBottom: 16 }}>{resendMsg}</div>
            ) : (
              <form onSubmit={handleResend} style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
                <input type="email" placeholder="Registered email" value={resendEmail} onChange={(e) => setResendEmail(e.target.value)} required className="portal-input" />
                <button type="submit" disabled={resending} className="portal-btn portal-btn--primary">
                  {resending ? 'Sending...' : 'Resend Verification Email →'}
                </button>
              </form>
            )}
            <Link to="/login" style={{ fontSize: 13, color: '#a1a1aa' }}>Back to Log In</Link>
          </>
        )}
      </div>
    </section>
  );
}
