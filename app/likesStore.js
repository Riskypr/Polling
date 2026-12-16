import { mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { VIDEOS } from './videos';

const VALID_IDS = new Set(VIDEOS.map((v) => v.id));
const HASH_KEY = 'video_likes';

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
function getLocalFile() {
  const baseDir = process.env.VERCEL ? os.tmpdir() : path.join(process.cwd(), 'data');
  return path.join(baseDir, 'likes.json');
}

async function readLocalLikes() {
  try {
    const raw = await readFile(getLocalFile(), 'utf8');
    return { ...emptyLikes(), ...JSON.parse(raw) };
  } catch {
    return emptyLikes();
  }
}

export async function readLikes() {
  const redis = getRedisConfig();
  if (redis) {
    const raw = await redisCommand(redis, ['HGETALL', HASH_KEY]);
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
    let nextCount = Number(await redisCommand(redis, ['HINCRBY', HASH_KEY, videoId, delta])) || 0;
    if (nextCount < 0) {
      nextCount = 0;
      await redisCommand(redis, ['HSET', HASH_KEY, videoId, 0]);
    }
    const likes = await readLikes();
    likes[videoId] = nextCount;
    return { videoId, count: nextCount, likes };
  }

  const likes = await readLocalLikes();
  likes[videoId] = Math.max(0, (Number(likes[videoId]) || 0) + delta);

  const file = getLocalFile();
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(likes, null, 2));

  return { videoId, count: likes[videoId], likes };
}
