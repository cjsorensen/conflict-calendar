"use client";

import { X, Calendar as CalendarIcon, User, MessageCircle, Clock } from 'lucide-react';
import { format, parseISO } from 'date-fns';

export default function DayDetail({ date, events, conflicts, onClose, showConflicts = false }) {
  if (!date) return null;

  const formatConflictTime = (timeStr) => {
    if (!timeStr) return '';
    const [hours, minutes] = timeStr.split(':');
    const h = parseInt(hours, 10);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const displayHours = h % 12 || 12;
    return `${displayHours}:${minutes} ${ampm}`;
  };

  const formatEventTime = (startStr, endStr) => {
    if (!startStr) return '';
    if (!startStr.includes('T')) return 'All Day';

    try {
      const startDate = parseISO(startStr);
      const startFormatted = format(startDate, 'h:mm a');
      
      if (endStr && endStr.includes('T')) {
        const endDate = parseISO(endStr);
        const endFormatted = format(endDate, 'h:mm a');
        return `${startFormatted} – ${endFormatted}`;
      }
      return startFormatted;
    } catch {
      return '';
    }
  };

  return (
    <div className="glass-panel animate-fade-in" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexShrink: 0 }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
          <CalendarIcon size={20} color="var(--primary-color)" />
          {format(date, 'MMMM d, yyyy')}
        </h3>
        <button onClick={onClose} className="btn btn-outline" style={{ padding: '0.5rem', border: 'none' }}>
          <X size={20} />
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', paddingRight: '0.25rem' }}>
        <section style={{ marginBottom: '2rem' }}>
          <h4 style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>
            Scheduled Events ({events.length})
          </h4>
          {events.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No rehearsals or events scheduled.</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {events.map((evt, i) => {
                const timeLabel = formatEventTime(evt.start, evt.end);
                return (
                  <li key={i} style={{ 
                    background: 'rgba(16, 185, 129, 0.08)', 
                    padding: '0.85rem', 
                    borderRadius: '0.5rem', 
                    marginBottom: '0.75rem', 
                    borderLeft: '4px solid var(--accent-color)',
                    border: '1px solid rgba(16, 185, 129, 0.15)',
                    borderLeftWidth: '4px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.25rem' }}>
                      <strong style={{ fontSize: '0.95rem' }}>{evt.title}</strong>
                      {timeLabel && (
                        <span style={{ 
                          fontSize: '0.7rem', 
                          background: 'rgba(16, 185, 129, 0.2)', 
                          color: '#34d399', 
                          padding: '2px 6px', 
                          borderRadius: '4px', 
                          fontWeight: 'bold',
                          whiteSpace: 'nowrap',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          flexShrink: 0
                        }}>
                          <Clock size={10} />
                          {timeLabel}
                        </span>
                      )}
                    </div>
                    {evt.description && (
                      <p style={{ fontSize: '0.85rem', marginTop: '0.35rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                        {evt.description}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {showConflicts ? (
          <section>
            <h4 style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.5rem', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              Conflicts ({conflicts.length})
              {conflicts.length > 0 && <span style={{ background: 'var(--danger-color)', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem' }}>Attention Needed</span>}
            </h4>
            
            {conflicts.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>No conflicts reported for this day.</p>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {conflicts.map((conflict, i) => {
                  const timeStr = conflict.is_all_day === 1 
                    ? 'All Day' 
                    : `${formatConflictTime(conflict.start_time)} - ${formatConflictTime(conflict.end_time)}`;
                  
                  return (
                    <li key={i} style={{ background: 'rgba(239, 68, 68, 0.08)', padding: '0.85rem', borderRadius: '0.5rem', marginBottom: '0.75rem', borderLeft: '4px solid var(--danger-color)', border: '1px solid rgba(239, 68, 68, 0.15)', borderLeftWidth: '4px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.25rem', gap: '0.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold' }}>
                          <User size={16} color="var(--danger-color)" />
                          <span style={{ fontSize: '0.95rem' }}>{conflict.name}</span>
                        </div>
                        <span style={{ 
                          fontSize: '0.7rem', 
                          background: conflict.is_all_day === 1 ? 'rgba(239, 68, 68, 0.2)' : 'rgba(109, 40, 217, 0.2)', 
                          color: conflict.is_all_day === 1 ? '#ef4444' : '#a78bfa', 
                          padding: '2px 6px', 
                          borderRadius: '4px', 
                          fontWeight: 'bold',
                          whiteSpace: 'nowrap',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '2px'
                        }}>
                          <Clock size={10} />
                          {timeStr}
                        </span>
                      </div>
                      
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.5rem', paddingLeft: '1.35rem' }}>
                        {conflict.email}
                      </div>

                      {conflict.reason && (
                        <div style={{ 
                          display: 'flex', 
                          alignItems: 'flex-start', 
                          gap: '0.5rem', 
                          fontSize: '0.825rem', 
                          color: 'var(--text-main)',
                          paddingTop: '0.5rem',
                          marginTop: '0.5rem',
                          borderTop: '1px dashed rgba(239, 68, 68, 0.15)'
                        }}>
                          <MessageCircle size={14} style={{ marginTop: '2px', color: 'var(--text-muted)', flexShrink: 0 }} />
                          <span>{conflict.reason}</span>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ) : (
          <section>
            <h4 style={{ color: 'var(--text-muted)', borderBottom: '1px solid var(--surface-border)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>
              Conflicts
            </h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Sign in with an approved Google account to see conflicts.</p>
          </section>
        )}
      </div>
    </div>
  );
}
