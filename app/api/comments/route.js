import { NextResponse } from 'next/server';
import { addComment, deleteComment, readComments } from '../../likesStore';

export async function GET() {
  const comments = await readComments();
  return NextResponse.json({ comments });
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const result = await addComment({
    name: body?.name,
    videoId: body?.videoId,
    message: body?.message
  });

  if (!result) {
    return NextResponse.json(
      { error: 'Nama, video favorit, dan pesan wajib diisi' },
      { status: 400 }
    );
  }

  return NextResponse.json(result, { status: 201 });
}

export async function DELETE(request) {
  let id = request.nextUrl.searchParams.get('id');
  if (!id) {
    try {
      const body = await request.json();
      id = body?.id;
    } catch {
      id = null;
    }
  }

  const result = await deleteComment(id);
  if (!result) {
    return NextResponse.json({ error: 'Invalid comment id' }, { status: 400 });
  }

  return NextResponse.json(result);
}
