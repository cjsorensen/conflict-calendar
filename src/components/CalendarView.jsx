"use client";

import { useState, useEffect } from 'react';
import { 
  format, addMonths, subMonths, startOfMonth, 
  endOfMonth, startOfWeek, endOfWeek, isSameMonth, 
  isSameDay, addDays, parseISO 
} from 'date-fns';
import { ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react';

export default function CalendarView({ onDayClick, activeDate }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [conflicts, setConflicts] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchCalendarData = async () => {
    setLoading(true);
    try {
      const [eventsRes, conflictsRes] = await Promise.all([
        fetch('/api/calendar'),
        fetch('/api/conflicts')
      ]);
      const eventsData = await eventsRes.json();
      const conflictsData = await conflictsRes.json();
      
      setEvents(eventsData.events || eventsData || []);
      setConflicts(conflictsData || []);
    } catch (e) {
      console.error('Error fetching data:', e);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchCalendarData();
  }, [currentDate]);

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
        const dayEvents = events.filter(e => {
          if (!e.start) return false;
          return e.start.startsWith(dateStr);
        });
        
        const dayConflicts = conflicts.filter(c => c.date_str === dateStr);

        const isSelected = activeDate && isSameDay(day, activeDate);
        const isCurrentMonth = isSameMonth(day, monthStart);
        
        days.push(
          <div
            className={`calendar-cell ${!isCurrentMonth ? 'disabled' : ''} ${isSelected ? 'selected' : ''}`}
            key={day}
            onClick={() => onDayClick(cloneDay, dayEvents, dayConflicts)}
            style={{
              minHeight: '100px',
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
            <span style={{ fontWeight: '500', alignSelf: 'flex-end' }}>{formattedDate}</span>
            <div style={{ flex: 1, marginTop: '0.5rem', overflow: 'hidden' }}>
              {dayEvents.map((evt, idx) => (
                <div key={idx} style={{ 
                  fontSize: '0.75rem', 
                  background: 'rgba(16, 185, 129, 0.2)', 
                  color: '#34d399',
                  padding: '2px 4px', 
                  borderRadius: '4px', 
                  marginBottom: '2px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}>
                  {evt.title}
                </div>
              ))}
            </div>
            
            {dayConflicts.length > 0 && (
              <div style={{ position: 'absolute', bottom: '0.5rem', left: '0.5rem', display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--secondary-color)', fontSize: '0.75rem', fontWeight: 'bold' }}>
                <AlertCircle size={14} />
                {dayConflicts.length} Conflict{dayConflicts.length !== 1 ? 's' : ''}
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

  if (loading) return <div style={{ textAlign: 'center', padding: '3rem' }}>Loading calendar...</div>;

  return (
    <div className="glass-panel" style={{ width: '100%' }}>
      {renderHeader()}
      {renderDays()}
      {renderCells()}
    </div>
  );
}
