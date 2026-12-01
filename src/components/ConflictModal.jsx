"use client";

import { useState } from 'react';
import { format } from 'date-fns';
import { X, LogIn } from 'lucide-react';

export default function ConflictModal({ isOpen, onClose, prefilledDate, currentUser, onSuccess }) {
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(prefilledDate ? format(prefilledDate, 'yyyy-MM-dd') : '');
  const [isAllDay, setIsAllDay] = useState(true);
  const [startTime, setStartTime] = useState('17:00');
  const [endTime, setEndTime] = useState('20:00');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Prefill date when date prop changes (adjusting state during render,
  // as React recommends, instead of in an effect).
  const [prevPrefilledDate, setPrevPrefilledDate] = useState(prefilledDate);
  if (prefilledDate !== prevPrefilledDate) {
    setPrevPrefilledDate(prefilledDate);
    if (prefilledDate) {
      setDate(format(prefilledDate, 'yyyy-MM-dd'));
    }
  }

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    
    setIsSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/conflicts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          date_str: date, 
          is_all_day: isAllDay ? 1 : 0, 
          start_time: isAllDay ? null : startTime, 
          end_time: isAllDay ? null : endTime, 
          reason 
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to submit conflict');
      }

      const created = await res.json().catch(() => null);
      setReason('');
      onSuccess(created);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.6)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 50
    }}>
      <div className="glass-panel animate-fade-in" style={{ width: '100%', maxWidth: '500px', padding: '2rem', position: 'relative' }}>
        <button 
          onClick={onClose} 
          style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', color: 'var(--text-muted)' }}
        >
          <X size={24} />
        </button>

        <h2 style={{ marginBottom: '1.5rem' }}>Submit a Conflict</h2>

        {error && <div style={{ background: 'var(--danger-color)', color: 'white', padding: '0.75rem', borderRadius: '0.5rem', marginBottom: '1rem' }}>{error}</div>}

        {!currentUser ? (
          <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              You must sign in with Google to enter your calendar conflicts.
            </p>
            <a href="/api/auth/google" className="btn btn-primary">
              <LogIn size={20} />
              Sign in with Google
            </a>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {/* Authenticated Actor profile view */}
            <div style={{ 
              background: 'rgba(255,255,255,0.03)', 
              padding: '0.75rem 1rem', 
              borderRadius: '0.5rem', 
              border: '1px solid var(--surface-border)', 
              marginBottom: '1.5rem', 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.75rem' 
            }}>
              {currentUser.avatar ? (
                <img src={currentUser.avatar} alt={currentUser.name} style={{ width: '36px', height: '36px', borderRadius: '50%' }} />
              ) : (
                <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--primary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                  {currentUser.name.charAt(0)}
                </div>
              )}
              <div>
                <div style={{ fontWeight: '600', fontSize: '0.925rem' }}>{currentUser.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{currentUser.email}</div>
              </div>
            </div>

            <div className="input-group">
              <label className="input-label">Conflict Date</label>
              <input 
                type="date" 
                className="input-field" 
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            {/* Time Window Choice */}
            <div className="input-group" style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontWeight: '500', fontSize: '0.9rem' }}>
                <input 
                  type="checkbox" 
                  checked={isAllDay} 
                  onChange={(e) => setIsAllDay(e.target.checked)} 
                  style={{ width: '18px', height: '18px', accentColor: 'var(--primary-color)' }}
                />
                This is an All-Day conflict
              </label>
            </div>

            {!isAllDay && (
              <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.25rem' }}>
                <div className="input-group" style={{ flex: 1, marginBottom: 0 }}>
                  <label className="input-label">Start Time</label>
                  <input 
                    type="time" 
                    className="input-field" 
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required={!isAllDay}
                  />
                </div>
                <div className="input-group" style={{ flex: 1, marginBottom: 0 }}>
                  <label className="input-label">End Time</label>
                  <input 
                    type="time" 
                    className="input-field" 
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required={!isAllDay}
                  />
                </div>
              </div>
            )}

            <div className="input-group">
              <label className="input-label">Reason (Optional)</label>
              <textarea 
                className="input-field" 
                placeholder="e.g. Work commitment, flight, school exam"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
              <button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                {isSubmitting ? 'Submitting...' : 'Confirm Conflict'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
