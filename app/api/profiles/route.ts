import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { profiles } from '../../../../drizzle/schema';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';

export async function GET() {
  try {
    const allProfiles = db.select().from(profiles).all();
    const data = allProfiles.map(p => ({
      id: p.id,
      name: p.name,
      hasPin: !!p.pinCodeHash,
    }));
    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: { code: 'SERVER_ERROR', message: err.message } }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, pinCode } = body;
    if (!name) {
      return NextResponse.json({ success: false, error: { code: 'INVALID_INPUT', message: 'Le nom du profil est requis.' } }, { status: 400 });
    }

    const id = crypto.randomUUID();
    const pinCodeHash = pinCode ? crypto.createHash('sha256').update(pinCode).digest('hex') : null;
    const now = new Date().toISOString();

    db.insert(profiles).values({
      id,
      name,
      pinCodeHash,
      createdAt: now,
      updatedAt: now,
    }).run();

    return NextResponse.json({ success: true, data: { id, name, hasPin: !!pinCodeHash } }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: { code: 'SERVER_ERROR', message: err.message } }, { status: 500 });
  }
}
