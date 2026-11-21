import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getSessionUser, isAdmin } from '@/lib/auth';
import { sendDailyReportEmail } from '@/lib/mailer';

export async function GET(request) {
  const user = await getSessionUser();
  if (!user || !isAdmin(user.email)) {
    return NextResponse.json({ error: 'Unauthorized admin access required' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const date = searchParams.get('date');

  if (!date) {
    return NextResponse.json({ error: 'Date parameter is required (YYYY-MM-DD)' }, { status: 400 });
  }

  try {
    const db = await getDb();
    const conflicts = await db.all(
      'SELECT id, name, email, start_time, end_time, is_all_day, reason FROM conflicts WHERE date_str = ? ORDER BY is_all_day DESC, start_time ASC',
      [date]
    );
    return NextResponse.json(conflicts);
  } catch (error) {
    console.error('Error fetching admin report data:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request) {
  const user = await getSessionUser();
  if (!user || !isAdmin(user.email)) {
    return NextResponse.json({ error: 'Unauthorized admin access required' }, { status: 401 });
  }

  try {
    const { date, customRecipients } = await request.json();

    if (!date) {
      return NextResponse.json({ error: 'Date is required (YYYY-MM-DD)' }, { status: 400 });
    }

    const result = await sendDailyReportEmail(date, customRecipients);
    if (!result.success) {
      return NextResponse.json({ error: result.reason }, { status: 400 });
    }

    return NextResponse.json({ success: true, count: result.count, messageId: result.messageId });
  } catch (error) {
    console.error('Error triggering email report:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
