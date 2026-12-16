import { NextResponse } from 'next/server';
import { readLikes, updateLike } from '../../likesStore';

export async function GET() {
  const likes = await readLikes();
  return NextResponse.json(likes);
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const result = await updateLike(body?.videoId, body?.delta);
  if (!result) {
    return NextResponse.json({ error: 'Invalid videoId or delta' }, { status: 400 });
  }

  return NextResponse.json(result);
}
