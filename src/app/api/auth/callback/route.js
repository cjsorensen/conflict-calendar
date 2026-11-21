import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getDb } from '@/lib/db';
import { isAllowedUser } from '@/lib/auth';
import crypto from 'crypto';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  if (error) {
    console.error('Google OAuth error:', error);
    return NextResponse.redirect(new URL('/?error=auth_failed', request.url));
  }

  if (!code) {
    return NextResponse.redirect(new URL('/?error=missing_code', request.url));
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const redirectUri = (process.env.REDIRECT_URI || 'http://localhost:3000/api/auth/callback')?.trim();

  if (!clientId || !clientSecret) {
    console.error('Google credentials are not set in environment variables');
    return NextResponse.redirect(new URL('/?error=missing_credentials', request.url));
  }

  try {
    // 1. Exchange auth code for tokens
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = await tokenResponse.json();

    if (tokenData.error) {
      console.error('Token exchange error:', tokenData);
      return NextResponse.redirect(new URL('/?error=token_failed', request.url));
    }

    // 2. Fetch user information using access token
    const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    });

    const userInfo = await userInfoResponse.json();

    if (userInfo.error || !userInfo.email) {
      console.error('Failed to fetch user info:', userInfo);
      return NextResponse.redirect(new URL('/?error=profile_failed', request.url));
    }

    // Check if the user's email is on the allowed list
    const allowed = await isAllowedUser(userInfo.email);
    if (!allowed) {
      console.warn('Login blocked — email not on allowed list:', userInfo.email);
      return NextResponse.redirect(new URL('/?error=not_allowed', request.url));
    }

    // 3. Create a session in SQLite
    const db = await getDb();
    const sessionId = crypto.randomUUID();
    const sessionDurationMs = 30 * 24 * 60 * 60 * 1000; // 30 days
    const expiresAt = new Date(Date.now() + sessionDurationMs).toISOString();

    await db.run(
      'INSERT INTO sessions (id, email, name, avatar, expires_at) VALUES (?, ?, ?, ?, ?)',
      [sessionId, userInfo.email, userInfo.name || userInfo.email, userInfo.picture || '', expiresAt]
    );

    // 4. Set the HTTP-only secure cookie
    const cookieStore = await cookies();
    cookieStore.set('session_id', sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 24 * 60 * 60, // 30 days
    });

    // 5. Redirect back to landing dashboard
    return NextResponse.redirect(new URL('/', request.url));
  } catch (err) {
    console.error('Error in OAuth callback:', err);
    return NextResponse.redirect(new URL('/?error=server_error', request.url));
  }
}
