import { cookies } from 'next/headers';
import { getDb } from './db';

export async function getSessionUser() {
  try {
    const cookieStore = await cookies();
    const sessionId = cookieStore.get('session_id')?.value;
    if (!sessionId) return null;

    const db = await getDb();
    const session = await db.get(
      'SELECT email, name, avatar, expires_at FROM sessions WHERE id = ?',
      [sessionId]
    );

    if (!session) return null;

    // Check expiration
    const expires = new Date(session.expires_at);
    if (expires < new Date()) {
      // Session expired, delete it
      await db.run('DELETE FROM sessions WHERE id = ?', [sessionId]);
      return null;
    }

    return {
      email: session.email,
      name: session.name,
      avatar: session.avatar,
    };
  } catch (error) {
    console.error('Error in getSessionUser:', error);
    return null;
  }
}

export function isAdmin(email) {
  if (!email) return false;
  const adminEmailsStr = process.env.ADMIN_EMAILS || '';
  const adminEmails = adminEmailsStr.split(',').map(e => e.trim().toLowerCase());
  return adminEmails.includes(email.toLowerCase());
}

export async function isAllowedUser(email) {
  if (!email) return false;
  try {
    const db = await getDb();
    const row = await db.get(
      'SELECT id FROM allowed_users WHERE email = ?',
      [email.trim().toLowerCase()]
    );
    return !!row;
  } catch (error) {
    console.error('Error checking allowed user:', error);
    return false;
  }
}

// Who may see other people's conflicts (names, emails, reasons):
// signed-in users who are on the allowed list, or admins.
export async function canViewConflicts(email) {
  if (!email) return false;
  if (isAdmin(email)) return true;
  return isAllowedUser(email);
}
