import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { ensureCommunitySchema, getDatabase } from '@/lib/db';
import { resolveCommunity } from '@/lib/community';
import { sessionCookieName } from '@/lib/community-shared';
import { reviewAvatar } from '@/lib/avatar-moderation';

const MAX_AVATAR_LENGTH = 180_000;
const MAX_ATTEMPTS = 8;
const ATTEMPT_WINDOW_MS = 60 * 60 * 1000;

// Foto de perfil: el navegador ya la ha recortado y reducido; aqui se revisa que sea apta antes de guardarla.
export async function POST(request: NextRequest) {
  const community = await resolveCommunity(request);
  if (!community) return NextResponse.json({ error: 'Esta comunidad no existe.' }, { status: 404 });
  const userId = request.cookies.get(sessionCookieName(community.slug))?.value;
  if (!userId) return NextResponse.json({ error: 'Debes tener un perfil para añadir una foto.' }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as { avatarUrl?: string };
  const avatarUrl = body.avatarUrl ?? '';
  if (!/^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(avatarUrl) || avatarUrl.length > MAX_AVATAR_LENGTH) {
    return NextResponse.json({ error: 'La imagen no es válida o es demasiado grande.' }, { status: 400 });
  }
  await ensureCommunitySchema();
  const db = getDatabase();
  // Limite de intentos por usuario: cada foto se revisa con un modelo de pago.
  const recent = await db.prepare('SELECT COUNT(*) AS attempts FROM avatar_reviews WHERE user_id = ? AND created_at > ?')
    .bind(userId, Date.now() - ATTEMPT_WINDOW_MS).first<{ attempts: number }>();
  if ((recent?.attempts ?? 0) >= MAX_ATTEMPTS) {
    return NextResponse.json({ error: 'Has probado demasiadas fotos seguidas. Inténtalo de nuevo dentro de un rato.' }, { status: 429 });
  }
  const verdict = await reviewAvatar(avatarUrl);
  if (verdict.status === 'unavailable') return NextResponse.json({ error: verdict.message }, { status: 503 });
  await db.prepare('INSERT INTO avatar_reviews (id, user_id, verdict, category, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(randomUUID(), userId, verdict.status, verdict.status === 'rejected' ? verdict.category : null, Date.now()).run();
  if (verdict.status === 'rejected') return NextResponse.json({ error: verdict.message, rejected: true }, { status: 422 });
  await db.prepare('UPDATE users SET avatar_url = ? WHERE id = ? AND community_slug = ?').bind(avatarUrl, userId, community.slug).run();
  return NextResponse.json({ avatarUrl });
}
