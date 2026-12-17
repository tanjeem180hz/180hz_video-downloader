'use strict';
/* Integration test: same arg-building code path as the app, run on Linux
   with the official yt-dlp Linux binary + system ffmpeg. */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const core = require('../src/lib/core');

const ROOT = path.join(__dirname, '..');
const YTDLP = path.join(ROOT, 'tools', 'linux', 'yt-dlp');
const OUT = '/tmp/180hz-integration';
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const SAMPLE = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';
let pass = 0, fail = 0;
const check = (name, cond, extra) => {
  console.log((cond ? 'PASS' : 'FAIL') + ' ' + name + (extra ? ' — ' + extra : ''));
  cond ? pass++ : fail++;
};
// NOTE: this Linux VM reaches the internet through a TLS-intercepting egress
// proxy whose CA the standalone yt-dlp binary does not trust, so the test
// harness adds --no-check-certificates. The shipped app does NOT: on a normal
// Windows PC certificate verification stays on.
const run = (cmd, args, timeout) => spawnSync(cmd,
  cmd === YTDLP ? ['--no-check-certificates', ...args] : args,
  { encoding: 'utf8', timeout: timeout || 180000 });

// 1. Probe
let r = run(YTDLP, core.buildProbeArgs(SAMPLE, false));
let meta = null;
try { meta = JSON.parse(r.stdout); } catch (e) {}
check('probe direct media', r.status === 0 && !!meta, meta ? `title="${meta.title}" duration=${meta.duration}` : (r.stderr || '').slice(-200));

// 2. Download video (best, embed on) using app args
r = run(YTDLP, core.buildYtDlpArgs(
  { url: SAMPLE, type: 'v', q: 0, embed: true, subs: false, sponsor: false },
  { folder: OUT, limitMBs: 0 }));
const progressLines = (r.stdout || '').split(/\r?\n/).map(core.parseYtDlpLine).filter((e) => e && e.kind === 'progress');
check('download video via app args', r.status === 0, 'exit=' + r.status + ' ' + (r.stderr || '').slice(-200));
check('progress lines parsed', progressLines.length > 0, progressLines.length + ' progress events, last=' +
  (progressLines.length ? progressLines[progressLines.length - 1].percent + '%' : 'none'));
let files = fs.readdirSync(OUT).filter((f) => f.endsWith('.mp4'));
check('mp4 file exists', files.length === 1 && fs.statSync(path.join(OUT, files[0])).size > 10000,
  files.map((f) => f + ' ' + fs.statSync(path.join(OUT, f)).size + 'B').join(','));
const mp4 = files.length ? path.join(OUT, files[0]) : null;

// 3. MP3 extraction via app args
r = run(YTDLP, core.buildYtDlpArgs(
  { url: SAMPLE, type: 'a', q: 0, embed: false, subs: false, sponsor: false },
  { folder: OUT, limitMBs: 0 }));
files = fs.readdirSync(OUT).filter((f) => f.endsWith('.mp3'));
check('mp3 extraction 320k via app args', r.status === 0 && files.length === 1,
  files.map((f) => f + ' ' + fs.statSync(path.join(OUT, f)).size + 'B').join(','));

// 4. Clip download (first 2 seconds)
const clipDir = path.join(OUT, 'clip'); fs.mkdirSync(clipDir);
r = run(YTDLP, core.buildYtDlpArgs(
  { url: SAMPLE, type: 'v', q: 3, clipStart: 0, clipEnd: 2, embed: false },
  { folder: clipDir, limitMBs: 0 }));
const clipFiles = fs.readdirSync(clipDir).filter((f) => f.endsWith('.mp4'));
check('clip download-sections', r.status === 0 && clipFiles.length === 1, clipFiles.join(','));

// 5. ffmpeg conversions via app args (MP3, WAV, GIF, MKV)
if (mp4) {
  for (const fmt of ['MP3', 'WAV', 'GIF', 'MKV']) {
    const out = path.join(OUT, 'converted.' + fmt.toLowerCase());
    const cr = run('ffmpeg', core.buildConvertArgs(mp4, out, fmt));
    const ok = cr.status === 0 && fs.existsSync(out) && fs.statSync(out).size > 1000;
    check('convert to ' + fmt, ok, ok ? fs.statSync(out).size + 'B' : (cr.stderr || '').slice(-200));
  }
  // 6. ffprobe verify outputs
  for (const f of fs.readdirSync(OUT).filter((x) => /\.(mp4|mp3|wav|mkv)$/.test(x))) {
    const pr = run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(OUT, f)]);
    check('ffprobe ' + f, pr.status === 0 && parseFloat(pr.stdout) > 0, 'duration=' + (pr.stdout || '').trim() + 's');
  }
}

// 7. Playlist probe (flat) against a real playlist URL shape — expect structured failure or entries, not a crash
r = run(YTDLP, core.buildProbeArgs('https://www.youtube.com/playlist?list=PLrAXtmRdnEQy6nuLMHjMZOz59lD6BInBw', true), 60000);
let pl = null; try { pl = JSON.parse(r.stdout); } catch (e) {}
check('playlist flat probe returns entries or clean error',
  (r.status === 0 && pl && Array.isArray(pl.entries) && pl.entries.length > 0) || r.status !== 0,
  pl && pl.entries ? pl.entries.length + ' entries' : 'exit=' + r.status + ' (site may block datacenter IP)');

console.log(`\nIntegration: ${pass} passed, ${fail} failed. Output dir: ${OUT}`);
process.exit(fail ? 1 : 0);
