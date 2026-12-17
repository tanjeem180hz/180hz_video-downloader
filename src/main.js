'use strict';
const { app, BrowserWindow, ipcMain, dialog, shell, clipboard, Notification } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const core = require('./lib/core');

const IS_WIN = process.platform === 'win32';
let win = null;

/* ---------- tools resolution: bundled first, then system PATH ---------- */
function toolsDir() {
  const candidates = [];
  if (app.isPackaged) candidates.push(path.join(process.resourcesPath, 'tools'));
  candidates.push(path.join(__dirname, '..', 'tools', IS_WIN ? 'win' : 'linux'));
  candidates.push(path.join(__dirname, '..', 'tools', 'win'));
  for (const d of candidates) {
    if (fs.existsSync(path.join(d, IS_WIN ? 'yt-dlp.exe' : 'yt-dlp'))) return d;
  }
  return null;
}
function toolPath(name) {
  const dir = toolsDir();
  const exe = IS_WIN ? name + '.exe' : name;
  if (dir && fs.existsSync(path.join(dir, exe))) return path.join(dir, exe);
  return name; // fall back to system PATH
}

/* ---------- persistent store (userData JSON) ---------- */
const storeFile = () => path.join(app.getPath('userData'), '180hz-downloader.json');
const DEFAULTS = {
  theme: 'auto', folder: '', max: 2, limit: 0, clip: true, notify: true, col: false,
};
let store = { settings: { ...DEFAULTS }, history: [], schedules: [] };
function loadStore() {
  try {
    const raw = JSON.parse(fs.readFileSync(storeFile(), 'utf8'));
    store.settings = { ...DEFAULTS, ...(raw.settings || {}) };
    store.history = Array.isArray(raw.history) ? raw.history : [];
    store.schedules = Array.isArray(raw.schedules) ? raw.schedules : [];
  } catch (e) { /* first run */ }
  if (!store.settings.folder) {
    try { store.settings.folder = app.getPath('videos'); }
    catch (e) { store.settings.folder = app.getPath('downloads'); }
  }
}
let saveTimer = null;
function saveStore() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { fs.mkdirSync(path.dirname(storeFile()), { recursive: true }); fs.writeFileSync(storeFile(), JSON.stringify(store, null, 2)); } catch (e) {}
  }, 150);
}
const settings = () => store.settings;

function send(channel, payload) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
}

/* ---------- job engine ---------- */
const jobs = new Map();
let jobSeq = 0;

function publicJob(j) {
  return {
    id: j.id, kind: j.kind, title: j.title, fmt: j.fmt, q: j.qLabel, x: j.x || '',
    st: j.st, percent: j.percent || 0, speed: j.speed || '', eta: j.eta || '',
    error: j.error || '', url: j.url || '', hue: j.hue,
  };
}
function emitJob(j) { send('job-update', publicJob(j)); }

function runningCount() { return [...jobs.values()].filter((j) => j.st === 'run').length; }
function pump() {
  for (const j of jobs.values()) {
    if (runningCount() >= Math.max(1, settings().max)) break;
    if (j.st === 'wait') startJob(j);
  }
  emitQueue();
}
function emitQueue() {
  const list = [...jobs.values()].map(publicJob);
  send('jobs', list);
}

function addJob(spec) {
  const j = {
    id: ++jobSeq, st: 'wait', percent: 0, speed: '', eta: '', error: '',
    hue: core.hueOf(spec.title || spec.url || ''), proc: null, destPath: '', ...spec,
  };
  jobs.set(j.id, j);
  emitJob(j); pump();
  return publicJob(j);
}

function finishJob(j, ok, errText) {
  j.proc = null;
  if (j.st === 'cancelled') { jobs.delete(j.id); emitQueue(); pump(); return; }
  if (j.st === 'pause') { emitJob(j); pump(); return; }
  if (ok) {
    let mb = 0;
    try { if (j.destPath && fs.existsSync(j.destPath)) mb = fs.statSync(j.destPath).size / 1e6; } catch (e) {}
    const entry = {
      id: Date.now() * 1000 + j.id, t: j.title, fmt: j.fmt, mb: Math.round(mb * 10) / 10,
      k: j.kind === 'convert' ? 'c' : (j.type === 'a' || ['MP3', 'WAV'].includes(j.fmt) ? 'a' : 'v'),
      hue: j.hue, path: j.destPath || '', url: j.url || '', ts: Date.now(),
      type: j.type || '', q: j.q || 0,
    };
    store.history.unshift(entry);
    store.history = store.history.slice(0, 200);
    saveStore();
    send('history', store.history);
    if (settings().notify && Notification.isSupported()) {
      try { new Notification({ title: '180Hz Downloader', body: 'Finished: ' + j.title }).show(); } catch (e) {}
    }
    send('job-done', { id: j.id, title: j.title });
    jobs.delete(j.id);
  } else {
    j.st = 'error';
    j.error = (errText || 'Something went wrong.').slice(0, 300);
    emitJob(j);
  }
  emitQueue(); pump();
}

