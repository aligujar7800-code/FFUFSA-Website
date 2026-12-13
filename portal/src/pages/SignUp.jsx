import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function SignUp() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submittedEmail, setSubmittedEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState('');

  const navigate = useNavigate();
  const { signup } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      const res = await signup(fullName, email, password);
      if (res && res.requiresEmailVerification) setSubmittedEmail(email.trim());
      else navigate('/products');
    } catch (err) {
      setError(err.message || 'Failed to create account.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!submittedEmail) return;
    setResending(true);
    setResendMsg('');
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: submittedEmail }),
      });
      const data = await res.json();
      setResendMsg(data.message || 'Verification link resent! Check your inbox.');
    } catch {
      setResendMsg('Failed to resend. Please try again.');
    } finally {
      setResending(false);
    }
  };

  if (submittedEmail) {
    return (
      <section style={{ minHeight: '78vh', display: 'grid', placeItems: 'center', padding: '60px 24px' }}>
        <div className="portal-card" style={{ width: '100%', maxWidth: 460, textAlign: 'center' }}>
          <div className="portal-pill portal-mono" style={{ marginBottom: 14, color: '#aaddff' }}>Verification Link Sent</div>
          <h1 style={{ fontSize: 30, margin: '0 0 12px' }}>Check your inbox.</h1>
          <p style={{ color: '#a1a1aa', fontSize: 14, lineHeight: 1.6, marginBottom: 22 }}>
            We sent an activation link to <strong style={{ color: '#ffffff' }}>{submittedEmail}</strong>. Verify your email before signing in.
          </p>
          {resendMsg && <div style={{ background: 'rgba(134,239,172,0.12)', border: '1px solid rgba(134,239,172,0.35)', color: '#86efac', padding: 10, borderRadius: 10, fontSize: 13, marginBottom: 14 }}>{resendMsg}</div>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Link to={`/login?email=${encodeURIComponent(submittedEmail)}`} className="portal-btn portal-btn--primary">
              Go to Log In →
            </Link>
            <button type="button" onClick={handleResend} disabled={resending} className="portal-btn">
              {resending ? 'Sending link...' : 'Resend Verification Link'}
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section style={{ minHeight: '78vh', display: 'grid', placeItems: 'center', padding: '60px 24px' }}>
      <div className="portal-card" style={{ width: '100%', maxWidth: 450 }}>
        <div className="portal-mono" style={{ fontSize: 11, color: '#a1a1aa', textAlign: 'center', textTransform: 'uppercase', marginBottom: 10 }}>
          FFUFSA Workspace Account
        </div>
        <h1 style={{ fontSize: 32, textAlign: 'center', margin: '0 0 10px', fontWeight: 600 }}>Create your account.</h1>
        <p style={{ textAlign: 'center', color: '#a1a1aa', fontSize: 13.5, marginBottom: 24 }}>
          One FFUFSA account manages all of your cloud POS &amp; ERP subscriptions.
        </p>

        {error && <div style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5', padding: 10, borderRadius: 10, fontSize: 13, marginBottom: 16, textAlign: 'center' }}>{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <input placeholder="Full name" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} required className="portal-input" />
          <input placeholder="Work email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="portal-input" />
          <input placeholder="Password (min 6 chars)" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="portal-input" />
          <button type="submit" className="portal-btn portal-btn--primary" disabled={loading} style={{ marginTop: 6 }}>
            {loading ? 'Creating account...' : 'Create account →'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: '#a1a1aa' }}>
          Already have an account? <Link to="/login" style={{ color: '#ffffff' }}>Log in</Link>
        </div>
      </div>
    </section>
  );
}
