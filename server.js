import express from 'express';
import cors from 'cors';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// yt-dlp binary shipped by youtube-dl-exec
const YT_DLP = path.join(__dirname, 'node_modules', 'youtube-dl-exec', 'bin', 'yt-dlp.exe');
// FFmpeg binary shipped by ffmpeg-static (needed for merging dash streams / mp3 conversion)
let FFMPEG = null;
try {
  FFMPEG = require('ffmpeg-static');
} catch {
  /* optional */
}

const app = express();
app.use(cors());
app.use(express.json());

// Helper: run yt-dlp and collect JSON output
function ytDlpJSON(url, extraArgs = []) {
  return new Promise((resolve, reject) => {
    const args = [
      '--dump-single-json',
      '--no-warnings',
      '--no-call-home',
      '--no-check-certificate',
      '--prefer-free-formats',
      '--no-playlist',
      ...extraArgs,
      url,
    ];
    const proc = spawn(YT_DLP, args, { windowsHide: true });
    let stdout = '';
    let stderr = '';
    proc.stdout.on('data', (d) => (stdout += d.toString()));
    proc.stderr.on('data', (d) => (stderr += d.toString()));
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code !== 0) return reject(new Error(stderr || `yt-dlp exit ${code}`));
      try {
        resolve(JSON.parse(stdout));
      } catch (e) {
        reject(new Error('Failed to parse yt-dlp output'));
      }
    });
  });
}

function sanitize(name) {
  return (name || 'video')
    .replace(/[\/\\?%*:|"<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || 'video';
}

function fmtDuration(s) {
  if (!s || !isFinite(s)) return '—';
  const sec = Math.floor(s);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const r = sec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function fmtCount(n) {
  if (n == null) return undefined;
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  return String(n);
}

function fmtBytes(b) {
  if (!b) return undefined;
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(b) / Math.log(k));
  return `${(b / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

// ──────────────────────────────────────────────────────────────
// GET /api/info?url=<videoUrl>
// Returns metadata + available qualities for the picker UI
// ──────────────────────────────────────────────────────────────
app.get('/api/info', async (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'Missing url' });

  try {
    const info = await ytDlpJSON(url);

    // Build a clean list of unique video qualities (heights) and the best audio
    const heightsSeen = new Set();
    const videoFormats = [];
    let bestAudio = null;

    (info.formats || []).forEach((f) => {
      // Skip storyboards / images
      if (f.vcodec === 'none' && f.acodec === 'none') return;

      if (f.vcodec && f.vcodec !== 'none' && f.height) {
        if (!heightsSeen.has(f.height)) {
          heightsSeen.add(f.height);
          videoFormats.push({
            height: f.height,
            ext: f.ext,
            filesize: f.filesize || f.filesize_approx || null,
            tbr: f.tbr,
            hasAudio: f.acodec && f.acodec !== 'none',
          });
        }
      }
      if (f.acodec && f.acodec !== 'none' && (!f.vcodec || f.vcodec === 'none')) {
        if (!bestAudio || (f.abr || 0) > (bestAudio.abr || 0)) {
          bestAudio = { abr: f.abr, ext: f.ext, filesize: f.filesize || f.filesize_approx || null };
        }
      }
    });

    videoFormats.sort((a, b) => b.height - a.height);

    res.json({
      title: info.title || 'فيديو',
      thumbnail: info.thumbnail || (info.thumbnails && info.thumbnails.slice(-1)[0]?.url) || null,
      duration: fmtDuration(info.duration),
      uploader: info.uploader || info.channel || info.uploader_id || null,
      views: fmtCount(info.view_count),
      extractor: info.extractor_key || info.extractor,
      videoFormats: videoFormats.length
        ? videoFormats.map((v) => ({
            height: v.height,
            label: `${v.height}p`,
            ext: v.ext === 'mp4' ? 'mp4' : 'mp4',
            size: fmtBytes(v.filesize),
          }))
        : [
            { height: 1080, label: '1080p', ext: 'mp4' },
            { height: 720, label: '720p', ext: 'mp4' },
            { height: 480, label: '480p', ext: 'mp4' },
          ],
      audio: bestAudio
        ? { abr: bestAudio.abr || 192, ext: 'mp3', size: fmtBytes(bestAudio.filesize) }
        : { abr: 192, ext: 'mp3' },
    });
  } catch (err) {
    console.error('[/api/info]', err.message);
    res.status(500).json({ error: err.message || 'Failed to fetch info' });
  }
});

// ──────────────────────────────────────────────────────────────
// GET /api/download?url=...&height=720&type=video|audio&title=...
// Streams the final media file directly to the client as an attachment.
// Browser will save it like any normal file — no redirect, no proxy.
// ──────────────────────────────────────────────────────────────
app.get('/api/download', async (req, res) => {
  const { url, height, type, title } = req.query;
  if (!url) return res.status(400).send('Missing url');

  const isAudio = type === 'audio';
  const ext = isAudio ? 'mp3' : 'mp4';
  const filename = sanitize(title || 'video') + '.' + ext;

  res.setHeader('Content-Type', isAudio ? 'audio/mpeg' : 'video/mp4');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${encodeURIComponent(filename).replace(/['()]/g, escape)}"; filename*=UTF-8''${encodeURIComponent(filename)}`
  );

  const args = [
    '--no-warnings',
    '--no-call-home',
    '--no-check-certificate',
    '--no-playlist',
    '-o', '-', // output to stdout
    '--quiet',
  ];

  if (FFMPEG) args.push('--ffmpeg-location', FFMPEG);

  if (isAudio) {
    args.push('-f', 'bestaudio/best');
    args.push('--extract-audio', '--audio-format', 'mp3', '--audio-quality', '0');
  } else {
    const h = parseInt(height, 10) || 720;
    // Prefer pre-merged mp4 to avoid needing ffmpeg (works on most platforms incl. TikTok/Instagram)
    // Fall back to best video+audio merge if available
    args.push(
      '-f',
      `best[ext=mp4][height<=${h}]/best[height<=${h}]/bestvideo[height<=${h}]+bestaudio/best`,
      '--merge-output-format',
      'mp4'
    );
  }

  args.push(url);

  const proc = spawn(YT_DLP, args, { windowsHide: true });

  proc.stdout.pipe(res);

  let stderr = '';
  proc.stderr.on('data', (d) => (stderr += d.toString()));

  proc.on('error', (err) => {
    console.error('[/api/download] spawn error:', err.message);
    if (!res.headersSent) res.status(500);
    res.end();
  });

  proc.on('close', (code) => {
    if (code !== 0) {
      console.error('[/api/download] yt-dlp failed:', stderr);
    }
    if (!res.writableEnded) res.end();
  });

  // If the client disconnects, kill yt-dlp so we don't leak processes
  req.on('close', () => {
    if (!proc.killed) proc.kill('SIGKILL');
  });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ytdlp: YT_DLP, ffmpeg: FFMPEG || null });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`✓ Video API server running on http://localhost:${PORT}`);
  console.log(`  yt-dlp: ${YT_DLP}`);
  console.log(`  ffmpeg: ${FFMPEG || '(not bundled)'}`);
});
