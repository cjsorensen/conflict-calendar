import { NextResponse } from 'next/server';
import { google } from 'googleapis';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const calendarId = (searchParams.get('calendarId') || process.env.GOOGLE_CALENDAR_ID || 'en.usa#holiday@group.v.calendar.google.com')?.trim();
    const apiKey = process.env.GOOGLE_API_KEY?.trim();

    if (!calendarId || !apiKey) {
      return NextResponse.json({ 
        error: 'calendarId (or GOOGLE_CALENDAR_ID env) and GOOGLE_API_KEY are required',
        events: [] 
      }, { status: 400 });
    }

    const calendar = google.calendar({ version: 'v3', auth: apiKey });

    // Fetch events for the requested range (the month being viewed).
    // Without a range, fall back to today onwards.
    const timeMinParam = searchParams.get('timeMin');
    const timeMaxParam = searchParams.get('timeMax');
    let timeMin = timeMinParam ? new Date(timeMinParam) : new Date();
    if (!timeMinParam) timeMin.setHours(0, 0, 0, 0);
    const timeMax = timeMaxParam ? new Date(timeMaxParam) : null;
    if (isNaN(timeMin) || (timeMax && isNaN(timeMax))) {
      return NextResponse.json({ error: 'Invalid timeMin or timeMax', events: [] }, { status: 400 });
    }

    const response = await calendar.events.list({
      calendarId: calendarId,
      timeMin: timeMin.toISOString(),
      ...(timeMax ? { timeMax: timeMax.toISOString() } : {}),
      maxResults: 250,
      singleEvents: true,
      orderBy: 'startTime',
    });

    const events = response.data.items?.map(event => ({
      id: event.id,
      title: event.summary,
      start: event.start?.dateTime || event.start?.date,
      end: event.end?.dateTime || event.end?.date,
      description: event.description,
    })) || [];

    return NextResponse.json(events);
  } catch (error) {
    console.error('Failed to fetch calendar events:', error);
    return NextResponse.json({ error: 'Failed to fetch calendar events', events: [] }, { status: 500 });
  }
}
