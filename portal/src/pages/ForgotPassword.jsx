import React, { useState } from 'react';
import { Link } from 'react-router-dom';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed.');
      setSubmitted(true);
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section style={{ minHeight: '78vh', display: 'grid', placeItems: 'center', padding: '60px 24px' }}>
      <div className="portal-card" style={{ width: '100%', maxWidth: 440 }}>
        {submitted ? (
          <div style={{ textAlign: 'center' }}>
            <div className="portal-pill portal-mono" style={{ marginBottom: 14 }}>Link Dispatched</div>
            <h1 style={{ fontSize: 28, margin: '0 0 12px' }}>Check your inbox</h1>
            <p style={{ color: '#a1a1aa', fontSize: 14, lineHeight: 1.6, marginBottom: 24 }}>
              If an account exists for <strong style={{ color: '#ffffff' }}>{email}</strong>, a password reset link has been sent.
            </p>
            <Link to="/login" className="portal-btn portal-btn--primary" style={{ width: '100%' }}>
              Back to Log In →
            </Link>
          </div>
        ) : (
          <>
            <div className="portal-mono" style={{ fontSize: 11, color: '#a1a1aa', textTransform: 'uppercase', marginBottom: 10 }}>Account Recovery</div>
            <h1 style={{ fontSize: 30, margin: '0 0 10px' }}>Reset password</h1>
            <p style={{ color: '#a1a1aa', fontSize: 14, marginBottom: 22 }}>Enter your FFUFSA email address to receive a reset link.</p>
            {error && <div style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5', padding: 10, borderRadius: 10, fontSize: 13, marginBottom: 14 }}>{error}</div>}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <input type="email" required placeholder="name@example.com" className="portal-input" value={email} onChange={(e) => setEmail(e.target.value)} />
              <button type="submit" disabled={loading} className="portal-btn portal-btn--primary">
                {loading ? 'Sending link...' : 'Send reset link →'}
              </button>
            </form>
            <div style={{ textAlign: 'center', marginTop: 18, fontSize: 13 }}>
              <Link to="/login" style={{ color: '#a1a1aa' }}>Back to Log In</Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
