import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { profiles } from '../../../../../drizzle/schema';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';

export async function POST(request: Request, { params }: { params: { profileId: string } }) {
  try {
    const { profileId } = params;
    const body = await request.json();
    const { pinCode } = body;

    const profile = db.select().from(profiles).where(eq(profiles.id, profileId)).get();
    if (!profile) {
      return NextResponse.json({ success: false, error: { code: 'PROFILE_NOT_FOUND', message: 'Profil introuvable.' } }, { status: 404 });
    }

    if (!profile.pinCodeHash) {
      return NextResponse.json({ success: true, data: { authenticated: true } });
    }

    const hashedInput = crypto.createHash('sha256').update(pinCode || '').digest('hex');
    if (hashedInput === profile.pinCodeHash) {
      return NextResponse.json({ success: true, data: { authenticated: true } });
    } else {
      return NextResponse.json({ success: false, error: { code: 'INVALID_PIN', message: 'Code PIN incorrect.' } }, { status: 401 });
    }
  } catch (err: any) {
    return NextResponse.json({ success: false, error: { code: 'SERVER_ERROR', message: err.message } }, { status: 500 });
  }
}
