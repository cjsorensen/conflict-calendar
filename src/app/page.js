"use client";

import { useState, useEffect } from 'react';
import { Calendar, UserPlus, LogIn, LogOut, ShieldAlert, Mail, Users } from "lucide-react";
import { format } from 'date-fns';
import CalendarView from '@/components/CalendarView';
import ConflictModal from '@/components/ConflictModal';
import DayDetail from '@/components/DayDetail';
import Link from 'next/link';

export default function Home() {
  const [currentUser, setCurrentUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedDayEvents, setSelectedDayEvents] = useState([]);
  const [selectedDayConflicts, setSelectedDayConflicts] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [conflictsVersion, setConflictsVersion] = useState(0);

  // Administrative SMTP state
  const [sendingReport, setSendingReport] = useState(false);
  const [reportStatus, setReportStatus] = useState('');
  const [authError, setAuthError] = useState(null);

  // Fetch active Google session on mount
  useEffect(() => {
    // Check URL for auth errors
    const params = new URLSearchParams(window.location.search);
    const error = params.get('error');
    if (error === 'not_allowed') {
      // The URL is only readable in the browser, so this has to run after mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAuthError('Your Google account is not on the approved list. Contact an administrator to request access.');
      // Clean URL
      window.history.replaceState({}, '', '/');
    }

    fetch('/api/auth/me')
      .then(res => res.json())
      .then(data => {
        setCurrentUser(data.user);
        setLoadingUser(false);
      })
      .catch(err => {
        console.error('Failed to load user session:', err);
        setLoadingUser(false);
      });
  }, [refreshKey]);

  const handleDayClick = (date, events, conflicts) => {
    setSelectedDate(date);
    setSelectedDayEvents(events);
    setSelectedDayConflicts(conflicts);
    setReportStatus(''); // Clear report status on date change
  };

  // After a delete, drop it from the open day panel and reload the calendar's
  // conflicts without jumping back to the current month.
  const handleConflictDeleted = (id) => {
    setSelectedDayConflicts(prev => prev.filter(c => c.id !== id));
    setConflictsVersion(prev => prev + 1);
  };

  // After adding a conflict, reload the calendar and, if the day panel is open
  // on that date, show the new conflict there right away.
  const handleConflictSuccess = (created) => {
    setRefreshKey(prev => prev + 1);
    setConflictsVersion(prev => prev + 1);
    if (created && selectedDate && created.date_str === format(selectedDate, 'yyyy-MM-dd')) {
      setSelectedDayConflicts(prev => [...prev, created]);
    }
  };

  // Triggers immediate administrative email report
  const handleEmailReport = async () => {
    if (!selectedDate) return;
    setSendingReport(true);
    setReportStatus('Preparing and mailing report...');

    const dateStr = format(selectedDate, 'yyyy-MM-dd');

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: dateStr })
      });

      const data = await res.json();
      if (res.ok) {
        setReportStatus(`Report successfully emailed! Sent ${data.count} conflict(s).`);
      } else {
        setReportStatus(`Failed to send email: ${data.error || 'Server error'}`);
      }
    } catch (err) {
      console.error('Failed to trigger email report:', err);
      setReportStatus('Failed to send email due to network error.');
    } finally {
      setSendingReport(false);
    }
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', minHeight: 'calc(100vh - 4rem)' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: 'var(--primary-color)', padding: '0.75rem', borderRadius: '0.75rem' }}>
            <Calendar size={28} color="white" />
          </div>
          <div>
            <h1>EHS Chicago Conflicts Calendar</h1>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>Sync your conflicts for upcoming rehearsals</p>
          </div>
        </div>

        {/* Navigation Auth Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {loadingUser ? (
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Checking session...</span>
          ) : currentUser ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {currentUser.avatar ? (
                  <img src={currentUser.avatar} alt={currentUser.name} style={{ width: '32px', height: '32px', borderRadius: '50%', border: '1.5px solid var(--primary-color)' }} />
                ) : (
                  <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: 'var(--primary-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '0.8rem' }}>
                    {currentUser.name.charAt(0)}
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: '600', lineHeight: 1.2 }}>{currentUser.name}</span>
                  {currentUser.isAdmin && (
                    <span style={{ fontSize: '0.7rem', color: 'var(--secondary-color)', fontWeight: 'bold' }}>Director / Admin</span>
                  )}
                </div>
              </div>
              <a href="/api/auth/logout" className="btn btn-outline" style={{ fontSize: '0.8rem', padding: '0.4rem 0.8rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <LogOut size={14} />
                Log Out
              </a>
            </div>
          ) : (
            <a href="/api/auth/google" className="btn btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <LogIn size={16} />
              Login with Google
            </a>
          )}

          <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
            <UserPlus size={20} />
            Submit Conflict
          </button>
        </div>
      </header>

      {/* Auth error banner */}
      {authError && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '1rem 1.25rem',
            borderRadius: '0.75rem',
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            animation: 'fadeIn 0.3s ease',
          }}
        >
          <ShieldAlert size={20} color="var(--danger-color)" />
          <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--danger-color)', flex: 1 }}>
            {authError}
          </span>
          <button
            onClick={() => setAuthError(null)}
            style={{ color: 'var(--text-muted)', fontSize: '1.2rem', lineHeight: 1 }}
          >
            ×
          </button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: selectedDate ? '1fr 360px' : '1fr', gap: '2rem', flex: 1 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          <div>
            <CalendarView
              key={refreshKey}
              onDayClick={handleDayClick}
              activeDate={selectedDate}
              showConflicts={!loadingUser && !!currentUser?.canViewConflicts}
              conflictsVersion={conflictsVersion}
            />
          </div>

          {/* Administrative Panel (visible only to theater directors/admins) */}
          {currentUser && currentUser.isAdmin && (
            <div className="glass-panel" style={{ border: '1px solid rgba(236, 72, 153, 0.25)', animation: 'fadeIn 0.5s ease' }}>
              <h3 style={{ color: 'var(--secondary-color)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem', marginTop: 0 }}>
                <ShieldAlert size={20} />
                Director Administrative Console
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: 0 }}>
                Select any rehearsal date on the calendar. You can instantly trigger an HTML conflict report emailed directly to all configured staff subscribers.
              </p>

              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '1.25rem', flexWrap: 'wrap' }}>
                <button
                  className="btn btn-primary"
                  disabled={!selectedDate || sendingReport}
                  onClick={handleEmailReport}
                  style={{ background: 'linear-gradient(135deg, var(--secondary-color), #f43f5e)', padding: '0.65rem 1.25rem' }}
                >
                  <Mail size={16} />
                  {sendingReport
                    ? 'Sending email report...'
                    : selectedDate
                      ? `Email Conflict Report for ${format(selectedDate, 'MMM d, yyyy')}`
                      : 'Select a date on calendar to email report'}
                </button>

                <Link href="/admin" className="btn btn-outline" style={{ gap: '0.5rem', fontSize: '0.85rem' }}>
                  <Users size={16} />
                  Manage Allowed Users
                </Link>

                {reportStatus && (
                  <span style={{
                    fontSize: '0.85rem',
                    color: reportStatus.includes('successfully') ? 'var(--accent-color)' : 'var(--danger-color)',
                    fontWeight: 'bold',
                    padding: '0.4rem 0.8rem',
                    background: reportStatus.includes('successfully') ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                    borderRadius: '4px'
                  }}>
                    {reportStatus}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {selectedDate && (
          <div>
            <DayDetail
              date={selectedDate}
              events={selectedDayEvents}
              conflicts={selectedDayConflicts}
              showConflicts={!!currentUser?.canViewConflicts}
              currentUser={currentUser}
              onConflictDeleted={handleConflictDeleted}
              onClose={() => setSelectedDate(null)}
            />
          </div>
        )}
      </div>

      <ConflictModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        prefilledDate={selectedDate}
        currentUser={currentUser}
        onSuccess={handleConflictSuccess}
      />
    </div>
  );
}
