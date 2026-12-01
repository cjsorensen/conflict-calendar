"use client";

import { useState, useEffect } from 'react';
import { 
  format, addMonths, subMonths, startOfMonth, 
  endOfMonth, startOfWeek, endOfWeek, isSameMonth, 
  isSameDay, addDays, parseISO 
} from 'date-fns';
import { ChevronLeft, ChevronRight, AlertCircle, Clock, Loader2 } from 'lucide-react';

export default function CalendarView({ onDayClick, activeDate, showConflicts = false, conflictsVersion = 0 }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [conflicts, setConflicts] = useState([]);

  const formatEventTime = (startStr, endStr) => {
    if (!startStr) return '';
    // If it's a date-only string (YYYY-MM-DD), it's an all-day event
    if (!startStr.includes('T')) return 'All Day';

    try {
      const startDate = parseISO(startStr);
      const startFormatted = format(startDate, 'h:mmaaa');
      
      if (endStr && endStr.includes('T')) {
        const endDate = parseISO(endStr);
        const endFormatted = format(endDate, 'h:mmaaa');
        return `${startFormatted} - ${endFormatted}`;
      }
      return startFormatted;
    } catch {
      return '';
    }
  };

  // Which month/settings the loaded data belongs to. While it doesn't match the
  // current view, we're still loading.
  const viewKey = `${currentDate.getTime()}|${showConflicts}|${conflictsVersion}`;
  const [loadedKey, setLoadedKey] = useState(null);
  const loading = loadedKey !== viewKey;

  useEffect(() => {
    let ignore = false;
    const fetchCalendarData = async () => {
      try {
        // Load events for every day shown in the month grid, past or future.
        const rangeStart = startOfWeek(startOfMonth(currentDate));
        const rangeEnd = endOfWeek(endOfMonth(currentDate));
        const calendarParams = new URLSearchParams({
          timeMin: rangeStart.toISOString(),
          timeMax: rangeEnd.toISOString(),
        });
        // Only ask for conflicts when the viewer is allowed to see them.
        const [eventsRes, conflictsRes] = await Promise.all([
          fetch(`/api/calendar?${calendarParams}`),
          showConflicts ? fetch('/api/conflicts') : Promise.resolve(null)
        ]);
        const eventsData = await eventsRes.json();
        const conflictsData = conflictsRes && conflictsRes.ok ? await conflictsRes.json() : [];

        if (ignore) return;
        setEvents(eventsData.events || eventsData || []);
        setConflicts(Array.isArray(conflictsData) ? conflictsData : []);
      } catch (e) {
        console.error('Error fetching data:', e);
      }
      if (!ignore) setLoadedKey(viewKey);
    };
    fetchCalendarData();
    // Ignore a slow response if the person has already moved to another month.
    return () => { ignore = true; };
  }, [currentDate, showConflicts, conflictsVersion, viewKey]);

  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));

  const renderHeader = () => {
    return (
      <div className="calendar-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <button onClick={prevMonth} className="btn btn-outline" style={{ padding: '0.5rem' }}><ChevronLeft /></button>
        <span style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>
          {format(currentDate, 'MMMM yyyy')}
        </span>
        <button onClick={nextMonth} className="btn btn-outline" style={{ padding: '0.5rem' }}><ChevronRight /></button>
      </div>
    );
  };

  const renderDays = () => {
    const dateFormat = "EEEE";
    const days = [];
    let startDate = startOfWeek(currentDate);

    for (let i = 0; i < 7; i++) {
      days.push(
        <div key={i} style={{ textAlign: 'center', fontWeight: '600', color: 'var(--text-muted)', paddingBottom: '0.5rem' }}>
          {format(addDays(startDate, i), dateFormat).substring(0, 3)}
        </div>
      );
    }
    return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '0.5rem' }}>{days}</div>;
  };

  const renderCells = () => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const rows = [];
    let days = [];
    let day = startDate;
    let formattedDate = "";

    while (day <= endDate) {
      for (let i = 0; i < 7; i++) {
        formattedDate = format(day, 'd');
        const cloneDay = day;
        const dateStr = format(day, 'yyyy-MM-dd');
        
        // Find events and conflicts for this day
        // While a new month loads, don't show the previous month's items.
        const dayEvents = loading ? [] : events.filter(e => {
          if (!e.start) return false;
          return e.start.startsWith(dateStr);
        });
        
        const dayConflicts = loading ? [] : conflicts.filter(c => c.date_str === dateStr);

        const isSelected = activeDate && isSameDay(day, activeDate);
        const isCurrentMonth = isSameMonth(day, monthStart);
        
        days.push(
          <div
            className={`calendar-cell ${!isCurrentMonth ? 'disabled' : ''} ${isSelected ? 'selected' : ''}`}
            key={day}
            onClick={() => onDayClick(cloneDay, dayEvents, dayConflicts)}
            style={{
              minHeight: '110px',
              padding: '0.5rem',
              border: '1px solid var(--surface-border)',
              borderRadius: '0.5rem',
              background: isSelected ? 'rgba(109, 40, 217, 0.4)' : (isCurrentMonth ? 'rgba(15, 23, 42, 0.4)' : 'rgba(15, 23, 42, 0.2)'),
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              opacity: isCurrentMonth ? 1 : 0.4,
              display: 'flex',
              flexDirection: 'column',
              position: 'relative'
            }}
          >
            <span style={{ fontWeight: '500', alignSelf: 'flex-end', fontSize: '0.85rem' }}>{formattedDate}</span>
            <div style={{ flex: 1, marginTop: '0.35rem', overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {dayEvents.map((evt, idx) => {
                const timeLabel = formatEventTime(evt.start, evt.end);
                return (
                  <div key={idx} style={{ 
                    fontSize: '0.72rem', 
                    background: 'rgba(16, 185, 129, 0.18)', 
                    color: '#34d399',
                    padding: '3px 5px', 
                    borderRadius: '4px', 
                    lineHeight: 1.25,
                    border: '1px solid rgba(16, 185, 129, 0.25)',
                  }}>
                    {timeLabel && (
                      <div style={{ 
                        fontSize: '0.65rem', 
                        color: '#6ee7b7', 
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '2px',
                        marginBottom: '1px'
                      }}>
                        <Clock size={9} />
                        <span>{timeLabel}</span>
                      </div>
                    )}
                    <div style={{ 
                      fontWeight: '500',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      {evt.title}
                    </div>
                  </div>
                );
              })}
            </div>
            
            {dayConflicts.length > 0 && (
              <div style={{ marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--secondary-color)', fontSize: '0.75rem', fontWeight: 'bold' }}>
                <AlertCircle size={13} />
                <span>{dayConflicts.length} Conflict{dayConflicts.length !== 1 ? 's' : ''}</span>
              </div>
            )}
          </div>
        );
        day = addDays(day, 1);
      }
      rows.push(
        <div key={day} style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '0.5rem', marginBottom: '0.5rem' }}>
          {days}
        </div>
      );
      days = [];
    }
    
    return <div>{rows}</div>;
  };

  return (
    <div className="glass-panel" style={{ width: '100%' }}>
      {renderHeader()}
      <div style={{ position: 'relative' }} aria-busy={loading}>
        <div style={{
          opacity: loading ? 0.35 : 1,
          pointerEvents: loading ? 'none' : 'auto',
          transition: 'opacity 0.2s ease'
        }}>
          {renderDays()}
          {renderCells()}
        </div>
        {loading && (
          <div
            role="status"
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'none'
            }}
          >
            <div className="calendar-loader">
              <Loader2 size={20} className="spin" />
              <span>Loading {format(currentDate, 'MMMM')}...</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
