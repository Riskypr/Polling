import { mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { VIDEOS } from './videos';

const VALID_IDS = new Set(VIDEOS.map((v) => v.id));
const LIKES_KEY = 'video_likes';
const COMMENTS_KEY = 'video_comments';
const MAX_COMMENTS = 50;

function emptyLikes() {
  return Object.fromEntries(VIDEOS.map((v) => [v.id, 0]));
}

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
}

async function redisCommand(config, command) {
  const res = await fetch(config.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(command),
    cache: 'no-store'
  });
  if (!res.ok) {
    throw new Error(`Redis error: ${res.status}`);
  }
  const data = await res.json();
  return data.result;
}

function parseHgetall(raw) {
  const likes = emptyLikes();
  if (Array.isArray(raw)) {
    for (let i = 0; i < raw.length; i += 2) {
      const id = raw[i];
      if (VALID_IDS.has(id)) {
        likes[id] = Math.max(0, Number(raw[i + 1]) || 0);
      }
    }
  }
  return likes;
}

// ponytail: local/fallback file storage; production on Vercel uses Upstash Redis via env vars above.
function getLocalFile(filename) {
  const baseDir = process.env.VERCEL ? os.tmpdir() : path.join(process.cwd(), 'data');
  return path.join(baseDir, filename);
}

async function readLocalLikes() {
  try {
    const raw = await readFile(getLocalFile('likes.json'), 'utf8');
    return { ...emptyLikes(), ...JSON.parse(raw) };
  } catch {
    return emptyLikes();
  }
}

export async function readLikes() {
  const redis = getRedisConfig();
  if (redis) {
    const raw = await redisCommand(redis, ['HGETALL', LIKES_KEY]);
    return parseHgetall(raw);
  }
  return readLocalLikes();
}

export async function updateLike(videoId, delta) {
  if (!VALID_IDS.has(videoId) || (delta !== 1 && delta !== -1)) {
    return null;
  }

  const redis = getRedisConfig();
  if (redis) {
    let nextCount = Number(await redisCommand(redis, ['HINCRBY', LIKES_KEY, videoId, delta])) || 0;
    if (nextCount < 0) {
      nextCount = 0;
      await redisCommand(redis, ['HSET', LIKES_KEY, videoId, 0]);
    }
    const likes = await readLikes();
    likes[videoId] = nextCount;
    return { videoId, count: nextCount, likes };
  }

  const likes = await readLocalLikes();
  likes[videoId] = Math.max(0, (Number(likes[videoId]) || 0) + delta);

  const file = getLocalFile('likes.json');
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(likes, null, 2));

  return { videoId, count: likes[videoId], likes };
}

async function readLocalComments() {
  try {
    const raw = await readFile(getLocalFile('comments.json'), 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function readComments() {
  const redis = getRedisConfig();
  if (redis) {
    const raw = await redisCommand(redis, ['LRANGE', COMMENTS_KEY, 0, MAX_COMMENTS - 1]);
    if (!Array.isArray(raw)) return [];
    return raw
      .map((item) => {
        try {
          return JSON.parse(item);
        } catch {
          return null;
        }
      })
      .filter(Boolean);
  }
  return readLocalComments();
}

export async function addComment({ name, videoId, message }) {
  const cleanName = typeof name === 'string' ? name.trim().slice(0, 60) : '';
  const cleanMessage = typeof message === 'string' ? message.trim().slice(0, 300) : '';

  if (!cleanName || !cleanMessage || !VALID_IDS.has(videoId)) {
    return null;
  }

  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: cleanName,
    videoId,
    message: cleanMessage,
    createdAt: new Date().toISOString()
  };

  const redis = getRedisConfig();
  if (redis) {
    await redisCommand(redis, ['LPUSH', COMMENTS_KEY, JSON.stringify(entry)]);
    await redisCommand(redis, ['LTRIM', COMMENTS_KEY, 0, MAX_COMMENTS - 1]);
    const comments = await readComments();
    return { entry, comments };
  }

  const existing = await readLocalComments();
  const comments = [entry, ...existing].slice(0, MAX_COMMENTS);
  const file = getLocalFile('comments.json');
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(comments, null, 2));

  return { entry, comments };
}

export async function deleteComment(commentId) {
  const cleanId = typeof commentId === 'string' ? commentId.trim() : '';
  if (!cleanId) return null;

  const existing = await readComments();
  const comments = existing.filter((item) => item.id !== cleanId);

  const redis = getRedisConfig();
  if (redis) {
    await redisCommand(redis, ['DEL', COMMENTS_KEY]);
    if (comments.length > 0) {
      await redisCommand(redis, ['RPUSH', COMMENTS_KEY, ...comments.map((c) => JSON.stringify(c))]);
    }
    return { deletedId: cleanId, comments };
  }

  const file = getLocalFile('comments.json');
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(comments, null, 2));

  return { deletedId: cleanId, comments };
}
