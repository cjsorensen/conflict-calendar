import { NextResponse } from 'next/server';
import { getSessionUser, isAdmin, canViewConflicts } from '@/lib/auth';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null });
  }

  return NextResponse.json({
    user: {
      ...user,
      isAdmin: isAdmin(user.email),
      canViewConflicts: await canViewConflicts(user.email),
    },
  });
}
