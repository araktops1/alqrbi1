import { Platform } from './platformDetector';

export interface VideoFormat {
  id: string;
  label: string;
  quality: string;
  type: 'video' | 'audio';
  ext: string;
  size?: string;
  icon: string;
  height?: number;
  abr?: number;
}

export interface VideoInfo {
  title: string;
  thumbnail: string;
  duration: string;
  author: string;
  platform: string;
  views?: string;
  formats: VideoFormat[];
  originalUrl: string;
}

interface ApiInfoResponse {
  title: string;
  thumbnail: string | null;
  duration: string;
  uploader: string | null;
  views?: string;
  extractor?: string;
  videoFormats: { height: number; label: string; ext: string; size?: string }[];
  audio: { abr: number; ext: string; size?: string };
}

const FALLBACK_THUMB = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><rect width="640" height="360" fill="#1e293b"/><text x="50%" y="50%" font-family="sans-serif" font-size="28" fill="#64748b" text-anchor="middle" dominant-baseline="middle">VIDEO</text></svg>`
);

function videoIconFor(h: number): string {
  if (h >= 2160) return '🎯';
  if (h >= 1080) return '🎬';
  if (h >= 720) return '📹';
  if (h >= 480) return '📺';
  return '📱';
}

function videoLabelFor(h: number): string {
  if (h >= 2160) return '4K Ultra HD';
  if (h >= 1440) return '2K QHD';
  if (h >= 1080) return 'Full HD';
  if (h >= 720) return 'HD';
  if (h >= 480) return 'SD';
  return 'منخفض';
}

export async function fetchVideoInfo(url: string, platform: Platform): Promise<VideoInfo> {
  const res = await fetch(`/api/info?url=${encodeURIComponent(url)}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'فشل تحليل الرابط' }));
    throw new Error(err.error || 'فشل تحليل الرابط');
  }
  const data: ApiInfoResponse = await res.json();

  const formats: VideoFormat[] = [];

  data.videoFormats.forEach((f) => {
    formats.push({
      id: `v${f.height}`,
      label: videoLabelFor(f.height),
      quality: f.label,
      type: 'video',
      ext: 'mp4',
      size: f.size,
      icon: videoIconFor(f.height),
      height: f.height,
    });
  });

  // Audio: provide a few common bitrates (yt-dlp will reencode with ffmpeg)
  const audioOptions = [
    { abr: 320, label: 'صوت عالي الجودة', icon: '🎵' },
    { abr: 192, label: 'صوت جيد', icon: '🎶' },
    { abr: 128, label: 'صوت عادي', icon: '🎤' },
  ];
  audioOptions.forEach((a) => {
    formats.push({
      id: `a${a.abr}`,
      label: a.label,
      quality: `${a.abr} kbps`,
      type: 'audio',
      ext: 'mp3',
      icon: a.icon,
      abr: a.abr,
    });
  });

  return {
    title: data.title,
    thumbnail: data.thumbnail || FALLBACK_THUMB,
    duration: data.duration,
    author: data.uploader ? `@${data.uploader}` : `@${platform.nameAr}`,
    platform: platform.nameAr,
    views: data.views,
    formats,
    originalUrl: url,
  };
}

export function safeFilename(title: string, ext: string): string {
  const base = (title || 'video')
    .replace(/[\/\\?%*:|"<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || 'video';
  return `${base}.${ext}`;
}

/**
 * Download via our backend stream. We use fetch + ReadableStream so we can show
 * real progress, then save to disk via Blob + <a download>.
 */
export async function downloadFromBackend(
  originalUrl: string,
  format: VideoFormat,
  title: string,
  onProgress: (percent: number, loadedBytes: number) => void,
  signal?: AbortSignal
): Promise<void> {
  const params = new URLSearchParams({
    url: originalUrl,
    type: format.type,
    title,
  });
  if (format.type === 'video' && format.height) {
    params.set('height', String(format.height));
  }
  if (format.type === 'audio' && format.abr) {
    params.set('abr', String(format.abr));
  }

  const res = await fetch(`/api/download?${params.toString()}`, { signal });
  if (!res.ok || !res.body) {
    throw new Error('فشل بدء التنزيل من الخادم');
  }

  // We don't know total size (yt-dlp streams), so progress is loaded-based fake-percent
  const reader = res.body.getReader();
  const chunks: BlobPart[] = [];
  let loaded = 0;
  // Heuristic: assume up to 100MB for a fake percent ramp (so user sees motion)
  // Real percent jumps to 100 when stream completes.
  const FAKE_TOTAL = 100 * 1024 * 1024;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      // Copy into a fresh ArrayBuffer so the BlobPart typing is strict-safe
      const copy = new Uint8Array(value.byteLength);
      copy.set(value);
      chunks.push(copy.buffer);
      loaded += value.length;
      const pct = Math.min(95, (loaded / FAKE_TOTAL) * 100);
      onProgress(pct, loaded);
    }
  }

  onProgress(100, loaded);

  const blob = new Blob(chunks, {
    type: format.type === 'audio' ? 'audio/mpeg' : 'video/mp4',
  });
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = safeFilename(title, format.ext);
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
    a.remove();
  }, 1500);
}

export function formatFileSize(bytes: number): string {
  if (!bytes) return '0 بايت';
  const k = 1024;
  const sizes = ['بايت', 'كيلوبايت', 'ميجابايت', 'جيجابايت'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}
