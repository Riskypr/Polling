import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { VIDEOS } from './videos';

// ponytail: JSON file storage has no cross-process lock; swap for SQLite/Postgres/Redis under concurrent write load.
const DATA_FILE = path.join(process.cwd(), 'data', 'likes.json');
const VALID_IDS = new Set(VIDEOS.map((v) => v.id));

export async function readLikes() {
  try {
    const raw = await readFile(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch {
    return Object.fromEntries(VIDEOS.map((v) => [v.id, 0]));
  }
}

export async function updateLike(videoId, delta) {
  if (!VALID_IDS.has(videoId) || (delta !== 1 && delta !== -1)) {
    return null;
  }

  const likes = await readLikes();
  likes[videoId] = Math.max(0, (Number(likes[videoId]) || 0) + delta);

  await mkdir(path.dirname(DATA_FILE), { recursive: true });
  await writeFile(DATA_FILE, JSON.stringify(likes, null, 2));

  return { videoId, count: likes[videoId], likes };
}
