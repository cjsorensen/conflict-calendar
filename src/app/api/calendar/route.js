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

    // Fetch events from today onwards
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const response = await calendar.events.list({
      calendarId: calendarId,
      timeMin: today.toISOString(),
      maxResults: 50,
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
