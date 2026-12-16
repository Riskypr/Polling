'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const LIKED_STORAGE_KEY = 'liked_videos_v1';

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function StarMark() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 1.5 14.3 9.7 22.5 12 14.3 14.3 12 22.5 9.7 14.3 1.5 12 9.7 9.7Z" />
    </svg>
  );
}

function HeartIcon({ filled }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}

function PlayIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M6.5 4.5 19.5 12 6.5 19.5Z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6" y="4.5" width="4" height="15" rx="1" />
      <rect x="14" y="4.5" width="4" height="15" rx="1" />
    </svg>
  );
}

function VolumeIcon({ muted }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 5 6 9H2v6h4l5 4V5Z" />
      {muted ? (
        <>
          <line x1="22" y1="9" x2="16" y2="15" />
          <line x1="16" y1="9" x2="22" y2="15" />
        </>
      ) : (
        <>
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.5 5.5a9 9 0 0 1 0 13" />
        </>
      )}
    </svg>
  );
}

function FullscreenIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 3H4v4M16 3h4v4M8 21H4v-4M16 21h4v-4" />
    </svg>
  );
}

function VideoPlayer({ video, registerRef, isPlaying, onPlayStart, onPlayStop }) {
  const frameRef = useRef(null);
  const videoRef = useRef(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const el = videoRef.current;
    registerRef(video.id, el);
    if (el && Number.isFinite(el.duration) && el.duration > 0) {
      setDuration(el.duration);
    }
    return () => registerRef(video.id, null);
  }, [video.id, registerRef]);

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  function togglePlay() {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }

  function handleSeek(e) {
    const el = videoRef.current;
    const nextTime = Number(e.target.value);
    if (!el) return;
    el.currentTime = nextTime;
    setCurrentTime(nextTime);
  }

  function toggleMute() {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setMuted(el.muted);
  }

  function toggleFullscreen() {
    const frame = frameRef.current;
    const el = videoRef.current;
    if (!frame || !el) return;

    if (document.fullscreenElement === frame) {
      document.exitFullscreen?.();
    } else if (frame.requestFullscreen) {
      frame.requestFullscreen();
    } else if (el.webkitEnterFullscreen) {
      el.webkitEnterFullscreen();
    }
  }

  return (
    <div ref={frameRef} className="frame">
      <div className="video-stage" onClick={togglePlay}>
        <video
          ref={videoRef}
          src={video.src}
          poster={video.poster}
          playsInline
          preload="metadata"
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onPlay={() => onPlayStart(video.id)}
          onPause={() => onPlayStop(video.id)}
          onEnded={() => onPlayStop(video.id)}
        />

        {!isPlaying && (
          <button
            type="button"
            className="center-play"
            aria-label={`Putar ${video.title}`}
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
          >
            <PlayIcon size={22} />
          </button>
        )}
      </div>

      <div className="controls">
        <div className="controls-row">
          <button
            type="button"
            className="ctrl-btn"
            aria-label={isPlaying ? `Jeda ${video.title}` : `Putar ${video.title}`}
            onClick={togglePlay}
          >
            {isPlaying ? <PauseIcon /> : <PlayIcon />}
          </button>

          <span className="time-readout">
            {formatTime(currentTime)} <span className="time-sep">/</span> {formatTime(duration)}
          </span>

          <div className="controls-right">
            <button
              type="button"
              className="ctrl-btn"
              aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
              onClick={toggleMute}
            >
              <VolumeIcon muted={muted} />
            </button>

            <button
              type="button"
              className="ctrl-btn"
              aria-label="Layar penuh"
              onClick={toggleFullscreen}
            >
              <FullscreenIcon />
            </button>
          </div>
        </div>

        <input
          type="range"
          className="seek-bar"
          min={0}
          max={duration || 0}
          step="any"
          value={currentTime}
          aria-label={`Durasi ${video.title}`}
          style={{ '--progress': `${progress}%` }}
          onChange={handleSeek}
        />
      </div>
    </div>
  );
}