function startJob(j) {
  j.st = 'run'; j.error = ''; emitJob(j); emitQueue();
  if (j.kind === 'convert') return startConvert(j);
  const dir = toolsDir();
  const args = core.buildYtDlpArgs(j, {
    folder: settings().folder, limitMBs: settings().limit, ffmpegDir: dir || undefined,
  });
  let stderrTail = '';
  let proc;
  try {
    proc = spawn(toolPath('yt-dlp'), args, { windowsHide: true });
  } catch (e) { return finishJob(j, false, 'Could not start yt-dlp: ' + e.message); }
  j.proc = proc;
  let buf = '';
  proc.stdout.setEncoding('utf8');
  proc.stdout.on('data', (chunk) => {
    buf += chunk;
    const lines = buf.split(/\r?\n/); buf = lines.pop();
    for (const line of lines) {
      const ev = core.parseYtDlpLine(line);
      if (!ev) continue;
      if (ev.kind === 'progress') {
        if (ev.percent != null) j.percent = ev.percent;
        j.speed = ev.speed; j.eta = ev.eta; emitJob(j);
      } else if (ev.kind === 'destination' || ev.kind === 'already') {
        if (ev.path) j.destPath = ev.path;
      } else if (ev.kind === 'postprocess') {
        j.speed = ''; j.eta = 'Finishing…'; j.percent = Math.max(j.percent, 99); emitJob(j);
      } else if (ev.kind === 'error') {
        stderrTail = ev.text;
      }
    }
  });
  proc.stderr.setEncoding('utf8');
  proc.stderr.on('data', (c) => { stderrTail = (stderrTail + c).slice(-2000); });
  proc.on('error', (e) => finishJob(j, false, 'Could not start yt-dlp: ' + e.message));
  proc.on('close', (code) => {
    if (j.st === 'pause' || j.st === 'cancelled') return finishJob(j, false);
    if (code === 0) {
      if (!j.destPath || !fs.existsSync(j.destPath)) {
        // Find newest matching file in folder as a fallback.
        try {
          const files = fs.readdirSync(settings().folder)
            .map((f) => ({ f, t: fs.statSync(path.join(settings().folder, f)).mtimeMs }))
            .filter((x) => !x.f.endsWith('.part') && !x.f.endsWith('.ytdl'))
            .sort((a, b) => b.t - a.t);
          if (files.length) j.destPath = path.join(settings().folder, files[0].f);
        } catch (e) {}
      }
      finishJob(j, true);
    } else {
      const msg = (stderrTail || '').split(/\r?\n/).filter(Boolean).pop() || ('yt-dlp exited with code ' + code);
      finishJob(j, false, msg.replace(/^ERROR:\s*/, ''));
    }
  });
}

function startConvert(j) {
  const ext = j.fmt.toLowerCase();
  const base = path.basename(j.input).replace(/\.[^.]+$/, '');
  let out = path.join(settings().folder, `${base}.${ext}`);
  if (path.resolve(out) === path.resolve(j.input)) out = path.join(settings().folder, `${base} (converted).${ext}`);
  j.destPath = out;
  let args;
  try { args = core.buildConvertArgs(j.input, out, j.fmt); }
  catch (e) { return finishJob(j, false, e.message); }
  let proc;
  try { proc = spawn(toolPath('ffmpeg'), args, { windowsHide: true }); }
  catch (e) { return finishJob(j, false, 'Could not start ffmpeg: ' + e.message); }
  j.proc = proc;
  let buf = '', stderrTail = '';
  proc.stdout.setEncoding('utf8');
  proc.stdout.on('data', (chunk) => {
    buf += chunk;
    const lines = buf.split(/\r?\n/); buf = lines.pop();
    for (const line of lines) {
      const ev = core.parseFfmpegProgress(line);
      if (ev && ev.kind === 'time' && j.duration > 0) {
        j.percent = Math.min(100, Math.round((ev.seconds / j.duration) * 100));
        emitJob(j);
      }
    }
  });
  proc.stderr.setEncoding('utf8');
  proc.stderr.on('data', (c) => { stderrTail = (stderrTail + c).slice(-2000); });
  proc.on('error', (e) => finishJob(j, false, 'Could not start ffmpeg: ' + e.message));
  proc.on('close', (code) => {
    if (j.st === 'pause' || j.st === 'cancelled') return finishJob(j, false);
    if (code === 0 && fs.existsSync(out)) finishJob(j, true);
    else finishJob(j, false, (stderrTail.split(/\r?\n/).filter(Boolean).pop() || 'Conversion failed (code ' + code + ')'));
  });
}

