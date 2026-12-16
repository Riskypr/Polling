'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const LIKED_STORAGE_KEY = 'liked_videos_v1';
// Shared in-memory cache so switching between /, /galeri, and /cara-vote is instant with zero flash.
const CLIENT_CACHE = { likes: null, comments: null };

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function formatRelativeTime(isoString) {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoString).getTime()) / 1000));
  if (diffSec < 60) return 'Baru saja';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}j lalu`;
  const days = Math.floor(hours / 24);
  return `${days}h lalu`;
}

function PlayCircleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M10 8.5 16 12l-6 3.5V8.5Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  );
}

function MessageIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M2.5 3.5 21.5 12 2.5 20.5 5 13.2 14.5 12 5 10.8Z" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

function ShieldCheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function CheckCircleIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <path d="m8.5 12.5 2.2 2.2 4.8-5.2" />
    </svg>
  );
}

function ChevronDownIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function HomeNavIcon({ active }) {
  if (active) {
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 3 3.5 10.2V21h6v-6h5v6h6V10.2L12 3Z" />
      </svg>
    );
  }
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10.5 12 3.5l8 7V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1v-9.5Z" />
    </svg>
  );
}

function GalleryNavIcon({ active }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill={active ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path
        d="M10.2 8.7 15.8 12l-5.6 3.3V8.7Z"
        fill={active ? '#ffffff' : 'currentColor'}
        stroke="none"
      />
    </svg>
  );
}

function VoteNavIcon({ active }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path
        d="m13 3.5 4.2 4.2-4.8 4.8-4.2-4.2L13 3.5Z"
        fill={active ? 'currentColor' : 'none'}
      />
      <path d="M5 14h14l1.5 2.5V20a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-3.5L5 14Z" fill={active ? 'rgba(127, 0, 18, 0.14)' : 'none'} />
      <line x1="7.5" y1="16.5" x2="16.5" y2="16.5" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5Z" />
      <path d="M8.5 10.5h7M8.5 13.5h4.5" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

function AtIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M2.5 12h19M12 2.5a14.5 14.5 0 0 1 0 19M12 2.5a14.5 14.5 0 0 0 0 19" />
    </svg>
  );
}

function ShareModal({ open, onClose, videos, likes, totalLikes }) {
  const [selectedId, setSelectedId] = useState('all');
  const [origin, setOrigin] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const selectedVideo = videos.find((v) => v.id === selectedId) || null;
  const shareUrl = selectedVideo
    ? `${origin}/galeri#${selectedVideo.id}`
    : `${origin}/galeri`;
  const shareTitle = selectedVideo
    ? `${selectedVideo.title} — Koleksi Ucapan Natal`
    : 'Koleksi Ucapan Natal — Edisi 2026-2027';
  const shareSubtitle = selectedVideo
    ? `${likes[selectedVideo.id] ?? 0} Suka • ${selectedVideo.subtitle}`
    : `${videos.length} Video Finalis • ${totalLikes} Apresiasi Terkumpul`;
  const shareText = `Yuk tonton dan beri tanda Suka untuk "${shareTitle}"!`;

  // ponytail: external QR image avoids bundling a QR encoder; swap for `qrcode` package if offline support is needed.
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=6&color=231918&bgcolor=ffffff&data=${encodeURIComponent(shareUrl)}`;

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  function shareTo(platform) {
    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedText = encodeURIComponent(shareText);

    if (platform === 'whatsapp') {
      window.open(`https://wa.me/?text=${encodedText}%20${encodedUrl}`, '_blank', 'noopener,noreferrer');
    } else if (platform === 'x') {
      window.open(`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`, '_blank', 'noopener,noreferrer');
    } else if (platform === 'facebook') {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, '_blank', 'noopener,noreferrer');
    } else if (platform === 'instagram') {
      copyUrl();
      window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
    }
  }

  return (
    <div
      className="share-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      onClick={onClose}
    >
      <div className="share-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="share-handle" aria-hidden="true" />

        <div className="share-head">
          <div>
            <p className="eyebrow green">
              <span className="desktop-only">BAGIKAN KE MEDIA SOSIAL</span>
              <span className="mobile-only">BAGIKAN POLLING</span>
            </p>
            <h2 id="share-modal-title">
              <span className="desktop-only">Bagikan Polling Natal</span>
              <span className="mobile-only">Bagikan Koleksi Natal</span>
            </h2>
            <p className="share-sub desktop-only">
              Ajak keluarga, teman, dan komunitas Anda untuk menonton karya dan memberi tanda suka.
            </p>
          </div>
          <button type="button" className="share-close" aria-label="Tutup popup" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        <div className="share-targets">
          <span className="share-field-label desktop-only">Pilih tautan yang ingin dibagikan</span>
          <div className="share-chips">
            <button
              type="button"
              className={`share-chip ${selectedId === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedId('all')}
            >
              <span className="desktop-only">Semua Koleksi</span>
              <span className="mobile-only">Semua</span>
            </button>
            {videos.map((v, idx) => {
              const num = String(idx + 1).padStart(2, '0');
              return (
                <button
                  key={v.id}
                  type="button"
                  className={`share-chip ${selectedId === v.id ? 'active' : ''}`}
                  onClick={() => setSelectedId(v.id)}
                >
                  <span className="desktop-only">NO. {num} &bull; {v.title}</span>
                  <span className="mobile-only">NO. {num}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="share-preview-row">
          <div className="share-preview-card">
            <img
              src={selectedVideo?.poster || '/assets/logo_koleksi_ucapan_natal.jpeg'}
              alt={shareTitle}
              className="share-preview-thumb"
            />
            <div className="share-preview-text">
              <span className="share-preview-eyebrow desktop-only">PRATINJAU TAUTAN</span>
              <strong>{shareTitle}</strong>
              <span>{shareSubtitle}</span>
            </div>
          </div>

          <div className="share-qr-card desktop-only">
            <img src={qrSrc} alt={`Kode QR untuk ${shareTitle}`} width={96} height={96} />
            <span>Pindai Kode QR</span>
          </div>
        </div>

        <div className="share-url-block">
          <span className="share-field-label">Tautan Polling</span>
          <div className="share-url-row">
            <input type="text" readOnly value={shareUrl} aria-label="Tautan polling" />
            <button type="button" className="share-copy-btn" onClick={copyUrl}>
              <CopyIcon />
              <span className="desktop-only">{copied ? 'Tersalin!' : 'Salin Tautan'}</span>
              <span className="mobile-only">{copied ? 'Tersalin' : 'Salin'}</span>
            </button>
          </div>
        </div>

        <div className="share-social-block">
          <span className="share-field-label desktop-only">Bagikan langsung ke</span>
          <div className="share-social-grid">
            <button type="button" className="social-btn wa" onClick={() => shareTo('whatsapp')}>
              <WhatsAppIcon />
              <span>WhatsApp</span>
            </button>
            <button type="button" className="social-btn ig" onClick={() => shareTo('instagram')}>
              <InstagramIcon />
              <span>Instagram</span>
            </button>
            <button type="button" className="social-btn x" onClick={() => shareTo('x')}>
              <AtIcon />
              <span>X / Twitter</span>
            </button>
            <button type="button" className="social-btn fb" onClick={() => shareTo('facebook')}>
              <GlobeIcon />
              <span>Facebook</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const SHOW_DELETE_COMMENT = false;

function CommentCard({ item, tag, onDelete, deleting }) {
  return (
    <article className="comment-card">
      <div className="comment-top">
        <strong>{item.name}</strong>
        <time dateTime={item.createdAt}>{formatRelativeTime(item.createdAt)}</time>
      </div>
      <p>{item.message}</p>
      <div className="comment-foot">
        {tag}
        {SHOW_DELETE_COMMENT && (
          <button
            type="button"
            className="comment-delete-inline"
            aria-label={`Hapus ucapan dari ${item.name}`}
            disabled={deleting}
            onClick={() => onDelete(item.id)}
          >
            <TrashIcon />
            <span>{deleting ? 'Menghapus...' : 'Hapus'}</span>
          </button>
        )}
      </div>
    </article>
  );
}

function HeartIcon({ filled, size = 15 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}

function PlayIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M6.5 4.5 19.5 12 6.5 19.5Z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6" y="4.5" width="4" height="15" rx="1" />
      <rect x="14" y="4.5" width="4" height="15" rx="1" />
    </svg>
  );
}

function VolumeIcon({ muted }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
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
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 3H4v4M16 3h4v4M8 21H4v-4M16 21h4v-4" />
    </svg>
  );
}

function VideoPlayer({ video, tall, registerRef, isPlaying, onPlayStart, onPlayStop }) {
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
      <div className={`video-stage ${tall ? 'tall' : ''}`} onClick={togglePlay}>
        <video
          ref={videoRef}
          src={video.src}
          poster={video.poster}
          playsInline
          preload={video.poster ? 'none' : 'metadata'}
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
            <PlayIcon size={20} />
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

export default function VideoGallery({
  view = 'home',
  videos,
  initialLikes,
  initialComments
}) {
  const [likes, setLikes] = useState(
    () => CLIENT_CACHE.likes || initialLikes || Object.fromEntries(videos.map((v) => [v.id, 0]))
  );
  const [likedMap, setLikedMap] = useState({});
  const [pendingId, setPendingId] = useState(null);
  const [playingId, setPlayingId] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);

  const [comments, setComments] = useState(() => CLIENT_CACHE.comments || initialComments || []);
  const [authorName, setAuthorName] = useState('');
  const [favoriteVideoId, setFavoriteVideoId] = useState(videos[0]?.id ?? '');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState(null);
  const [formError, setFormError] = useState('');

  const videoRefs = useRef({});

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(LIKED_STORAGE_KEY) || '{}');
      setLikedMap(saved);
    } catch {
      setLikedMap({});
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/likes', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch('/api/comments', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null)
    ]).then(([likesData, commentsData]) => {
      if (!active) return;
      if (likesData && typeof likesData === 'object') {
        CLIENT_CACHE.likes = likesData;
        setLikes(likesData);
      }
      if (commentsData && Array.isArray(commentsData.comments)) {
        CLIENT_CACHE.comments = commentsData.comments;
        setComments(commentsData.comments);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const totalLikes = Object.values(likes).reduce((sum, n) => sum + (Number(n) || 0), 0);

  const { rankedVideos, rankById, leader, videoMetaById } = useMemo(() => {
    const meta = {};
    videos.forEach((v, idx) => {
      meta[v.id] = {
        index: idx,
        number: String(idx + 1).padStart(2, '0'),
        title: v.title
      };
    });

    const sorted = [...videos].sort(
      (a, b) => (Number(likes[b.id]) || 0) - (Number(likes[a.id]) || 0)
    );
    const map = {};
    sorted.forEach((v, idx) => {
      map[v.id] = idx + 1;
    });
    return { rankedVideos: sorted, rankById: map, leader: sorted[0], videoMetaById: meta };
  }, [videos, likes]);

  const leaderLikes = leader ? Number(likes[leader.id]) || 0 : 0;
  const leaderShare = totalLikes > 0 ? ((leaderLikes / totalLikes) * 100).toFixed(1) : '0.0';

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
      CLIENT_CACHE.likes = data.likes;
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

  async function handleCommentSubmit(e) {
    e.preventDefault();
    if (submitting) return;

    if (!authorName.trim() || !message.trim()) {
      setFormError('Nama dan pesan ucapan wajib diisi.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: authorName,
          videoId: favoriteVideoId,
          message
        })
      });
      if (!res.ok) throw new Error('Gagal mengirim ucapan');
      const data = await res.json();
      CLIENT_CACHE.comments = data.comments;
      setComments(data.comments);
      setAuthorName('');
      setMessage('');
    } catch {
      setFormError('Gagal mengirim ucapan. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCommentDelete(commentId) {
    if (deletingCommentId === commentId) return;

    const previous = comments;
    setDeletingCommentId(commentId);
    setComments((prev) => prev.filter((c) => c.id !== commentId));

    try {
      const res = await fetch(`/api/comments?id=${encodeURIComponent(commentId)}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Delete failed');
      const data = await res.json();
      CLIENT_CACHE.comments = data.comments;
      setComments(data.comments);
    } catch {
      setComments(previous);
    } finally {
      setDeletingCommentId(null);
    }
  }

  function renderVideoTag(videoId) {
    const meta = videoMetaById[videoId];
    if (!meta) return null;
    const toneClass = meta.index === 0 ? 'tag-pink' : meta.index === 1 ? 'tag-mint' : 'tag-gold';
    return (
      <span className={`comment-tag ${toneClass}`}>
        NO. {meta.number} &bull; {meta.title}
      </span>
    );
  }

  const isGalleryView = view === 'gallery';
  const isGuideView = view === 'guide';

  return (
    <div className="page-wrap" id="beranda">
      {view === 'home' && <div className="ambient-wash" aria-hidden="true" />}

      <header className="topbar">
        <div className="topbar-inner">
          <Link href="/" className="brand">
            <img
              src="/assets/logo_koleksi_ucapan_natal.jpeg"
              alt="Logo Koleksi Ucapan Natal"
              className="brand-logo"
            />
            <span className="brand-full">EDISI NATAL &amp; TAHUN BARU</span>
            <span className="brand-short">EDISI NATAL</span>
          </Link>

          <nav className="nav-links" aria-label="Navigasi utama">
            <Link href="/" className={view === 'home' ? 'active' : ''}>
              Beranda
            </Link>
            <Link href="/galeri" className={isGalleryView ? 'active' : ''}>
              Galeri Video
            </Link>
            <Link href="/cara-vote" className={isGuideView ? 'active' : ''}>
              Cara Vote
            </Link>
          </nav>

          <div className="topbar-right">
            <span className="top-counter">
              <span className="counter-prefix">{videos.length} VIDEO &bull; </span>
              {totalLikes} APRESIASI
            </span>
            <button type="button" className="share-btn" onClick={() => setShareOpen(true)}>
              <ShareIcon />
              <span>Bagikan</span>
            </button>
          </div>
        </div>
      </header>

      <main className={`container ${isGalleryView || isGuideView ? 'gallery-page' : ''}`}>
        {isGuideView ? (
          <>
            <section className="gallery-hero">
              <span className="pill-badge">PANDUAN RESMI POLLING</span>
              <h1>
                Cara <span className="highlight">Memberikan Suara</span>
              </h1>
              <p>
                Ikuti empat langkah singkat berikut agar suara dan ucapan Natal Anda tercatat
                dengan sah selama periode polling berlangsung.
              </p>
            </section>

            <section className="guide-steps-grid" aria-label="Empat langkah memberikan suara">
              <article className="guide-step-card">
                <span className="step-icon pink">
                  <PlayCircleIcon />
                </span>
                <div>
                  <span className="guide-step-num">LANGKAH 01</span>
                  <h3>Buka &amp; Putar Galeri Video</h3>
                  <p>
                    Tonton ketiga video ucapan Natal &amp; Tahun Baru langsung dari browser tanpa
                    perlu mendaftar atau masuk akun terlebih dahulu.
                  </p>
                </div>
              </article>

              <article className="guide-step-card">
                <span className="step-icon mint">
                  <HeartIcon filled={false} size={16} />
                </span>
                <div>
                  <span className="guide-step-num">LANGKAH 02</span>
                  <h3>Ketuk Tombol Suka</h3>
                  <p>
                    Tekan tombol Suka pada karya favorit Anda. Suara Anda langsung terakumulasi di
                    Papan Peringkat secara waktu nyata.
                  </p>
                </div>
              </article>

              <article className="guide-step-card">
                <span className="step-icon gold">
                  <MessageIcon />
                </span>
                <div>
                  <span className="guide-step-num">LANGKAH 03</span>
                  <h3>Tulis Ucapan &amp; Doa</h3>
                  <p>
                    Sertakan nama dan pesan Natal Anda pada kolom komentar peserta, lalu pilih
                    video favorit yang paling berkesan.
                  </p>
                </div>
              </article>

              <article className="guide-step-card">
                <span className="step-icon neutral">
                  <ShareIcon />
                </span>
                <div>
                  <span className="guide-step-num">LANGKAH 04</span>
                  <h3>Bagikan ke Media Sosial</h3>
                  <p>
                    Klik tombol Bagikan di pojok kanan atas untuk menyalin tautan polling dan
                    mengajak teman atau keluarga ikut memilih.
                  </p>
                </div>
              </article>
            </section>

            <section className="rules-grid" aria-label="Jadwal dan ketentuan polling">
              <div className="schedule-card">
                <h2 className="panel-title">
                  <CalendarIcon />
                  <span>Jadwal Polling</span>
                </h2>
                <dl className="schedule-list">
                  <div className="schedule-row">
                    <dt>Pembukaan Suara</dt>
                    <dd>15 Des 2026</dd>
                  </div>
                  <div className="schedule-row">
                    <dt>Penutupan Suara</dt>
                    <dd className="highlight">31 Des 2026 &bull; 23:59 WIB</dd>
                  </div>
                  <div className="schedule-row">
                    <dt>Pengumuman Terfavorit</dt>
                    <dd>1 Jan 2027</dd>
                  </div>
                </dl>
              </div>

              <div className="terms-card">
                <h2 className="panel-title">
                  <span className="panel-icon-red">
                    <ShieldCheckIcon />
                  </span>
                  <span>Ketentuan Penghitungan Suara</span>
                </h2>
                <ul className="terms-list">
                  <li>
                    <CheckCircleIcon />
                    <span>
                      Setiap pengunjung dapat menyukai lebih dari satu video, dengan batas 1 tanda
                      Suka per video per perangkat.
                    </span>
                  </li>
                  <li>
                    <CheckCircleIcon />
                    <span>
                      Tanda Suka dapat dibatalkan kapan saja dengan menekan kembali tombol yang sama
                      sebelum periode polling ditutup.
                    </span>
                  </li>
                  <li>
                    <CheckCircleIcon />
                    <span>
                      Karya dengan akumulasi Apresiasi tertinggi pada 31 Desember 2026 pukul 23:59
                      WIB menjadi Video Ucapan Terfavorit.
                    </span>
                  </li>
                </ul>
              </div>
            </section>

            <section className="faq-section" aria-label="Pertanyaan umum">
              <p className="eyebrow red">TANYA JAWAB</p>
              <h2>Pertanyaan Umum</h2>

              <div className="faq-list">
                <details className="faq-item" open>
                  <summary>
                    <span>Apakah saya harus login atau membuat akun untuk memberi suara?</span>
                    <ChevronDownIcon />
                  </summary>
                  <p>
                    Tidak perlu. Polling ini terbuka untuk pengunjung umum di media sosial&mdash;Anda
                    dapat langsung menonton video, menekan tombol Suka, dan mengirim ucapan.
                  </p>
                </details>

                <details className="faq-item">
                  <summary>
                    <span>Bolehkah saya menyukai lebih dari satu karya video?</span>
                    <ChevronDownIcon />
                  </summary>
                  <p>
                    Boleh. Anda dapat memberikan tanda Suka pada lebih dari satu video favorit,
                    masing-masing 1 tanda Suka per video per perangkat.
                  </p>
                </details>

                <details className="faq-item">
                  <summary>
                    <span>Apakah ucapan yang saya tulis langsung tampil di halaman?</span>
                    <ChevronDownIcon />
                  </summary>
                  <p>
                    Ya. Begitu Anda mengirim ucapan melalui formulir di halaman Galeri Video, pesan
                    Anda langsung tersimpan dan tampil pada daftar ucapan peserta.
                  </p>
                </details>
              </div>
            </section>

            <section className="cta-banner">
              <div>
                <h2>Siap Memberikan Dukungan Anda?</h2>
                <p>
                  Kembali ke galeri video untuk memutar karya dan memberikan tanda Suka pertama
                  Anda.
                </p>
              </div>
              <Link href="/galeri" className="btn-primary">
                <PlayCircleIcon />
                <span>Ke Galeri Video &amp; Vote</span>
              </Link>
            </section>
          </>
        ) : isGalleryView ? (
          <>
            {/* Centered Gallery Header */}
            <section className="gallery-hero">
              <span className="pill-badge">GALERI &amp; POLLING PUBLIK</span>
              <h1>
                Koleksi Ucapan <span className="highlight">Natal</span>
              </h1>
              <p>
                Putar langsung video pilihan di bawah ini, berikan tanda suka pada karya favorit
                Anda, dan bagikan ucapan hangat untuk sesama.
              </p>
              <div className="summary-pill">
                <span className="summary-item primary">
                  <HeartIcon filled size={13} />
                  <span>{totalLikes} Apresiasi</span>
                </span>
                <span className="summary-divider" aria-hidden="true" />
                <span className="summary-item">
                  <MessageIcon />
                  <span>{comments.length} Ucapan Peserta</span>
                </span>
              </div>
            </section>

            {/* 3 Video Cards */}
            <section aria-label="Daftar video Natal">
              <div className="gallery-grid">
                {videos.map((video, index) => {
                  const isLiked = Boolean(likedMap[video.id]);
                  const isPlaying = playingId === video.id;
                  const count = likes[video.id] ?? 0;
                  const number = String(index + 1).padStart(2, '0');

                  return (
                    <article
                      key={video.id}
                      id={video.id}
                      className={`video-card ${isPlaying ? 'is-playing' : ''}`}
                    >
                      <div className="card-top">
                        <span className="card-num">NO. {number}</span>
                        <span className="card-format">
                          {isPlaying ? 'SEDANG DIPUTAR' : video.subtitle.toUpperCase()}
                        </span>
                      </div>

                      <VideoPlayer
                        video={video}
                        tall
                        registerRef={registerRef}
                        isPlaying={isPlaying}
                        onPlayStart={handlePlayStart}
                        onPlayStop={handlePlayStop}
                      />

                      <div className="card-foot">
                        <div className="card-title-wrap">
                          <h3>{video.title}</h3>
                          <p>{video.subtitle}</p>
                        </div>

                        <button
                          type="button"
                          className={`like-btn ${isLiked ? 'liked' : ''}`}
                          aria-pressed={isLiked}
                          aria-label={`${isLiked ? 'Batal suka' : 'Suka'} ${video.title}`}
                          disabled={pendingId === video.id}
                          onClick={() => toggleLike(video.id)}
                        >
                          <HeartIcon filled={isLiked} size={14} />
                          <span>Suka {count}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Live Leaderboard & Stats */}
            <section className="leaderboard-panel" aria-label="Papan peringkat voting">
              <div className="leaderboard-head">
                <div>
                  <p className="eyebrow muted">STATISTIK LANGSUNG</p>
                  <h2>Papan Peringkat &amp; Statistik Voting</h2>
                </div>

                <div className="leaderboard-totals">
                  <div className="lb-stat">
                    <span>Total Apresiasi</span>
                    <strong className="accent">{totalLikes}</strong>
                  </div>
                  <span className="lb-sep" aria-hidden="true" />
                  <div className="lb-stat">
                    <span>Pemimpin Sementara</span>
                    <strong>{leader?.title ?? '-'}</strong>
                  </div>
                </div>
              </div>

              <div className="leaderboard-grid">
                {rankedVideos.map((video, idx) => {
                  const count = Number(likes[video.id]) || 0;
                  const pct = totalLikes > 0 ? (count / totalLikes) * 100 : 0;
                  const rank = idx + 1;
                  const barTone = rank === 1 ? 'bar-red' : rank === 2 ? 'bar-gold' : 'bar-green';

                  return (
                    <div key={video.id} className="lb-card">
                      <div className="lb-card-top">
                        <span className={`rank-badge ${rank === 1 ? 'top' : ''}`}>#{rank}</span>
                        <span className="lb-card-score">
                          {count} Suka ({pct.toFixed(1)}%)
                        </span>
                      </div>
                      <h3>{video.title}</h3>
                      <div className="lb-track" aria-hidden="true">
                        <div className={`lb-fill ${barTone}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Comments & Wishes */}
            <section className="comments-section" id="ucapan">
              <div className="gallery-head">
                <div>
                  <p className="eyebrow red">SUARA PENGUNJUNG</p>
                  <h2>Ucapan &amp; Komentar Peserta</h2>
                </div>
                <span className="gallery-note">
                  Menampilkan {comments.length} ucapan terbaru
                </span>
              </div>

              <div className="comments-layout">
                <form className="comment-form" onSubmit={handleCommentSubmit}>
                  <h3>Tulis Ucapan Natal</h3>

                  <label className="field">
                    <span>Nama Anda</span>
                    <input
                      type="text"
                      placeholder="Contoh: Nadya Pratama"
                      maxLength={60}
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      required
                    />
                  </label>

                  <label className="field">
                    <span>Video Favorit</span>
                    <select
                      value={favoriteVideoId}
                      onChange={(e) => setFavoriteVideoId(e.target.value)}
                    >
                      {videos.map((v, idx) => (
                        <option key={v.id} value={v.id}>
                          NO. {String(idx + 1).padStart(2, '0')} &bull; {v.title}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="field">
                    <span>Pesan &amp; Doa Natal</span>
                    <textarea
                      rows={4}
                      placeholder="Bagikan kesan atau doa hangat untuk Natal & Tahun Baru..."
                      maxLength={300}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      required
                    />
                  </label>

                  {formError && <p className="form-error">{formError}</p>}

                  <button type="submit" className="btn-submit" disabled={submitting}>
                    <SendIcon />
                    <span>{submitting ? 'Mengirim...' : 'Kirim Ucapan'}</span>
                  </button>
                </form>

                <div className="comments-grid">
                  {comments.length === 0 ? (
                    <div className="comments-empty">
                      <p>Belum ada ucapan yang masuk.</p>
                      <span>Jadilah yang pertama menuliskan doa dan kesan Natal Anda.</span>
                    </div>
                  ) : (
                    comments.map((item) => (
                      <CommentCard
                        key={item.id}
                        item={item}
                        tag={renderVideoTag(item.videoId)}
                        deleting={deletingCommentId === item.id}
                        onDelete={handleCommentDelete}
                      />
                    ))
                  )}
                </div>
              </div>
            </section>
          </>
        ) : (
          <>
            {/* Hero */}
            <section className="hero">
              <div className="hero-left">
                <span className="pill-badge">POLLING DIBUKA &bull; 15 - 31 DESEMBER 2026</span>
                <h1>
                  Rayakan Natal Lewat{' '}
                  <span className="highlight">Karya Video</span> Pilihan
                </h1>
                <p className="hero-desc">
                  Tonton tiga video ucapan Natal &amp; Tahun Baru dari para kreator, berikan tanda
                  suka pada favorit Anda, dan ikut meramaikan papan peringkat publik.
                </p>

                <div className="hero-actions">
                  <Link href="/galeri" className="btn-primary">
                    <PlayCircleIcon />
                    <span>Mulai Menonton &amp; Vote</span>
                  </Link>
                  <Link href="/cara-vote" className="btn-secondary">
                    Pelajari Mekanisme
                  </Link>
                </div>

                <div className="hero-stats">
                  <div className="stat-item">
                    <strong className="stat-primary">{totalLikes}</strong>
                    <span>Apresiasi Terkumpul</span>
                  </div>
                  <div className="stat-item">
                    <strong>{videos.length} Karya</strong>
                    <span>Video Ucapan Finalis</span>
                  </div>
                  <div className="stat-item">
                    <strong>{comments.length} Ucapan</strong>
                    <span>Pesan Peserta Aktif</span>
                  </div>
                </div>
              </div>

              <div className="hero-right">
                <div className="hero-photo-card">
                  <img
                    src="/assets/foto_hero_polling_natal.jpeg"
                    alt="Suasana Natal dan hiasan lilin"
                    className="hero-photo"
                  />
                </div>

                {leader && (
                  <div className="leader-card">
                    <span className="rank-chip">#1</span>
                    <div className="leader-info">
                      <span className="leader-label">PEMIMPIN SEMENTARA</span>
                      <strong>{leader.title}</strong>
                    </div>
                    <span className="leader-score">
                      {leaderLikes} Suka ({leaderShare}%)
                    </span>
                  </div>
                )}
              </div>
            </section>

            {/* Panduan Singkat */}
            <section className="steps-section" id="panduan">
              <p className="eyebrow green">PANDUAN SINGKAT</p>
              <h2>Tiga Langkah Berpartisipasi</h2>

              <div className="steps-grid">
                <div className="step-card">
                  <span className="step-icon pink">
                    <PlayCircleIcon />
                  </span>
                  <div className="step-content">
                    <h3>1. Tonton Karya Pilihan</h3>
                    <p>
                      Putar langsung ketiga video ucapan berdurasi singkat tanpa perlu masuk akun
                      atau mengunduh aplikasi.
                    </p>
                  </div>
                </div>

                <div className="step-card">
                  <span className="step-icon mint">
                    <HeartIcon filled={false} size={16} />
                  </span>
                  <div className="step-content">
                    <h3>2. Berikan Tanda Suka</h3>
                    <p>
                      Ketuk tombol Suka pada karya favorit Anda. Setiap suara langsung memperbarui
                      papan peringkat secara langsung.
                    </p>
                  </div>
                </div>

                <div className="step-card">
                  <span className="step-icon gold">
                    <MessageIcon />
                  </span>
                  <div className="step-content">
                    <h3>3. Tinggalkan Ucapan</h3>
                    <p>
                      Tulis doa Natal dan harapan Tahun Baru Anda di halaman Galeri Video, lalu
                      bagikan tautan polling ini ke keluarga dan teman.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Karya Finalis */}
            <section className="gallery-section" id="galeri">
              <div className="gallery-head">
                <div>
                  <p className="eyebrow red">KARYA FINALIS</p>
                  <h2>Pilih Video Favorit Anda</h2>
                </div>
                <span className="gallery-note">KLIK SUKA UNTUK MEMBERI SUARA LANGSUNG</span>
              </div>

              <div className="gallery-grid">
                {videos.map((video, index) => {
                  const isLiked = Boolean(likedMap[video.id]);
                  const isPlaying = playingId === video.id;
                  const count = likes[video.id] ?? 0;
                  const number = String(index + 1).padStart(2, '0');
                  const rank = rankById[video.id] ?? index + 1;

                  return (
                    <article
                      key={video.id}
                      id={video.id}
                      className={`video-card ${isPlaying ? 'is-playing' : ''}`}
                    >
                      <div className="card-top">
                        <span className="card-num">NO. {number}</span>
                        <span className={`rank-badge ${rank === 1 ? 'top' : ''}`}>
                          {isPlaying ? 'Sedang Diputar' : `Peringkat #${rank}`}
                        </span>
                      </div>

                      <VideoPlayer
                        video={video}
                        tall={false}
                        registerRef={registerRef}
                        isPlaying={isPlaying}
                        onPlayStart={handlePlayStart}
                        onPlayStop={handlePlayStop}
                      />

                      <div className="card-foot">
                        <div className="card-title-wrap">
                          <h3>{video.title}</h3>
                          <p>{video.subtitle}</p>
                        </div>

                        <button
                          type="button"
                          className={`like-btn ${isLiked ? 'liked' : ''}`}
                          aria-pressed={isLiked}
                          aria-label={`${isLiked ? 'Batal suka' : 'Suka'} ${video.title}`}
                          disabled={pendingId === video.id}
                          onClick={() => toggleLike(video.id)}
                        >
                          <HeartIcon filled={isLiked} size={14} />
                          <span>Suka {count}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Ucapan Terpilih Preview on Home */}
            <section className="featured-comments">
              <div className="gallery-head">
                <div>
                  <p className="eyebrow red">UCAPAN TERPILIH</p>
                  <h2>Hangatnya Suara Pengunjung</h2>
                </div>
                <Link href="/galeri#ucapan" className="gallery-note link-note">
                  {comments.length} UCAPAN TELAH TERKIRIM &rarr;
                </Link>
              </div>

              {comments.length === 0 ? (
                <div className="comments-empty compact">
                  <p>Belum ada ucapan yang masuk.</p>
                  <Link href="/galeri#ucapan" className="btn-secondary">
                    Tulis Ucapan Pertama
                  </Link>
                </div>
              ) : (
                <div className="comments-grid">
                  {comments.slice(0, 2).map((item) => (
                    <CommentCard
                      key={item.id}
                      item={item}
                      tag={renderVideoTag(item.videoId)}
                      deleting={deletingCommentId === item.id}
                      onDelete={handleCommentDelete}
                    />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <span className="footer-greeting">Selamat Hari Natal &amp; Menyambut Tahun Baru</span>
          <span className="footer-tag">KOLEKSI UCAPAN &bull; 2026&ndash;2027</span>
        </div>
      </footer>

      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        videos={videos}
        likes={likes}
        totalLikes={totalLikes}
      />

      <nav className="mobile-bottom-nav" aria-label="Navigasi mobile">
        <Link href="/" className={view === 'home' ? 'active' : ''}>
          <HomeNavIcon active={view === 'home'} />
          <span>Beranda</span>
        </Link>
        <Link href="/galeri" className={isGalleryView ? 'active' : ''}>
          <GalleryNavIcon active={isGalleryView} />
          <span>Galeri</span>
        </Link>
        <Link href="/cara-vote" className={isGuideView ? 'active' : ''}>
          <VoteNavIcon active={isGuideView} />
          <span>Cara Vote</span>
        </Link>
      </nav>
    </div>
  );
}
