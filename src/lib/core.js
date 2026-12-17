'use strict';
/* Pure logic shared by main process and tests. No Electron imports here. */

const VERSION = '3.9.0';

const SITES = [
  ['YouTube', /(^|\.)youtube\.com$|(^|\.)youtu\.be$/],
  ['TikTok', /(^|\.)tiktok\.com$/],
  ['Instagram', /(^|\.)instagram\.com$/],
  ['Facebook', /(^|\.)facebook\.com$|(^|\.)fb\.watch$/],
  ['X', /(^|\.)x\.com$|(^|\.)twitter\.com$/],
  ['Reddit', /(^|\.)reddit\.com$/],
  ['Vimeo', /(^|\.)vimeo\.com$/],
  ['Twitch', /(^|\.)twitch\.tv$/],
  ['SoundCloud', /(^|\.)soundcloud\.com$/],
];
const DIRECT_MEDIA = /\.(mp4|mkv|webm|mov|mp3|m4a|wav|flac|ogg)(\?|#|$)/i;

/* Validate a user-supplied link. Only http/https, must have a real host.
   Bare domains (youtube.com/...) get https:// prepended, as in the UI. */
function parseUrl(input) {
  const raw = String(input || '').trim();
  if (!raw) return null;
  if (/[\s<>"'`]/.test(raw)) return null;
  let u = raw;
  if (!/^https?:\/\//i.test(u)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return null; // other schemes rejected
    u = 'https://' + u;
  }
  let L;
  try { L = new URL(u); } catch (e) { return null; }
  if (L.protocol !== 'http:' && L.protocol !== 'https:') return null;
  if (!L.hostname.includes('.')) return null;
  const site = SITES.find((x) => x[1].test(L.hostname));
  return { url: L.href, site: site ? site[0] : (DIRECT_MEDIA.test(L.pathname) ? 'Direct link' : null), host: L.hostname };
}

/* Quality tables mirror the UI options exactly. */
const VQ = [
  { label: 'Best available', height: 0 },
  { label: '1080p', height: 1080 },
  { label: '720p', height: 720 },
  { label: '480p', height: 480 },
];
const AQ = [
  { label: '320 kbps', kbps: 320 },
  { label: '192 kbps', kbps: 192 },
  { label: '128 kbps', kbps: 128 },
  { label: '96 kbps', kbps: 96 },
];

function formatSelector(type, q) {
  if (type === 'a') return 'ba/b';
  const h = (VQ[q] || VQ[0]).height;
  if (!h) return 'bv*+ba/b';
  return `bv*[height<=${h}]+ba/b[height<=${h}]/b`;
}

function fmtTimeArg(sec) {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const p = (n) => String(n).padStart(2, '0');
  return `${p(h)}:${p(m)}:${p(s)}`;
}

/* Build the yt-dlp argument array for one download job. Never a shell string.
   job: {url,type:'v'|'a',q,clipStart,clipEnd,embed,subs,sponsor,overwrite}
   opts: {folder, limitMBs, ffmpegDir} */
function buildYtDlpArgs(job, opts) {
  const args = [
    '--no-playlist', '--newline', '--no-warnings', '--continue', '--part',
    '--retries', '3', '--fragment-retries', '3',
    '--windows-filenames',
    '-P', opts.folder,
    // Distinct suffixes so an MP3 extraction never deletes/clobbers the MP4
    // of the same video, and a clip never overwrites the full download.
    '-o', '%(title).180B [%(id)s]' +
      (job.type === 'a' ? ' (MP3)' : '') +
      ((job.clipStart || 0) > 0 || (job.clipEnd || 0) > 0 ? ' (clip)' : '') +
      '.%(ext)s',
    '--progress-template',
    'download:PROGRESS:%(progress._percent_str)s|%(progress._speed_str)s|%(progress._eta_str)s|%(progress.downloaded_bytes)s|%(progress.total_bytes_estimate)s',
    '-f', formatSelector(job.type, job.q),
  ];
  if (opts.ffmpegDir) args.push('--ffmpeg-location', opts.ffmpegDir);
  if (opts.limitMBs > 0) args.push('--limit-rate', `${opts.limitMBs}M`);
  if (job.overwrite) args.push('--force-overwrites'); else args.push('--no-overwrites');
  if (job.type === 'a') {
    args.push('-x', '--audio-format', 'mp3', '--audio-quality', `${(AQ[job.q] || AQ[1]).kbps}K`);
  } else {
    args.push('--merge-output-format', 'mp4');
  }
  const cs = job.clipStart || 0, ce = job.clipEnd || 0;
  if (cs > 0 || ce > 0) {
    args.push('--download-sections', `*${fmtTimeArg(cs)}-${ce > 0 ? fmtTimeArg(ce) : 'inf'}`,
      '--force-keyframes-at-cuts');
  }
  if (job.embed) args.push('--embed-thumbnail', '--embed-metadata');
  if (job.subs && job.type !== 'a') {
    args.push('--write-subs', '--write-auto-subs', '--sub-langs', 'en.*,bn.*', '--embed-subs');
  }
  if (job.sponsor) args.push('--sponsorblock-remove', 'sponsor,selfpromo,interaction');
  args.push('--', job.url);
  return args;
}

function buildProbeArgs(url, flat) {
  const args = ['-J', '--no-warnings', '--socket-timeout', '30', '--extractor-retries', '1'];
  if (flat) args.push('--flat-playlist'); else args.push('--no-playlist');
  args.push('--', url);
  return args;
}

/* Parse one stdout line from yt-dlp. Returns null or an event object. */
function parseYtDlpLine(line) {
  const s = String(line || '').trim();
  if (!s) return null;
  if (s.startsWith('PROGRESS:')) {
    const [pct, speed, eta, done, total] = s.slice(9).split('|').map((x) => (x || '').trim());
    const pc = parseFloat(pct);
    return {
      kind: 'progress',
      percent: Number.isFinite(pc) ? Math.min(100, Math.max(0, pc)) : null,
      speed: speed && speed !== 'NA' ? speed : '',
      eta: eta && eta !== 'NA' ? eta : '',
      downloaded: Number(done) || 0,
      total: Number(total) || 0,
    };
  }
  let m = s.match(/^\[download\] Destination: (.+)$/);
  if (m) return { kind: 'destination', path: m[1].trim() };
  m = s.match(/^\[Merger\] Merging formats into "(.+)"$/);
  if (m) return { kind: 'destination', path: m[1].trim() };
  m = s.match(/^\[ExtractAudio\] Destination: (.+)$/);
  if (m) return { kind: 'destination', path: m[1].trim() };
  if (/has already been downloaded/.test(s)) {
    const p = s.match(/^\[download\] (.+?) has already been downloaded/);
    return { kind: 'already', path: p ? p[1].trim() : '' };
  }
  if (/^\[(EmbedThumbnail|Metadata|SubtitlesConvertor|VideoConvertor|Fixup)/.test(s)) {
    return { kind: 'postprocess', text: s };
  }
  if (/^ERROR:/.test(s)) return { kind: 'error', text: s.replace(/^ERROR:\s*/, '') };
  return null;
}

/* ffmpeg conversion args. format: MP4|MKV|MP3|WAV|GIF */
function buildConvertArgs(input, output, format) {
  const base = ['-hide_banner', '-nostdin', '-y', '-i', input];
  const prog = ['-progress', 'pipe:1', '-nostats'];
  switch (String(format).toUpperCase()) {
    case 'MP4':
      return [...base, '-map', '0:v:0?', '-map', '0:a:0?', '-c:v', 'libx264', '-preset', 'medium',
        '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', ...prog, output];
    case 'MKV':
      return [...base, '-map', '0', '-c', 'copy', ...prog, output];
    case 'MP3':
      return [...base, '-vn', '-c:a', 'libmp3lame', '-b:a', '320k', ...prog, output];
    case 'WAV':
      return [...base, '-vn', '-c:a', 'pcm_s16le', ...prog, output];
    case 'GIF':
      return [...base, '-vf', 'fps=12,scale=640:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse',
        '-loop', '0', ...prog, output];
    default:
      throw new Error('Unsupported format: ' + format);
  }
}

/* Parse ffmpeg -progress key=value block line. */
function parseFfmpegProgress(line) {
  const m = String(line || '').match(/^out_time_ms=(\d+)$/);
  if (m) return { kind: 'time', seconds: Number(m[1]) / 1e6 };
  if (/^progress=end$/.test(String(line || '').trim())) return { kind: 'end' };
  return null;
}

/* Next run timestamp for a schedule. repeat: once|day|wk (weekdays).
   `from` is a Date used as "now" (injectable for tests). */
function nextRun(hour, minute, repeat, from) {
  const now = from ? new Date(from) : new Date();
  const d = new Date(now);
  d.setHours(hour, minute, 0, 0);
  if (d <= now) d.setDate(d.getDate() + 1);
  if (repeat === 'wk') while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() + 1);
  return d.getTime();
}
function advanceSchedule(sched, from) {
  const d = new Date(sched.next);
  return nextRun(d.getHours(), d.getMinutes(), sched.repeat, from || new Date(sched.next + 1000));
}

function compareVersion(a, b) {
  const pa = String(a).split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b).split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) < (pb[i] || 0) ? -1 : 1;
  }
  return 0;
}

