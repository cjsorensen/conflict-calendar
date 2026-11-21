import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getDb } from '@/lib/db';

export async function GET(request) {
  try {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get('session_id')?.value;

    if (sessionId) {
      const db = await getDb();
      await db.run('DELETE FROM sessions WHERE id = ?', [sessionId]);
    }

    // Clear session cookie by setting maxAge to 0
    cookieStore.set('session_id', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    });
  } catch (error) {
    console.error('Error logging out:', error);
  }

  return NextResponse.redirect(new URL('/', request.url));
}
