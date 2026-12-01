"use client";

import { useState, useEffect } from 'react';
import { ShieldAlert, UserPlus, Trash2, ArrowLeft, Users, CheckCircle, XCircle } from 'lucide-react';
import Link from 'next/link';

export default function AdminPage() {
  const [currentUser, setCurrentUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [allowedUsers, setAllowedUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [newEmail, setNewEmail] = useState('');
  const [adding, setAdding] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', message }

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => {
        setCurrentUser(data.user);
        setLoadingUser(false);
      })
      .catch(() => setLoadingUser(false));
  }, []);

  useEffect(() => {
    if (!currentUser?.isAdmin) return;
    fetch('/api/admin/allowed-users')
      .then(res => (res.ok ? res.json() : null))
      .then(data => { if (data) setAllowedUsers(data); })
      .catch(err => console.error('Failed to load allowed users:', err))
      .finally(() => setLoadingUsers(false));
  }, [currentUser]);

  const fetchAllowedUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await fetch('/api/admin/allowed-users');
      if (res.ok) {
        const data = await res.json();
        setAllowedUsers(data);
      }
    } catch (err) {
      console.error('Failed to load allowed users:', err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newEmail.trim()) return;

    setAdding(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/allowed-users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newEmail.trim() }),
      });
      const data = await res.json();

      if (res.ok) {
        setFeedback({ type: 'success', message: `${newEmail.trim()} has been added to the allowed list.` });
        setNewEmail('');
        fetchAllowedUsers();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Failed to add user.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error. Please try again.' });
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (email) => {
    if (!confirm(`Remove ${email} from the allowed list? They will no longer be able to log in or submit conflicts.`)) return;

    setFeedback(null);
    try {
      const res = await fetch('/api/admin/allowed-users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();

      if (res.ok) {
        setFeedback({ type: 'success', message: `${email} has been removed.` });
        fetchAllowedUsers();
      } else {
        setFeedback({ type: 'error', message: data.error || 'Failed to remove user.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error. Please try again.' });
    }
  };

  if (loadingUser) {
    return (
      <div className="animate-fade-in" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <p style={{ color: 'var(--text-muted)' }}>Loading...</p>
      </div>
    );
  }

  if (!currentUser || !currentUser.isAdmin) {
    return (
      <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '1.5rem' }}>
        <div style={{ background: 'rgba(239, 68, 68, 0.1)', padding: '1.5rem', borderRadius: '1rem', border: '1px solid rgba(239, 68, 68, 0.3)', textAlign: 'center', maxWidth: '420px' }}>
          <ShieldAlert size={48} color="var(--danger-color)" style={{ marginBottom: '1rem' }} />
          <h2 style={{ color: 'var(--danger-color)', marginBottom: '0.5rem' }}>Access Denied</h2>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            This page is restricted to administrators. Please sign in with an admin account.
          </p>
        </div>
        <Link href="/" className="btn btn-outline" style={{ gap: '0.5rem' }}>
          <ArrowLeft size={16} /> Back to Calendar
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '700px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: 'linear-gradient(135deg, var(--primary-color), var(--secondary-color))', padding: '0.75rem', borderRadius: '0.75rem' }}>
            <Users size={28} color="white" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>Manage Allowed Users</h1>
            <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.9rem' }}>
              Only emails on this list can sign in and submit conflicts.
            </p>
          </div>
        </div>
        <Link href="/" className="btn btn-outline" style={{ gap: '0.5rem' }}>
          <ArrowLeft size={16} /> Calendar
        </Link>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '0.85rem 1.25rem',
            borderRadius: '0.75rem',
            background: feedback.type === 'success' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
            border: `1px solid ${feedback.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
            animation: 'fadeIn 0.3s ease',
          }}
        >
          {feedback.type === 'success'
            ? <CheckCircle size={18} color="var(--accent-color)" />
            : <XCircle size={18} color="var(--danger-color)" />}
          <span style={{
            fontSize: '0.9rem',
            fontWeight: 500,
            color: feedback.type === 'success' ? 'var(--accent-color)' : 'var(--danger-color)'
          }}>
            {feedback.message}
          </span>
        </div>
      )}

      {/* Add User Form */}
      <div className="glass-panel">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: 0, marginBottom: '1rem', color: 'var(--accent-color)' }}>
          <UserPlus size={20} />
          Add Allowed User
        </h3>
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <input
            className="input-field"
            type="email"
            placeholder="Enter a Google account email..."
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            required
            style={{ flex: '1 1 250px', minWidth: 0 }}
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={adding || !newEmail.trim()}
            style={{ whiteSpace: 'nowrap' }}
          >
            <UserPlus size={16} />
            {adding ? 'Adding...' : 'Add Email'}
          </button>
        </form>
      </div>

      {/* Allowed Users List */}
      <div className="glass-panel">
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: 0, marginBottom: '1.25rem' }}>
          <ShieldAlert size={20} color="var(--secondary-color)" />
          Allowed Users ({allowedUsers.length})
        </h3>

        {loadingUsers ? (
          <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Loading users...</p>
        ) : allowedUsers.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No users on the allowed list yet. Add one above.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {allowedUsers.map((u) => {
              const isCurrentUser = u.email.toLowerCase() === currentUser.email.toLowerCase();
              return (
                <div
                  key={u.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.85rem 1rem',
                    borderRadius: '0.6rem',
                    background: 'rgba(15, 23, 42, 0.5)',
                    border: `1px solid ${isCurrentUser ? 'rgba(109, 40, 217, 0.3)' : 'var(--surface-border)'}`,
                    gap: '1rem',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                    <span style={{ fontWeight: 600, fontSize: '0.95rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {u.email}
                      {isCurrentUser && (
                        <span style={{
                          marginLeft: '0.5rem',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          color: 'var(--primary-color)',
                          background: 'rgba(109, 40, 217, 0.15)',
                          padding: '0.15rem 0.5rem',
                          borderRadius: '9999px',
                          verticalAlign: 'middle',
                        }}>
                          YOU
                        </span>
                      )}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Added by {u.added_by} · {new Date(u.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  {!isCurrentUser && (
                    <button
                      onClick={() => handleRemove(u.email)}
                      title={`Remove ${u.email}`}
                      style={{
                        background: 'rgba(239, 68, 68, 0.1)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        padding: '0.5rem',
                        borderRadius: '0.5rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        flexShrink: 0,
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'rgba(239, 68, 68, 0.25)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
                      }}
                    >
                      <Trash2 size={16} color="var(--danger-color)" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
