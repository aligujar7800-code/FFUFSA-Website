import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const [verifying, setVerifying] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [verifyError, setVerifyError] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) {
      setVerifying(false);
      setVerifyError('Missing password reset token.');
      return;
    }
    fetch(`/api/auth/verify-reset-token?token=${encodeURIComponent(token)}`)
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (ok && d.valid) {
          setTokenValid(true);
          setUserEmail(d.email || '');
        } else {
          setVerifyError(d.error || 'Reset link is invalid or expired.');
        }
      })
      .catch(() => setVerifyError('Unable to verify reset link.'))
      .finally(() => setVerifying(false));
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    if (password.length < 8) {
      setFormError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update password.');
      setSuccess(true);
      setTimeout(() => navigate(`/login?reset=true&email=${encodeURIComponent(userEmail)}`), 2400);
    } catch (err) {
      setFormError(err.message || 'Failed to update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section style={{ minHeight: '78vh', display: 'grid', placeItems: 'center', padding: '60px 24px' }}>
      <div className="portal-card" style={{ width: '100%', maxWidth: 440 }}>
        {verifying ? (
          <div style={{ textAlign: 'center' }}>
            <h1 style={{ fontSize: 22, margin: '0 0 8px' }}>Validating Security Token...</h1>
          </div>
        ) : !tokenValid ? (
          <div style={{ textAlign: 'center' }}>
            <div className="portal-pill portal-pill--danger" style={{ marginBottom: 14 }}>Link Expired</div>
            <h1 style={{ fontSize: 26, margin: '0 0 12px' }}>Unable to Reset Password</h1>
            <p style={{ color: '#a1a1aa', fontSize: 14, marginBottom: 20 }}>{verifyError}</p>
            <Link to="/forgot-password" className="portal-btn portal-btn--primary" style={{ width: '100%' }}>Request New Link →</Link>
          </div>
        ) : success ? (
          <div style={{ textAlign: 'center' }}>
            <div className="portal-pill portal-pill--active" style={{ marginBottom: 14 }}>Updated</div>
            <h1 style={{ fontSize: 26, margin: '0 0 12px' }}>Password Reset Successful</h1>
            <p style={{ color: '#a1a1aa', fontSize: 14, marginBottom: 20 }}>Redirecting to sign in...</p>
            <Link to={`/login?reset=true&email=${encodeURIComponent(userEmail)}`} className="portal-btn portal-btn--primary" style={{ width: '100%' }}>Go to Log In →</Link>
          </div>
        ) : (
          <>
            <h1 style={{ fontSize: 28, margin: '0 0 10px' }}>Choose new password</h1>
            <p style={{ color: '#a1a1aa', fontSize: 14, marginBottom: 20 }}>Account: <strong style={{ color: '#ffffff' }}>{userEmail}</strong></p>
            {formError && <div style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5', padding: 10, borderRadius: 10, fontSize: 13, marginBottom: 14 }}>{formError}</div>}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <input type="password" required placeholder="New password (min 8 chars)" className="portal-input" value={password} onChange={(e) => setPassword(e.target.value)} />
              <input type="password" required placeholder="Confirm new password" className="portal-input" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
              <button type="submit" disabled={submitting} className="portal-btn portal-btn--primary">
                {submitting ? 'Updating...' : 'Save New Password →'}
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