function killJob(j) {
  if (j.proc) { try { j.proc.kill(); } catch (e) {} }
}

/* ---------- probing ---------- */
function runCapture(cmd, args, timeoutMs) {
  return new Promise((resolve) => {
    let proc;
    try { proc = spawn(cmd, args, { windowsHide: true }); }
    catch (e) { return resolve({ code: -1, out: '', err: e.message }); }
    let out = '', err = '';
    const timer = setTimeout(() => { try { proc.kill(); } catch (e) {} }, timeoutMs || 90000);
    proc.stdout.setEncoding('utf8'); proc.stderr.setEncoding('utf8');
    proc.stdout.on('data', (c) => { out += c; });
    proc.stderr.on('data', (c) => { err = (err + c).slice(-4000); });
    proc.on('error', (e) => { clearTimeout(timer); resolve({ code: -1, out, err: e.message }); });
    proc.on('close', (code) => { clearTimeout(timer); resolve({ code, out, err }); });
  });
}

async function probe(url, flat) {
  const p = core.parseUrl(url);
  if (!p) return { ok: false, error: 'That does not look like a link. Check it and try again.' };
  const r = await runCapture(toolPath('yt-dlp'), core.buildProbeArgs(p.url, flat), 90000);
  if (r.code !== 0 || !r.out.trim()) {
    const msg = (r.err || '').split(/\r?\n/).filter(Boolean).pop() || 'Could not read that link.';
    return { ok: false, error: msg.replace(/^ERROR:\s*/, '').slice(0, 300) };
  }
  let data;
  try { data = JSON.parse(r.out); } catch (e) { return { ok: false, error: 'Could not read that link.' }; }
  if (data._type === 'playlist' || Array.isArray(data.entries)) {
    const entries = (data.entries || []).filter(Boolean).map((e) => ({
      url: e.url || e.webpage_url || '', title: e.title || 'Untitled',
      duration: e.duration || 0, id: e.id || '',
    })).filter((e) => e.url);
    return { ok: true, playlist: true, title: data.title || 'Playlist', site: p.site || data.extractor_key || '', entries };
  }
  return {
    ok: true, playlist: false, url: p.url, site: p.site || data.extractor_key || 'Web',
    title: data.title || 'Untitled', channel: data.uploader || data.channel || '',
    duration: data.duration || 0, thumbnail: data.thumbnail || '', id: data.id || '',
    formats: (data.formats || []).map((f) => ({
      height: f.height || 0, vcodec: f.vcodec, acodec: f.acodec,
      filesize: f.filesize, filesize_approx: f.filesize_approx, tbr: f.tbr,
    })),
  };
}

async function probeFile(file) {
  const r = await runCapture(toolPath('ffprobe'),
    ['-v', 'error', '-show_entries', 'format=duration,size', '-show_entries', 'stream=codec_type,width,height',
      '-of', 'json', file], 30000);
  if (r.code !== 0) return { ok: false, error: 'Could not read that file.' };
  try {
    const d = JSON.parse(r.out);
    const v = (d.streams || []).find((s) => s.codec_type === 'video');
    return {
      ok: true, name: path.basename(file), path: file,
      size: Number(d.format && d.format.size) || 0,
      duration: Number(d.format && d.format.duration) || 0,
      width: v ? v.width : 0, height: v ? v.height : 0, hasVideo: !!v,
    };
  } catch (e) { return { ok: false, error: 'Could not read that file.' }; }
}

/* ---------- schedules ---------- */
function fireSchedule(s) {
  addJob({
    kind: 'download', url: s.url, title: s.title || s.url, type: 'v', q: 0,
    fmt: 'MP4', qLabel: 'Best available', x: 'scheduled',
    clipStart: 0, clipEnd: 0, embed: true, subs: false, sponsor: false, overwrite: false,
  });
  send('toast', 'Scheduled download started');
}
function checkSchedules() {
  const now = Date.now();
  let changed = false;
  for (const s of store.schedules) {
    if (s.on && s.next <= now) {
      fireSchedule(s);
      changed = true;
      if (s.repeat === 'once') { s.on = false; }
      else s.next = core.advanceSchedule(s, new Date(now));
    }
  }
  if (changed) { saveStore(); send('schedules', store.schedules); }
}

