import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getSessionUser, isAllowedUser, canViewConflicts } from '@/lib/auth';

export async function GET(request) {
  try {
    // Conflicts contain student names, emails and reasons, so only
    // signed-in, approved users can read them.
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'You must be signed in to view conflicts' }, { status: 401 });
    }
    if (!(await canViewConflicts(user.email))) {
      return NextResponse.json({ error: 'Your account is not authorized to view conflicts' }, { status: 403 });
    }

    const db = await getDb();
    const conflicts = await db.all('SELECT * FROM conflicts ORDER BY date_str ASC, start_time ASC');
    return NextResponse.json(conflicts);
  } catch (error) {
    console.error('Failed to fetch conflicts:', error);
    return NextResponse.json({ error: 'Failed to fetch conflicts' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    // Enforce Google authentication
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'You must be signed in with Google to enter conflicts' }, { status: 401 });
    }

    // Enforce allow-list
    const allowed = await isAllowedUser(user.email);
    if (!allowed) {
      return NextResponse.json({ error: 'Your account is not authorized to submit conflicts. Contact an admin to request access.' }, { status: 403 });
    }

    const { date_str, start_time, end_time, is_all_day, reason } = await request.json();
    
    if (!date_str) {
      return NextResponse.json({ error: 'Date is required' }, { status: 400 });
    }

    const db = await getDb();
    
    // Check if a conflict already exists for this user on this day to prevent duplicates
    const existing = await db.get(
      'SELECT id FROM conflicts WHERE email = ? AND date_str = ?',
      [user.email, date_str]
    );

    let result;
    if (existing) {
      // Update existing conflict
      result = await db.run(
        `UPDATE conflicts 
         SET name = ?, start_time = ?, end_time = ?, is_all_day = ?, reason = ?
         WHERE id = ?`,
        [
          user.name, 
          is_all_day === 1 ? null : start_time, 
          is_all_day === 1 ? null : end_time, 
          is_all_day, 
          reason || '',
          existing.id
        ]
      );
    } else {
      // Insert new conflict
      result = await db.run(
        `INSERT INTO conflicts (email, name, date_str, start_time, end_time, is_all_day, reason) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          user.email,
          user.name,
          date_str,
          is_all_day === 1 ? null : start_time,
          is_all_day === 1 ? null : end_time,
          is_all_day,
          reason || ''
        ]
      );
    }

    return NextResponse.json({ 
      id: existing ? existing.id : result.lastID, 
      email: user.email,
      name: user.name, 
      date_str, 
      start_time: is_all_day === 1 ? null : start_time,
      end_time: is_all_day === 1 ? null : end_time,
      is_all_day,
      reason 
    }, { status: 201 });
  } catch (error) {
    console.error('Failed to add conflict:', error);
    return NextResponse.json({ error: 'Failed to add conflict' }, { status: 500 });
  }
}