/* Rough size estimate (MB) from probed formats; null when unknown. */
function estimateSizeMB(meta, type, q) {
  if (!meta || !Array.isArray(meta.formats) || !meta.formats.length) return null;
  const dur = meta.duration || 0;
  const sizeOf = (f) => f.filesize || f.filesize_approx || (f.tbr && dur ? (f.tbr * 1000 / 8) * dur : 0);
  if (type === 'a') {
    const kbps = (AQ[q] || AQ[1]).kbps;
    return dur ? (kbps * 1000 / 8) * dur / 1e6 : null;
  }
  const h = (VQ[q] || VQ[0]).height;
  const vids = meta.formats.filter((f) => f.vcodec && f.vcodec !== 'none' && (!h || (f.height || 0) <= h));
  const auds = meta.formats.filter((f) => f.acodec && f.acodec !== 'none' && (!f.vcodec || f.vcodec === 'none'));
  const best = (arr) => arr.reduce((m, f) => Math.max(m, sizeOf(f)), 0);
  const total = best(vids) + best(auds);
  return total ? total / 1e6 : null;
}

function hueOf(s) { let x = 0; for (const c of String(s)) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x % 360; }

module.exports = {
  VERSION, SITES, parseUrl, VQ, AQ, formatSelector, buildYtDlpArgs, buildProbeArgs,
  parseYtDlpLine, buildConvertArgs, parseFfmpegProgress, nextRun, advanceSchedule,
  compareVersion, estimateSizeMB, hueOf, fmtTimeArg,
};