/* ---------- clipboard watcher ---------- */
let lastClip = '';
function checkClipboard() {
  if (!settings().clip) return;
  let text = '';
  try { text = clipboard.readText().trim(); } catch (e) { return; }
  if (!text || text === lastClip || text.length > 500) return;
  const p = core.parseUrl(text);
  if (p && p.site) { lastClip = text; send('clipboard-link', { url: p.url, site: p.site }); }
}

/* ---------- IPC ---------- */
function registerIpc() {
  ipcMain.handle('get-state', () => ({
    version: core.VERSION, settings: settings(), history: store.history,
    schedules: store.schedules, jobs: [...jobs.values()].map(publicJob),
    toolsBundled: !!toolsDir(),
  }));
  ipcMain.handle('probe', (_e, url) => probe(url, false));
  ipcMain.handle('probe-playlist', (_e, url) => probe(url, true));
  ipcMain.handle('probe-file', (_e, file) => probeFile(file));
  ipcMain.handle('add-download', (_e, spec) => {
    const p = core.parseUrl(spec.url);
    if (!p) return { ok: false, error: 'That does not look like a link.' };
    const job = addJob({
      kind: 'download', url: p.url, title: spec.title || p.url,
      type: spec.type === 'a' ? 'a' : 'v', q: Number(spec.q) || 0,
      fmt: spec.type === 'a' ? 'MP3' : 'MP4', qLabel: spec.qLabel || '',
      x: spec.x || '', clipStart: Number(spec.clipStart) || 0, clipEnd: Number(spec.clipEnd) || 0,
      embed: !!spec.embed, subs: !!spec.subs, sponsor: !!spec.sponsor, overwrite: !!spec.overwrite,
    });
    return { ok: true, job };
  });
  ipcMain.handle('add-convert', (_e, spec) => {
    if (!spec.input || !fs.existsSync(spec.input)) return { ok: false, error: 'That file no longer exists.' };
    const job = addJob({
      kind: 'convert', input: spec.input, duration: Number(spec.duration) || 0,
      title: path.basename(spec.input).replace(/\.[^.]+$/, '') + '.' + String(spec.fmt).toLowerCase(),
      fmt: String(spec.fmt).toUpperCase(), qLabel: 'converted', type: '', q: 0, x: '',
    });
    return { ok: true, job };
  });
  ipcMain.handle('job-action', (_e, id, action) => {
    const j = jobs.get(id);
    if (!j) return { ok: false };
    if (action === 'pause' && j.st === 'run') { j.st = 'pause'; killJob(j); emitJob(j); }
    else if (action === 'resume' && (j.st === 'pause' || j.st === 'error')) { j.st = 'wait'; j.error = ''; emitJob(j); pump(); }
    else if (action === 'cancel') {
      const wasRunning = j.st === 'run';
      j.st = 'cancelled'; killJob(j);
      if (!wasRunning) { jobs.delete(j.id); emitQueue(); }
      // Remove partial files for a cancelled download.
      if (j.destPath) {
        for (const suffix of ['.part', '.ytdl']) {
          try { fs.unlinkSync(j.destPath + suffix); } catch (e) {}
        }
      }
      pump();
    }
    return { ok: true };
  });
  ipcMain.handle('pick-folder', async () => {
    const r = await dialog.showOpenDialog(win, {
      title: 'Choose a save folder', defaultPath: settings().folder,
      properties: ['openDirectory', 'createDirectory'],
    });
    if (r.canceled || !r.filePaths.length) return { ok: false };
    settings().folder = r.filePaths[0]; saveStore();
    return { ok: true, folder: settings().folder };
  });
  ipcMain.handle('pick-file', async () => {
    const r = await dialog.showOpenDialog(win, {
      title: 'Choose a video or song',
      filters: [{ name: 'Media', extensions: ['mp4', 'mkv', 'mov', 'avi', 'webm', 'mp3', 'wav', 'm4a', 'flac', 'ogg'] }],
      properties: ['openFile'],
    });
    if (r.canceled || !r.filePaths.length) return { ok: false };
    return probeFile(r.filePaths[0]);
  });
  ipcMain.handle('clipboard-read', () => { try { return clipboard.readText(); } catch (e) { return ''; } });
  ipcMain.handle('clipboard-dismiss', (_e, url) => { lastClip = url || lastClip; return { ok: true }; });
  ipcMain.handle('update-settings', (_e, patch) => {
    const allowed = ['theme', 'folder', 'max', 'limit', 'clip', 'notify', 'col'];
    for (const k of allowed) if (k in patch) settings()[k] = patch[k];
    settings().max = Math.min(4, Math.max(1, Number(settings().max) || 2));
    settings().limit = Math.min(10, Math.max(0, Number(settings().limit) || 0));
    saveStore(); pump();
    return { ok: true, settings: settings() };
  });
  ipcMain.handle('reset-settings', () => {
    const folder = settings().folder;
    store.settings = { ...DEFAULTS, folder };
    saveStore();
    return { ok: true, settings: settings() };
  });
  ipcMain.handle('history-delete', (_e, id) => {
    store.history = store.history.filter((h) => h.id !== id);
    saveStore(); send('history', store.history);
    return { ok: true };
  });
  ipcMain.handle('history-clear', () => {
    store.history = []; saveStore(); send('history', store.history);
    return { ok: true };
  });
  ipcMain.handle('open-path', async (_e, p) => {
    if (!p || !fs.existsSync(p)) return { ok: false, error: 'That file is no longer there.' };
    const err = await shell.openPath(p);
    return { ok: !err, error: err || '' };
  });
  ipcMain.handle('show-in-folder', (_e, p) => {
    if (p && fs.existsSync(p)) { shell.showItemInFolder(p); return { ok: true }; }
    shell.openPath(settings().folder);
    return { ok: true };
  });
  ipcMain.handle('schedule-add', async (_e, spec) => {
    const p = core.parseUrl(spec.url);
    if (!p) return { ok: false, error: 'That link is not supported. Try a YouTube or Vimeo link.' };
    let title = p.url;
    const meta = await probe(p.url, false);
    if (meta.ok && !meta.playlist) title = meta.title;
    const s = {
      id: Date.now(), url: p.url, title, repeat: spec.test ? 'once' : spec.repeat,
      on: true, test: !!spec.test,
      next: spec.test ? Date.now() + 5000 : core.nextRun(Number(spec.hour) || 0, Number(spec.minute) || 0, spec.repeat),
      hour: Number(spec.hour) || 0, minute: Number(spec.minute) || 0,
    };
    store.schedules.push(s); saveStore(); send('schedules', store.schedules);
    return { ok: true, schedule: s };
  });
  ipcMain.handle('schedule-toggle', (_e, id, on) => {
    const s = store.schedules.find((x) => x.id === id);
    if (!s) return { ok: false };
    s.on = !!on;
    if (s.on) s.next = s.test ? Date.now() + 5000 : core.nextRun(s.hour, s.minute, s.repeat);
    saveStore(); send('schedules', store.schedules);
    return { ok: true };
  });
  ipcMain.handle('schedule-delete', (_e, id) => {
    store.schedules = store.schedules.filter((x) => x.id !== id);
    saveStore(); send('schedules', store.schedules);
    return { ok: true };
  });
  ipcMain.handle('check-update', async () => {
    try {
      const res = await fetch('https://raw.githubusercontent.com/tanjeem180hz/180hz_video-downloader/main/version.json',
        { signal: AbortSignal.timeout(15000) });
      if (!res.ok) return { ok: false, error: 'Update check failed (' + res.status + ').' };
      const data = await res.json();
      const latest = String(data.version || '');
      return {
        ok: true, latest, current: core.VERSION,
        updateAvailable: core.compareVersion(core.VERSION, latest) < 0,
        downloadUrl: data.setupUrl || data.downloadUrl || '',
      };
    } catch (e) {
      return { ok: false, error: 'Could not check for updates. Check your internet.' };
    }
  });
  ipcMain.handle('open-external', (_e, url) => {
    const p = core.parseUrl(url);
    if (p) shell.openExternal(p.url);
    return { ok: !!p };
  });
}

/* ---------- window ---------- */
function createWindow() {
  win = new BrowserWindow({
    width: 1240, height: 820, minWidth: 760, minHeight: 560,
    title: '180Hz Downloader', backgroundColor: '#101828',
    icon: path.join(__dirname, '..', 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
    },
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => {
    const p = core.parseUrl(url);
    if (p) shell.openExternal(p.url);
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  loadStore();
  registerIpc();
  createWindow();
  setInterval(checkSchedules, 20000);
  setTimeout(checkSchedules, 3000); // missed schedules on startup
  setInterval(checkClipboard, 1500);
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
