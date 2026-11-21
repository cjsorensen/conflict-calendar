import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getSessionUser, isAdmin } from '@/lib/auth';

// GET: list all allowed users
export async function GET() {
  const user = await getSessionUser();
  if (!user || !isAdmin(user.email)) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 401 });
  }

  try {
    const db = await getDb();
    const users = await db.all('SELECT id, email, added_by, created_at FROM allowed_users ORDER BY created_at ASC');
    return NextResponse.json(users);
  } catch (error) {
    console.error('Failed to fetch allowed users:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST: add a new allowed email
export async function POST(request) {
  const user = await getSessionUser();
  if (!user || !isAdmin(user.email)) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 401 });
  }

  try {
    const { email } = await request.json();
    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'A valid email address is required' }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const db = await getDb();

    // Check if already exists
    const existing = await db.get('SELECT id FROM allowed_users WHERE email = ?', [normalizedEmail]);
    if (existing) {
      return NextResponse.json({ error: 'This email is already on the allowed list' }, { status: 409 });
    }

    const result = await db.run(
      'INSERT INTO allowed_users (email, added_by) VALUES (?, ?)',
      [normalizedEmail, user.email]
    );

    return NextResponse.json({
      id: result.lastID,
      email: normalizedEmail,
      added_by: user.email,
    }, { status: 201 });
  } catch (error) {
    console.error('Failed to add allowed user:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE: remove an allowed email
export async function DELETE(request) {
  const user = await getSessionUser();
  if (!user || !isAdmin(user.email)) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 401 });
  }

  try {
    const { email } = await request.json();
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Prevent removing yourself
    if (normalizedEmail === user.email.toLowerCase()) {
      return NextResponse.json({ error: 'You cannot remove your own admin account from the allowed list' }, { status: 400 });
    }

    const db = await getDb();
    await db.run('DELETE FROM allowed_users WHERE email = ?', [normalizedEmail]);

    return NextResponse.json({ success: true, removed: normalizedEmail });
  } catch (error) {
    console.error('Failed to remove allowed user:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
