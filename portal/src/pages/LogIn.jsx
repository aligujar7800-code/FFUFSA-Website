import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LogIn() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { login, verifyWeeklyCode } = useAuth();

  const redirectTo = searchParams.get('redirect') || '/products';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const [verifiedBanner, setVerifiedBanner] = useState(false);
  const [resetBanner, setResetBanner] = useState(false);

  const [weeklyChallenge, setWeeklyChallenge] = useState(null);
  const [otpCode, setOtpCode] = useState('');
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendOtpLoading, setResendOtpLoading] = useState(false);
  const [resendOtpMsg, setResendOtpMsg] = useState('');
  const [resendingVerification, setResendingVerification] = useState(false);
  const [resendVerificationMsg, setResendVerificationMsg] = useState('');

  useEffect(() => {
    if (searchParams.get('verified') === 'true') setVerifiedBanner(true);
    if (searchParams.get('reset') === 'true') setResetBanner(true);
    const emailParam = searchParams.get('email');
    if (emailParam) setEmail(emailParam);
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setErrorCode('');
    setResendVerificationMsg('');
    setLoading(true);
    try {
      const res = await login(email, password);
      if (res && res.requiresWeeklyVerification) {
        setWeeklyChallenge({ challengeToken: res.challengeToken, maskedEmail: res.maskedEmail || email });
        setOtpCode('');
      } else {
        navigate(redirectTo);
      }
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
      setErrorCode(err.code || '');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otpCode.trim() || otpCode.trim().length < 6) {
      setError('Please enter the full 6-digit code sent to your email.');
      return;
    }
    setVerifyingOtp(true);
    setError('');
    setResendOtpMsg('');
    try {
      await verifyWeeklyCode(weeklyChallenge.challengeToken, otpCode.trim());
      navigate(redirectTo);
    } catch (err) {
      setError(err.message || 'Failed to verify 6-digit code.');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleResendWeeklyOtp = async () => {
    if (!weeklyChallenge?.challengeToken) return;
    setResendOtpLoading(true);
    setResendOtpMsg('');
    setError('');
    try {
      const res = await fetch('/api/auth/resend-weekly-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeToken: weeklyChallenge.challengeToken }),
      });
      const data = await res.json();
      if (res.ok && data.success) setResendOtpMsg('A new 6-digit code has been sent to your email.');
      else setError(data.error || 'Failed to resend code.');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setResendOtpLoading(false);
    }
  };

  const handleResendEmailVerification = async () => {
    if (!email) return;
    setResendingVerification(true);
    setResendVerificationMsg('');
    try {
      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      setResendVerificationMsg(data.message || 'Verification link resent! Check your inbox.');
    } catch {
      setResendVerificationMsg('Failed to resend. Please try again.');
    } finally {
      setResendingVerification(false);
    }
  };

  if (weeklyChallenge) {
    return (
      <section style={{ minHeight: '78vh', display: 'grid', placeItems: 'center', padding: '60px 24px' }}>
        <div className="portal-card" style={{ width: '100%', maxWidth: 440, textAlign: 'center' }}>
          <div className="portal-pill portal-mono" style={{ marginBottom: 14, color: '#93c5fd' }}>Weekly 2FA Security</div>
          <h1 style={{ fontSize: 28, margin: '0 0 10px' }}>Enter Security Code</h1>
          <p style={{ color: '#a1a1aa', fontSize: 13.5, lineHeight: 1.6, marginBottom: 22 }}>
            We sent a 6-digit code to <strong style={{ color: '#ffffff' }}>{weeklyChallenge.maskedEmail}</strong>.
          </p>
          {error && <div style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5', padding: 10, borderRadius: 10, fontSize: 13, marginBottom: 14 }}>{error}</div>}
          {resendOtpMsg && <div style={{ background: 'rgba(134,239,172,0.12)', border: '1px solid rgba(134,239,172,0.35)', color: '#86efac', padding: 10, borderRadius: 10, fontSize: 13, marginBottom: 14 }}>{resendOtpMsg}</div>}
          <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <input
              placeholder="000000"
              type="text"
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
              required
              autoFocus
              className="portal-input"
              style={{ fontSize: 26, fontWeight: 700, letterSpacing: '0.3em', textAlign: 'center', fontFamily: 'monospace' }}
            />
            <button type="submit" className="portal-btn portal-btn--primary" disabled={verifyingOtp || otpCode.length < 6}>
              {verifyingOtp ? 'Verifying...' : 'Verify & Continue →'}
            </button>
          </form>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 20, fontSize: 13 }}>
            <button type="button" onClick={handleResendWeeklyOtp} disabled={resendOtpLoading} style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer', padding: 0 }}>
              {resendOtpLoading ? 'Resending...' : 'Resend code'}
            </button>
            <button type="button" onClick={() => { setWeeklyChallenge(null); setError(''); }} style={{ background: 'none', border: 'none', color: '#a1a1aa', cursor: 'pointer', padding: 0 }}>
              Use another account
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section style={{ minHeight: '78vh', display: 'grid', placeItems: 'center', padding: '60px 24px' }}>
      <div className="portal-card" style={{ width: '100%', maxWidth: 430 }}>
        <div className="portal-mono" style={{ fontSize: 11, color: '#a1a1aa', textAlign: 'center', textTransform: 'uppercase', marginBottom: 10 }}>
          FFUFSA Account
        </div>
        <h1 style={{ fontSize: 34, textAlign: 'center', margin: '0 0 24px', fontWeight: 600 }}>Welcome back.</h1>

        {verifiedBanner && <div style={{ background: 'rgba(134,239,172,0.12)', border: '1px solid rgba(134,239,172,0.35)', color: '#86efac', padding: 12, borderRadius: 10, fontSize: 13, marginBottom: 16, textAlign: 'center' }}>✓ Email verified! Sign in below.</div>}
        {resetBanner && <div style={{ background: 'rgba(134,239,172,0.12)', border: '1px solid rgba(134,239,172,0.35)', color: '#86efac', padding: 12, borderRadius: 10, fontSize: 13, marginBottom: 16, textAlign: 'center' }}>✓ Password updated! Sign in with your new password.</div>}
        {error && <div style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5', padding: 10, borderRadius: 10, fontSize: 13, marginBottom: 14, textAlign: 'center' }}>{error}</div>}

        {errorCode === 'EMAIL_NOT_VERIFIED' && (
          <div style={{ marginBottom: 16, textAlign: 'center' }}>
            {resendVerificationMsg ? (
              <div style={{ fontSize: 13, color: '#86efac' }}>{resendVerificationMsg}</div>
            ) : (
              <button type="button" onClick={handleResendEmailVerification} disabled={resendingVerification} style={{ background: 'none', border: 'none', color: '#aaddff', textDecoration: 'underline', cursor: 'pointer', fontSize: 13 }}>
                {resendingVerification ? 'Sending link...' : 'Resend verification link'}
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <input placeholder="Work email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="portal-input" />
          <input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="portal-input" />
          <button type="submit" className="portal-btn portal-btn--primary" disabled={loading} style={{ marginTop: 6 }}>
            {loading ? 'Signing in...' : 'Continue →'}
          </button>
        </form>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 20, fontSize: 13 }}>
          <Link to="/forgot-password" style={{ color: '#a1a1aa' }}>Forgot password?</Link>
          <Link to="/signup" style={{ color: '#ffffff' }}>Create an account →</Link>
        </div>
      </div>
    </section>
  );
}