export default function VideoGallery({ videos, initialLikes }) {
  const [likes, setLikes] = useState(initialLikes);
  const [likedMap, setLikedMap] = useState({});
  const [pendingId, setPendingId] = useState(null);
  const [playingId, setPlayingId] = useState(null);
  const videoRefs = useRef({});

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LIKED_STORAGE_KEY) || '{}');
      setLikedMap(saved);
    } catch {
      setLikedMap({});
    }
  }, []);

  const totalLikes = Object.values(likes).reduce((sum, n) => sum + (Number(n) || 0), 0);

  const registerRef = useCallback((videoId, el) => {
    videoRefs.current[videoId] = el;
  }, []);

  function handlePlayStart(videoId) {
    setPlayingId(videoId);
    for (const [id, el] of Object.entries(videoRefs.current)) {
      if (id !== videoId && el && !el.paused) {
        el.pause();
      }
    }
  }

  function handlePlayStop(videoId) {
    setPlayingId((cur) => (cur === videoId ? null : cur));
  }

  async function toggleLike(videoId) {
    if (pendingId === videoId) return;

    const wasLiked = Boolean(likedMap[videoId]);
    const delta = wasLiked ? -1 : 1;
    const nextLikedMap = { ...likedMap, [videoId]: !wasLiked };

    setPendingId(videoId);
    setLikedMap(nextLikedMap);
    setLikes((prev) => ({
      ...prev,
      [videoId]: Math.max(0, (Number(prev[videoId]) || 0) + delta)
    }));

    try {
      localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(nextLikedMap));
      const res = await fetch('/api/likes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId, delta })
      });
      if (!res.ok) throw new Error('Request failed');
      const data = await res.json();
      setLikes(data.likes);
    } catch {
      setLikedMap(likedMap);
      setLikes((prev) => ({
        ...prev,
        [videoId]: Math.max(0, (Number(prev[videoId]) || 0) - delta)
      }));
      localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(likedMap));
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="page">
      <header className="masthead">
        <div className="masthead-meta">
          <span>Edisi Natal &amp; Tahun Baru</span>
          <span className="meta-right">
            {videos.length} Video &mdash; {totalLikes} Apresiasi
          </span>
        </div>

        <div className="masthead-title">
          <h1>
            Koleksi Ucapan <em>Natal</em>
          </h1>
          <p>
            Putar langsung video pilihan di bawah ini dan berikan tanda suka pada karya favorit Anda.
          </p>
        </div>

        <div className="ornament-rule" aria-hidden="true">
          <span className="rule-line" />
          <StarMark />
          <span className="rule-line" />
        </div>
      </header>

      <main className="gallery" aria-label="Daftar video Natal">
        {videos.map((video, index) => {
          const isLiked = Boolean(likedMap[video.id]);
          const isPlaying = playingId === video.id;
          const count = likes[video.id] ?? 0;
          const number = String(index + 1).padStart(2, '0');

          return (
            <article key={video.id} className={`entry ${isPlaying ? 'is-playing' : ''}`}>
              <div className="entry-head">
                <span className="entry-num">No. {number}</span>
                <span className="entry-status">
                  {isPlaying ? 'Sedang diputar' : video.subtitle}
                </span>
              </div>

              <VideoPlayer
                video={video}
                registerRef={registerRef}
                isPlaying={isPlaying}
                onPlayStart={handlePlayStart}
                onPlayStop={handlePlayStop}
              />

              <div className="entry-foot">
                <h2>{video.title}</h2>

                <button
                  type="button"
                  className={`like-btn ${isLiked ? 'liked' : ''}`}
                  aria-pressed={isLiked}
                  aria-label={`${isLiked ? 'Batal suka' : 'Suka'} ${video.title}`}
                  disabled={pendingId === video.id}
                  onClick={() => toggleLike(video.id)}
                >
                  <HeartIcon filled={isLiked} />
                  <span className="like-label">{isLiked ? 'Disukai' : 'Suka'}</span>
                  <span className="count">{count}</span>
                </button>
              </div>
            </article>
          );
        })}
      </main>

      <footer className="colophon">
        <span>Selamat Hari Natal &amp; Menyambut Tahun Baru</span>
      </footer>
    </div>
  );
}
