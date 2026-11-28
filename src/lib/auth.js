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

// Where Google sends people back after sign-in. Uses REDIRECT_URI when set,
// otherwise the address the site is being visited on, so production never
// falls back to localhost. Must match a URI registered in Google Cloud.
export function getRedirectUri(request) {
  const configured = process.env.REDIRECT_URI?.trim();
  if (configured) return configured;
  const url = new URL(request.url);
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || url.host;
  const proto = request.headers.get('x-forwarded-proto') || url.protocol.replace(':', '');
  return `${proto}://${host}/api/auth/callback`;
}
