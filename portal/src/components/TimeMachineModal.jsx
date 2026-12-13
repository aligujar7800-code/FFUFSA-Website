import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function TimeMachineModal({ isOpen, onClose, initialDatabase }) {
  const { user } = useAuth();
  const [loadingTools, setLoadingTools] = useState(true);
  const [tools, setTools] = useState([]);
  const [selectedDb, setSelectedDb] = useState('');
  const [timeline, setTimeline] = useState(null);

  const [targetDate, setTargetDate] = useState(() => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  });
  const [targetTime, setTargetTime] = useState(() => {
    const d = new Date(Date.now() - 15 * 60 * 1000);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });

  const [step, setStep] = useState('select');
  const [otpCode, setOtpCode] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [requestingOtp, setRequestingOtp] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [downloadingJson, setDownloadingJson] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!isOpen || !user) return;
    setErrorMsg('');
    setSuccessMsg('');
    setStep('select');
    setOtpCode('');

    const fetchTools = async () => {
      setLoadingTools(true);
      try {
        const res = await fetch('/api/time-machine/tools', { credentials: 'include' });
        const data = await res.json();
        if (data.success && data.databases?.length > 0) {
          setTools(data.databases);
          const match = initialDatabase && data.databases.find((d) => d.databaseName === initialDatabase);
          setSelectedDb(match ? match.databaseName : data.databases[0].databaseName);
        } else {
          setTools([]);
        }
      } catch {
        setErrorMsg('Failed to load registered workspaces.');
      } finally {
        setLoadingTools(false);
      }
    };

    fetchTools();
  }, [isOpen, user, initialDatabase]);

  useEffect(() => {
    if (!selectedDb) return;
    setErrorMsg('');
    fetch(`/api/time-machine/timeline?database=${encodeURIComponent(selectedDb)}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => { if (d.success) setTimeline(d); })
      .catch(() => null);
  }, [selectedDb]);

  if (!isOpen) return null;

  const applyPreset = (minutesAgo, customTime = null) => {
    const pad = (n) => String(n).padStart(2, '0');
    const now = new Date();
    if (customTime) {
      setTargetDate(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`);
      setTargetTime(customTime);
      return;
    }
    const target = new Date(now.getTime() - minutesAgo * 60 * 1000);
    setTargetDate(`${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())}`);
    setTargetTime(`${pad(target.getHours())}:${pad(target.getMinutes())}`);
  };

  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    if (!targetDate || !targetTime) {
      setErrorMsg('Please select a valid date and time.');
      return;
    }

    const [y, m, d] = targetDate.split('-').map(Number);
    const [hh, mm] = targetTime.split(':').map(Number);
    const targetDateObj = new Date(y, m - 1, d, hh, mm, 0);

    if (isNaN(targetDateObj.getTime())) {
      setErrorMsg('Please select a valid date and time.');
      return;
    }
    if (targetDateObj.getTime() > Date.now() + 5 * 60 * 1000) {
      setErrorMsg('You cannot rewind to a future date or time.');
      return;
    }

    setRequestingOtp(true);
    try {
      const res = await fetch('/api/time-machine/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          databaseName: selectedDb,
          targetTimestamp: targetDateObj.toISOString(),
          localFormatted: `${targetDate} ${targetTime}:00`,
          clientTimezoneOffset: targetDateObj.getTimezoneOffset(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to dispatch verification code.');
      setMaskedEmail(data.maskedEmail);
      setStep('otp');
    } catch (err) {
      setErrorMsg(err.message || 'Error requesting authorization code.');
    } finally {
      setRequestingOtp(false);
    }
  };

  const handleConfirmRestore = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    const cleanCode = otpCode.trim();
    if (!cleanCode || cleanCode.length !== 6) {
      setErrorMsg('Please enter the 6-digit verification code.');
      return;
    }

    setRestoring(true);
    const [y, m, d] = targetDate.split('-').map(Number);
    const [hh, mm] = targetTime.split(':').map(Number);
    const targetDateObj = new Date(y, m - 1, d, hh, mm, 0);

    try {
      const res = await fetch('/api/time-machine/confirm-restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          databaseName: selectedDb,
          code: cleanCode,
          targetTimestamp: !isNaN(targetDateObj.getTime()) ? targetDateObj.toISOString() : undefined,
          localFormatted: `${targetDate} ${targetTime}:00`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Database rollback failed.');
      setSuccessMsg(`Database successfully restored to ${data.restoredTo}!`);
      setStep('success');
      const tlRes = await fetch(`/api/time-machine/timeline?database=${encodeURIComponent(selectedDb)}`, { credentials: 'include' });
      const tlData = await tlRes.json();
      if (tlData.success) setTimeline(tlData);
    } catch (err) {
      setErrorMsg(err.message || 'Rollback execution failed.');
    } finally {
      setRestoring(false);
    }
  };

  const handleUndo = async () => {
    if (!timeline?.recentSafetyCheckpoint?.sessionId) return;
    setErrorMsg('');
    setUndoing(true);
    try {
      const res = await fetch('/api/time-machine/undo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          databaseName: selectedDb,
          safetySessionId: timeline.recentSafetyCheckpoint.sessionId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to undo rollback.');
      setSuccessMsg(data.message || 'Rollback undone successfully!');
      const tlRes = await fetch(`/api/time-machine/timeline?database=${encodeURIComponent(selectedDb)}`, { credentials: 'include' });
      const tlData = await tlRes.json();
      if (tlData.success) setTimeline(tlData);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to undo rollback.');
    } finally {
      setUndoing(false);
    }
  };

  const handleExportJson = () => {
    if (!selectedDb) return;
    setDownloadingJson(true);
    window.location.href = `/api/time-machine/export-json?database=${encodeURIComponent(selectedDb)}`;
    setTimeout(() => setDownloadingJson(false), 2000);
  };

  const selectedToolObj = tools.find((t) => t.databaseName === selectedDb);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(0, 0, 0, 0.72)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !restoring && !requestingOtp) onClose();
      }}
    >
      <div
        className="portal-card"
        style={{ width: '100%', maxWidth: 580, padding: 0, overflow: 'hidden', background: '#0c0e14', borderColor: 'rgba(255,255,255,0.16)' }}
      >
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid rgba(255,255,255,0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 600, color: '#ffffff' }}>Point-in-Time Restore</h2>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: '#a1a1aa' }}>
              30-day MySQL Time Machine with 6-digit email authorization
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={restoring || requestingOtp}
            style={{ background: 'transparent', border: 'none', color: '#a1a1aa', fontSize: 18, cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        <div style={{ padding: 24, maxHeight: '78vh', overflowY: 'auto' }}>
          {errorMsg && (
            <div style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.35)', borderRadius: 10, padding: '12px 14px', color: '#fca5a5', fontSize: 13, marginBottom: 18 }}>
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div style={{ background: 'rgba(134,239,172,0.12)', border: '1px solid rgba(134,239,172,0.35)', borderRadius: 10, padding: '12px 14px', color: '#86efac', fontSize: 13, marginBottom: 18 }}>
              {successMsg}
            </div>
          )}

          <div style={{ marginBottom: 18 }}>
            <label className="portal-mono" style={{ display: 'block', fontSize: 11, color: '#a1a1aa', textTransform: 'uppercase', marginBottom: 8 }}>
              Select Workspace Database
            </label>
            {loadingTools ? (
              <div style={{ fontSize: 13, color: '#a1a1aa' }}>Loading databases...</div>
            ) : tools.length === 0 ? (
              <div style={{ fontSize: 13, color: '#fcd34d', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.3)', padding: 12, borderRadius: 10 }}>
                No cloud workspaces found on your account yet.
              </div>
            ) : (
              <select
                value={selectedDb}
                onChange={(e) => {
                  setSelectedDb(e.target.value);
                  setStep('select');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className="portal-input"
              >
                {tools.map((t) => (
                  <option key={t.databaseName} value={t.databaseName} style={{ background: '#0c0e14' }}>
                    {t.friendlyToolName} — {t.businessName}
                  </option>
                ))}
              </select>
            )}
          </div>

          {timeline?.canUndo && step === 'select' && (
            <div style={{ background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 12, padding: '14px 16px', marginBottom: 18, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#fcd34d' }}>Safety Checkpoint Available</div>
                <div style={{ fontSize: 11.5, color: '#d4d4d8', marginTop: 2 }}>Revert to the pre-rollback state anytime.</div>
              </div>
              <button
                type="button"
                onClick={handleUndo}
                disabled={undoing}
                style={{ background: '#f59e0b', color: '#040508', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
              >
                {undoing ? 'Undoing...' : 'Undo Rollback'}
              </button>
            </div>
          )}

          {step === 'select' && (
            <>
              <div style={{ background: '#07090e', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, padding: 18, marginBottom: 20 }}>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 12 }}>Choose Point in Time</div>
                <div className="portal-grid-2" style={{ gap: 12, marginBottom: 14 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, color: '#a1a1aa', marginBottom: 6 }}>Target Date</label>
                    <input
                      type="date"
                      value={targetDate}
                      min={timeline?.earliestRecoverable ? timeline.earliestRecoverable.split('T')[0] : undefined}
                      max={timeline?.latestRecoverable ? timeline.latestRecoverable.split('T')[0] : undefined}
                      onChange={(e) => setTargetDate(e.target.value)}
                      className="portal-input"
                      style={{ colorScheme: 'dark', padding: '10px 12px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 11, color: '#a1a1aa', marginBottom: 6 }}>Target Time (24h)</label>
                    <input
                      type="time"
                      value={targetTime}
                      onChange={(e) => setTargetTime(e.target.value)}
                      className="portal-input"
                      style={{ colorScheme: 'dark', padding: '10px 12px' }}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <button type="button" onClick={() => applyPreset(15)} className="portal-btn" style={{ padding: '6px 12px', fontSize: 11 }}>15 Mins Ago</button>
                  <button type="button" onClick={() => applyPreset(60)} className="portal-btn" style={{ padding: '6px 12px', fontSize: 11 }}>1 Hour Ago</button>
                  <button type="button" onClick={() => applyPreset(null, '09:00')} className="portal-btn" style={{ padding: '6px 12px', fontSize: 11 }}>Today 9:00 AM</button>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <button type="button" onClick={handleExportJson} disabled={downloadingJson || !selectedDb} className="portal-btn">
                  {downloadingJson ? 'Preparing .json...' : 'Download Data (.json)'}
                </button>
                <button type="button" onClick={handleRequestOtp} disabled={requestingOtp || !selectedDb} className="portal-btn portal-btn--primary">
                  {requestingOtp ? 'Sending Code...' : 'Request Verification Code →'}
                </button>
              </div>
            </>
          )}

          {step === 'otp' && (
            <div style={{ textAlign: 'center', padding: '8px 0' }}>
              <h3 style={{ margin: '0 0 8px', fontSize: 18 }}>Enter 6-Digit Email Code</h3>
              <p style={{ margin: '0 0 20px', fontSize: 13, color: '#a1a1aa' }}>
                Sent to <strong style={{ color: '#ffffff' }}>{maskedEmail}</strong> to restore <strong>{selectedToolObj?.friendlyToolName}</strong> to <strong>{targetDate} {targetTime}</strong>.
              </p>
              <input
                type="text"
                maxLength={6}
                placeholder="000000"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
                className="portal-input"
                style={{ maxWidth: 260, textAlign: 'center', fontSize: 24, letterSpacing: '0.28em', fontFamily: 'monospace', marginBottom: 20 }}
              />
              <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
                <button type="button" onClick={() => setStep('select')} disabled={restoring} className="portal-btn">← Back</button>
                <button type="button" onClick={handleConfirmRestore} disabled={restoring || otpCode.length !== 6} className="portal-btn portal-btn--primary">
                  {restoring ? 'Rewinding...' : 'Confirm & Rewind'}
                </button>
              </div>
            </div>
          )}

          {step === 'success' && (
            <div style={{ textAlign: 'center', padding: '12px 0' }}>
              <h3 style={{ margin: '0 0 10px', fontSize: 19, color: '#86efac' }}>Database Restored</h3>
              <p style={{ margin: '0 0 22px', fontSize: 13, color: '#a1a1aa' }}>
                {selectedToolObj?.friendlyToolName} has been rewound to {targetDate} {targetTime}.
              </p>
              <button type="button" onClick={onClose} className="portal-btn portal-btn--primary">Done</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
