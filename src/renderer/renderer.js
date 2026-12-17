'use strict';
/* 180Hz Downloader renderer — same design/workflow as the uploaded UI,
   every control wired to the real backend through window.hz (preload IPC). */
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fm = (m) => m >= 1000 ? (m / 1000).toFixed(1) + ' GB' : (m < 10 ? Number(m).toFixed(1) : Math.round(m)) + ' MB';
const p2 = (n) => String(n).padStart(2, '0');
const fd = (s) => { s = Math.round(s || 0); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' : '') + p2(m) + ':' + p2(s % 60); };
const sec = (v) => { const p = String(v).trim().split(':').map(Number); return (!String(v).trim() || p.length > 3 || p.some((n) => isNaN(n) || n < 0)) ? NaN : p.reduce((a, n) => a * 60 + n, 0); };
const grad = (h) => `linear-gradient(135deg,hsl(${h} 65% 45%),hsl(${(h + 50) % 360} 70% 30%))`;
const hueOf = (s) => { let x = 0; for (const c of String(s)) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x % 360; };

let S = { theme: 'auto', folder: '', max: 2, limit: 0, clip: true, notify: true, col: false };
let HIST = [], SCHED = [], JOBS = [];
const VQ = [['Best available', 'Recommended'], ['1080p', 'Full HD'], ['720p', 'Smaller file'], ['480p', 'Smallest']];
const AQ = [['320 kbps', 'Best sound'], ['192 kbps', 'Recommended'], ['128 kbps', 'Smaller file'], ['96 kbps', 'Smallest']];
const GO = [['Watch on my PC', 'v', 0], ['Watch on my phone', 'v', 2], ['Just the music', 'a', 1], ['Save space', 'v', 3]];
const D = { type: 'v', q: 0, goal: 0, m: null };
let plist = [], cvFile = null, cvFmt = 'MP4', hFilter = 'All', smartUrl = '';

/* toast + modal (unchanged design) */
function toast(t, force) {
  if (!S.notify && !force) return;
  const e = document.createElement('div'); e.className = 'toast'; e.textContent = t;
  $('#toasts').append(e);
  setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 300); }, 3600);
}
let MB = [], MC = null;
function modal(h, btns, onClose) {
  $('#mb').innerHTML = h + '<div class="mact">' + btns.map((b, i) => `<button class="btn ${b[1] || ''}" data-i="${i}">${b[0]}</button>`).join('') + '</div>';
  MB = btns; MC = onClose; $('#ov').classList.add('on');
  const f = $('#mb button'); if (f) f.focus();
}
function mclose() { $('#ov').classList.remove('on'); if (MC) MC(); MC = null; }
$('#mb').onclick = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const f = MB[b.dataset.i][2]; if (!f || f() !== false) mclose(); };
$('#ov').onclick = (e) => { if (e.target.id === 'ov') mclose(); };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') mclose(); });
document.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('.btn'); if (!b || b.disabled) return;
  const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) / 4, s = document.createElement('span');
  s.className = 'rip'; s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
  b.append(s); setTimeout(() => s.remove(), 600);
});

/* nav */
function go(v) {
  $$('#nav button').forEach((b) => b.toggleAttribute('aria-current', b.dataset.v === v));
  $$('.view').forEach((s) => {
    const on = s.dataset.view === v; s.hidden = !on;
    if (on) { s.style.animation = 'none'; void s.offsetWidth; s.style.animation = ''; }
  });
  if (v === 'hi') rHist();
  if (v === 'sc') rSched();
  $('.main').scrollTo({ top: 0, behavior: 'smooth' });
}
$('#nav').onclick = (e) => { const b = e.target.closest('button'); if (b) go(b.dataset.v); };

function err(id, msg, field) {
  const e = $(id); e.textContent = msg; e.hidden = !msg;
  if (msg && field) {
    field.setAttribute('aria-invalid', 'true');
    field.classList.remove('shake'); void field.offsetWidth; field.classList.add('shake');
  }
}

/* ---------- Download view ---------- */
$('#u').addEventListener('input', () => { err('#umsg', ''); $('#u').removeAttribute('aria-invalid'); D.m = null; resetPv(); });
function resetPv() {
  $('#pv').className = 'preview';
  $('#pv').innerHTML = '<div class="thumb skl"></div><div><span class="badge" style="visibility:hidden">Verified</span><b style="display:block">Your video title appears here</b><span class="hint" style="margin:0">Channel name · 00:00</span></div>';
  est();
}
async function check() {
  const v = $('#u').value.trim(), f = $('#u');
  if (!v) { err('#umsg', 'Paste a link first.', f); return false; }
  err('#umsg', '');
  const b = $('#chk'); b.classList.add('ld'); b.disabled = true;
  const r = await window.hz.probe(v);
  b.classList.remove('ld'); b.disabled = false;
  if (!r.ok) { err('#umsg', r.error, f); return false; }
  if (r.playlist) {
    err('#umsg', 'That is a playlist with ' + r.entries.length + ' items. Opening Playlist and many links…', f);
    $('#pt').value = v; go('pl'); addLinks(); return false;
  }
  D.m = r;
  const thumb = r.thumbnail
    ? `<div class="thumb"><img src="${esc(r.thumbnail)}" alt="" style="width:100%;height:100%;object-fit:cover"><u>${fd(r.duration)}</u></div>`
    : `<div class="thumb" style="background:${grad(hueOf(r.title))}"><u>${fd(r.duration)}</u></div>`;
  $('#pv').className = 'preview ready';
  $('#pv').innerHTML = `${thumb}<div><span class="badge">Verified · ${esc(r.site)}</span><b style="display:block">${esc(r.title)}</b><span class="hint" style="margin:0">${esc(r.channel || r.site)} · ${fd(r.duration)}</span></div>`;
  est();
  return true;
}
$('#chk').onclick = check;
$('#u').addEventListener('keydown', (e) => { if (e.key === 'Enter') check(); });
$('#pst').onclick = async () => {
  const t = await window.hz.clipboardRead();
  if (!t.trim()) { toast('Clipboard is empty. Copy a link first.', 1); $('#u').focus(); return; }
  $('#u').value = t.trim();
  $('#u').dispatchEvent(new Event('input'));
  check();
};
/* Ctrl+V anywhere + drag-drop a link onto the window */
document.addEventListener('paste', (e) => {
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  const t = (e.clipboardData && e.clipboardData.getData('text') || '').trim();
  if (/^https?:\/\//i.test(t)) {
    e.preventDefault(); go('dl');
    $('#u').value = t; $('#u').dispatchEvent(new Event('input')); check();
  }
});
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => {
  const t = (e.dataTransfer && e.dataTransfer.getData('text') || '').trim();
  if (/^https?:\/\//i.test(t) && !e.target.closest('#drop')) {
    e.preventDefault(); go('dl');
    $('#u').value = t; $('#u').dispatchEvent(new Event('input')); check();
  }
});

function rGoals() { $('#goals').innerHTML = GO.map((g, i) => `<button data-i="${i}" aria-pressed="${D.goal === i}">${g[0]}</button>`).join(''); }
$('#goals').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const g = GO[b.dataset.i]; D.goal = +b.dataset.i; D.type = g[1]; D.q = g[2];
  rGoals(); rTabs(); rOpts(); est();
};
function rTabs() { $$('#tabs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.t === D.type)); }
$('#tabs').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return;
  D.type = b.dataset.t; D.q = D.type === 'a' ? 1 : 0; D.goal = -1;
  rGoals(); rTabs(); rOpts(); est();
};
function rOpts() {
  const Q = D.type === 'a' ? AQ : VQ;
  $('#opts').innerHTML = Q.map((q, i) => `<label class="opt"><input type="radio" name="q" value="${i}" ${i === D.q ? 'checked' : ''}>${q[0]}<small>${q[1]}</small></label>`).join('');
}
$('#opts').onchange = (e) => { D.q = +e.target.value; D.goal = -1; rGoals(); est(); };
$('#moreB').onclick = () => {
  const o = $('#mbody').classList.toggle('on');
  $('#moreB').setAttribute('aria-expanded', o);
};
function trim() {
  const ts = sec($('#ts').value), te = sec($('#te').value);
  if (isNaN(ts) || isNaN(te)) return { e: 'Use mm:ss, for example 01:30.' };
  if (te > 0 && te <= ts) return { e: 'The end time must be after the start time.' };
  if (D.m && D.m.duration && (te > D.m.duration || ts >= D.m.duration)) {
    return { e: 'That is past the end of the video (' + fd(D.m.duration) + ').' };
  }
  return { start: ts, end: te, clip: ts > 0 || te > 0 };
}
['#ts', '#te'].forEach((s) => $(s).addEventListener('input', () => {
  const t = trim(); err('#tmsg', t.e || '', t.e ? $(s) : null); est();
}));
function est() {
  if (!D.m) { $('#est').textContent = ''; return; }
  const label = D.type === 'a' ? 'MP3, ' + AQ[D.q][0] : 'MP4, ' + VQ[D.q][0];
  let mb = null;
  if (D.type === 'a' && D.m.duration) mb = ([320, 192, 128, 96][D.q] * 1000 / 8) * D.m.duration / 1e6;
  else if (Array.isArray(D.m.formats)) {
    const h = [0, 1080, 720, 480][D.q];
    const sz = (f) => f.filesize || f.filesize_approx || (f.tbr && D.m.duration ? f.tbr * 1000 / 8 * D.m.duration : 0);
    const v = D.m.formats.filter((f) => f.vcodec && f.vcodec !== 'none' && (!h || (f.height || 0) <= h));
    const a = D.m.formats.filter((f) => f.acodec && f.acodec !== 'none' && (!f.vcodec || f.vcodec === 'none'));
    const best = (arr) => arr.reduce((m, f) => Math.max(m, sz(f)), 0);
    const tot = best(v) + best(a);
    if (tot) mb = tot / 1e6;
  }
  $('#est').textContent = (mb ? `Estimated size: ${fm(mb)} · ` : '') + label;
}
async function folderPick() {
  const r = await window.hz.pickFolder();
  if (r.ok) { S.folder = r.folder; rFold(); toast('Saving to ' + S.folder, 1); }
}
$('#chg').onclick = folderPick;
function rFold() { $('#fold').value = S.folder; $('#stF').textContent = S.folder; $('#sbF').textContent = 'Saving to ' + S.folder; }
function extras() {
  return [$('#o2').checked ? 'subtitles' : '', $('#o3').checked ? 'no sponsors' : ''].filter(Boolean).join(', ');
}
function fly(from) {
  const box = $('#jobs'); if (!box.offsetParent || !from) return;
  const t = box.getBoundingClientRect(), f = from.getBoundingClientRect();
  const a = f.left + f.width / 2 - 9, b = f.top + f.height / 2 - 9;
  const d = Object.assign(document.createElement('div'), { className: 'fly' });
  document.body.append(d);
  d.animate([
    { transform: `translate(${a}px,${b}px) scale(1)`, opacity: 1 },
    { transform: `translate(${t.left + 40}px,${t.top + 40}px) scale(.4)`, opacity: .3 },
  ], { duration: 650, easing: 'cubic-bezier(.5,0,.2,1)' }).onfinish = () => d.remove();
}
async function queueDownload(spec, btn) {
  const dup = HIST.find((h) => h.url && h.url === spec.url && h.fmt === spec.fmt);
  const send = async (overwrite) => {
    const r = await window.hz.addDownload({ ...spec, overwrite });
    if (r.ok) { fly(btn); toast('Added to downloads', 1); }
    else toast(r.error || 'Could not add that download.', 1);
    return r.ok;
  };
  if (dup) {
    return new Promise((resolve) => {
      modal(`<h2>Already downloaded</h2><p class="hint">“${esc(dup.t)}” is already in My downloads. Download it again and replace the file, or skip?</p>`,
        [['Skip', '', () => resolve(false)],
         ['Download again', 'primary', () => { send(true).then(resolve); }]]);
    });
  }
  return send(false);
}
$('#go').onclick = async (e) => {
  const btn = e.currentTarget;
  if (!D.m || D.m.url !== $('#u').value.trim()) {
    btn.disabled = true; const ok = await check(); btn.disabled = false;
    if (!ok) return;
  }
  const t = trim();
  if (t.e) {
    err('#tmsg', t.e, $('#ts'));
    if (!$('#mbody').classList.contains('on')) $('#moreB').click();
    return;
  }
  const m = D.m, aud = D.type === 'a', Q = aud ? AQ : VQ;
  const added = await queueDownload({
    url: m.url, title: m.title + (t.clip ? ' (clip)' : ''), type: D.type, q: D.q,
    fmt: aud ? 'MP3' : 'MP4', qLabel: Q[D.q][0], x: extras(),
    clipStart: t.start, clipEnd: t.end,
    embed: $('#o1').checked, subs: $('#o2').checked, sponsor: $('#o3').checked,
  }, btn);
  if (added) { $('#u').value = ''; D.m = null; resetPv(); $('#ts').value = $('#te').value = '00:00'; }
};

/* clipboard banner */
window.hz.on('clipboard-link', async ({ url, site }) => {
  if (!S.clip) return;
  smartUrl = url;
  $('#smartTxt').textContent = url.replace(/^https?:\/\//, '') + ' · ' + site;
  $('#smart').classList.remove('gone');
  const r = await window.hz.probe(url);
  if (r.ok && !r.playlist && smartUrl === url) {
    $('#smartTxt').textContent = `${r.title} · ${site} · ${fd(r.duration)}`;
    $('#smart').dataset.title = r.title;
  }
});
function hideSmart() { $('#smart').classList.add('gone'); window.hz.clipboardDismiss(smartUrl); }
$('#sNow').onclick = async (e) => {
  if (!smartUrl) return;
  const title = $('#smart').dataset.title || smartUrl;
  await queueDownload({
    url: smartUrl, title, type: D.type, q: D.q, fmt: D.type === 'a' ? 'MP3' : 'MP4',
    qLabel: (D.type === 'a' ? AQ : VQ)[D.q][0], x: '', clipStart: 0, clipEnd: 0,
    embed: true, subs: false, sponsor: false,
  }, e.currentTarget);
  hideSmart();
};
$('#sCus').onclick = () => {
  if (!smartUrl) return;
  $('#u').value = smartUrl;
  $('#u').dispatchEvent(new Event('input'));
  hideSmart();
  if (!$('#mbody').classList.contains('on')) $('#moreB').click();
  check();
  $('#u').scrollIntoView({ block: 'center' });
};
$('#sX').onclick = hideSmart;

/* ---------- jobs list ---------- */
function jobHTML(j) {
  const pc = Math.min(100, Math.round(j.percent || 0));
  const base = `${j.fmt} · ${j.q}${j.x ? ' · ' + j.x : ''}`;
  let meta;
  if (j.st === 'wait') meta = 'Waiting · ' + base;
  else if (j.st === 'pause') meta = `Paused at ${pc}% · ${base}`;
  else if (j.st === 'error') meta = 'Failed · ' + (j.error || base);
  else meta = `${pc}%${j.speed ? ' · ' + j.speed : ''}${j.eta ? ' · ETA ' + j.eta : ''}`;
  const btns = [];
  if (j.st === 'run') btns.push('<button class="link" data-a="pause">Pause</button>');
  if (j.st === 'pause') btns.push('<button class="link" data-a="resume">Resume</button>');
  if (j.st === 'error') btns.push('<button class="link" data-a="resume">Retry</button>');
  btns.push('<button class="link" data-a="cancel">Cancel</button>');
  return `<div class="job ${j.st === 'run' ? 'run' : ''}" data-id="${j.id}"><b>${esc(j.title)}</b>
    <div class="bar" role="progressbar" aria-valuenow="${pc}" aria-valuemin="0" aria-valuemax="100" aria-label="Progress"><i style="width:${pc}%"></i></div>
    <div class="meta"><span class="m">${esc(meta)}</span><span>${btns.join('')}</span></div></div>`;
}
function doneHTML(h, del) {
  return `<div class="done" data-h="${h.id}"><div class="t" style="background:${grad(h.hue || 200)}">${esc(h.fmt)}</div>
    <div class="n">${esc(h.t)}<br><span>${esc(h.fmt)}${h.mb ? ' · ' + fm(h.mb) : ''}</span></div>
    <button class="link" data-a="open">Open</button><button class="link" data-a="fold">Folder</button>
    ${h.url ? '<button class="link" data-a="again">Download again</button>' : ''}
    ${del ? '<button class="link" data-a="del" style="color:var(--red)">Delete</button>' : ''}</div>`;
}
function paint() {
  const run = JOBS.filter((j) => j.st === 'run').length;
  const wt = JOBS.filter((j) => j.st === 'wait').length;
  $('#jobs').innerHTML = JOBS.length ? JOBS.map(jobHTML).join('')
    : '<p class="empty">Nothing downloading. Paste a link to start.</p>';
  $('#recent').innerHTML = HIST.length ? HIST.slice(0, 3).map((h) => doneHTML(h)).join('')
    : '<p class="empty">Finished downloads show here.</p>';
  const hint = JOBS.length ? `${run} downloading · ${wt} waiting` : 'All done';
  $('#jh').textContent = hint; $('#sbJ').textContent = hint;
  const speeds = JOBS.filter((j) => j.st === 'run' && j.speed).map((j) => j.speed);
  $('#sbS').textContent = speeds.length ? speeds.join(' + ') : '0 MB/s';
  const n = $('#nbDl'); n.hidden = !JOBS.length; n.textContent = JOBS.length;
  if (!$('[data-view=hi]').hidden) rHist();
}
$('#jobs').onclick = async (e) => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const id = Number(b.closest('.job').dataset.id);
  await window.hz.jobAction(id, b.dataset.a);
  if (b.dataset.a === 'pause') toast('Paused', 1);
  if (b.dataset.a === 'resume') toast('Resumed', 1);
  if (b.dataset.a === 'cancel') toast('Cancelled', 1);
};
async function histClick(e) {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const h = HIST.find((x) => x.id === Number(b.closest('[data-h]').dataset.h));
  if (!h) return;
  const a = b.dataset.a;
  if (a === 'open') {
    const r = await window.hz.openPath(h.path);
    if (!r.ok) toast(r.error || 'That file is no longer there.', 1);
  } else if (a === 'fold') {
    await window.hz.showInFolder(h.path);
  } else if (a === 'again' && h.url) {
    await queueDownload({
      url: h.url, title: h.t, type: h.type || (h.fmt === 'MP3' ? 'a' : 'v'), q: h.q || 0,
      fmt: h.fmt, qLabel: '', x: '', clipStart: 0, clipEnd: 0, embed: true, subs: false, sponsor: false,
    }, b);
    go('dl');
  } else if (a === 'del') {
    await window.hz.historyDelete(h.id);
  }
}
$('#recent').onclick = histClick;
window.hz.on('jobs', (list) => { JOBS = list; paint(); });
window.hz.on('job-update', (j) => {
  const i = JOBS.findIndex((x) => x.id === j.id);
  if (i >= 0) JOBS[i] = j; else JOBS.push(j);
  paint();
});
window.hz.on('job-done', ({ title }) => toast('Finished: ' + title));
window.hz.on('history', (h) => { HIST = h; paint(); });
window.hz.on('toast', (t) => toast(t, 1));

/* ---------- Playlist and many links ---------- */
function rPl() {
  const ok = plist.filter((x) => x.ok);
  $('#pList').innerHTML = plist.map((x, i) => `<div class="li in">
    <input type="checkbox" data-i="${i}" ${x.ok ? (x.sel ? 'checked' : '') : 'disabled'} aria-label="Select">
    <div><b>${x.ok ? esc(x.title) : (x.checking ? 'Checking…' : 'Could not read this link')}</b><small>${esc(x.raw)}</small></div>
    <span class="badge" style="margin:0;${x.ok ? '' : 'background:#FEE4E2;color:#B42318'}">${x.ok ? esc(x.site) : (x.checking ? '…' : 'Skipped')}</span></div>`).join('');
  const n = plist.filter((x) => x.ok && x.sel).length;
  $('#pHint').textContent = plist.length ? `${ok.length} of ${plist.length} links work.` : 'No links yet.';
  $('#pGo').disabled = !n;
  $('#pGo').textContent = n ? `Download ${n} selected` : 'Download selected';
}
async function addLinks() {
  const L = $('#pt').value.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  if (!L.length) {
    $('#pt').classList.remove('shake'); void $('#pt').offsetWidth; $('#pt').classList.add('shake');
    toast('Paste at least one link first.', 1); return;
  }
  $('#pt').value = '';
  for (const raw of L) {
    if (plist.some((x) => x.raw === raw)) continue;
    const item = { raw, ok: false, sel: false, checking: true, title: '', site: '', url: raw };
    plist.push(item); rPl();
    const r = await window.hz.probePlaylist(raw);
    item.checking = false;
    if (r.ok && r.playlist) {
      // Expand playlist into individual selectable entries.
      plist = plist.filter((x) => x !== item);
      for (const en of r.entries) {
        plist.push({ raw: en.url, url: en.url, ok: true, sel: true, title: en.title, site: r.site || 'Playlist' });
      }
      toast(`Playlist found: ${r.entries.length} items`, 1);
    } else if (r.ok) {
      item.ok = true; item.sel = true; item.title = r.title; item.site = r.site; item.url = r.url;
    }
    rPl();
  }
  $('#pAll').checked = true;
}
$('#pAdd').onclick = addLinks;
$('#pSamp').onclick = () => {
  $('#pt').value = [
    'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
    'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3',
  ].join('\n');
  toast('Sample links ready — press Add links.', 1);
};
$('#pClr').onclick = () => { plist = []; $('#pt').value = ''; rPl(); };
$('#pList').onchange = (e) => { plist[e.target.dataset.i].sel = e.target.checked; rPl(); };
$('#pAll').onchange = (e) => { plist.forEach((x) => { x.sel = x.ok && e.target.checked; }); rPl(); };
$('#pGo').onclick = async (e) => {
  const q = $('#pQ').value, aud = q === 'a', Q = aud ? AQ : VQ, qi = aud ? 1 : +q;
  let n = 0;
  for (const x of plist.filter((y) => y.ok && y.sel)) {
    const r = await window.hz.addDownload({
      url: x.url, title: x.title, type: aud ? 'a' : 'v', q: qi, fmt: aud ? 'MP3' : 'MP4',
      qLabel: Q[qi][0], x: '', clipStart: 0, clipEnd: 0, embed: true, subs: false, sponsor: false, overwrite: false,
    });
    if (r.ok) n++;
  }
  plist = plist.filter((x) => !(x.ok && x.sel));
  rPl(); fly(e.currentTarget);
  toast(n + ' links added to downloads', 1);
  go('dl');
};

/* ---------- Converter ---------- */
const FM = ['MP4', 'MKV', 'MP3', 'WAV', 'GIF'];
function rFm() {
  $('#fmts').innerHTML = FM.map((f) => `<button data-f="${f}" aria-pressed="${f === cvFmt}">${f}</button>`).join('');
  cvE();
}
function cvE() {
  if (!cvFile) { $('#cvEst').textContent = ''; return; }
  $('#cvEst').textContent = `Saves to ${S.folder} as ${cvFmt}` +
    (cvFile.duration ? ` · ${fd(cvFile.duration)} long` : '');
}
$('#fmts').onclick = (e) => { const b = e.target.closest('button'); if (b) { cvFmt = b.dataset.f; rFm(); } };
function setFile(info) {
  if (!info || !info.ok) { toast((info && info.error) || 'Choose a video or audio file.', 1); return; }
  cvFile = info;
  $('#cvInfo').className = 'li in';
  $('#cvInfo').innerHTML = `<div><b>${esc(info.name)}</b><small>${fm(info.size / 1e6)}${info.width ? ` · ${info.width}×${info.height}` : ''}${info.duration ? ' · ' + fd(info.duration) : ''}</small></div><button class="link" id="cvX">Remove</button>`;
  $('#cvGo').disabled = false; cvE();
  $('#cvX').onclick = () => {
    cvFile = null; $('#cvInfo').className = 'empty'; $('#cvInfo').textContent = 'No file chosen yet.';
    $('#cvGo').disabled = true; $('#file').value = ''; cvE();
  };
}
$('#drop').addEventListener('click', async (e) => {
  e.preventDefault();
  const info = await window.hz.pickFile();
  if (info && info.ok) setFile(info);
});
$('#file').onchange = async (e) => {
  const f = e.target.files[0]; if (!f) return;
  const p = window.hz.pathForFile(f);
  if (p) setFile(await window.hz.probeFile(p));
};
['dragover', 'dragenter'].forEach((v) => $('#drop').addEventListener(v, (e) => { e.preventDefault(); $('#drop').classList.add('over'); }));
['dragleave', 'drop'].forEach((v) => $('#drop').addEventListener(v, (e) => { e.preventDefault(); $('#drop').classList.remove('over'); }));
$('#drop').addEventListener('drop', async (e) => {
  const f = e.dataTransfer.files && e.dataTransfer.files[0];
  if (!f) return;
  const p = window.hz.pathForFile(f);
  if (p) setFile(await window.hz.probeFile(p));
  else toast('Could not read that file path. Click to choose instead.', 1);
});
$('#drop').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#drop').click(); }
});
$('#cvGo').onclick = async (e) => {
  if (!cvFile) return;
  const r = await window.hz.addConvert({ input: cvFile.path, fmt: cvFmt, duration: cvFile.duration });
  if (!r.ok) { toast(r.error || 'Could not start conversion.', 1); return; }
  fly(e.currentTarget);
  toast('Converting ' + cvFile.name, 1);
  const x = $('#cvX'); if (x) x.click();
  go('dl');
};

/* ---------- Schedule ---------- */
function rSched() {
  $('#sList').innerHTML = SCHED.length ? SCHED.map((s) => `<div class="li in" data-s="${s.id}">
    <div><b>${esc(s.title)}</b><small>${s.on
      ? 'Next: ' + new Date(s.next).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit', second: s.test ? '2-digit' : undefined }) + ' · ' + ({ once: 'Once', day: 'Every day', wk: 'Weekdays' })[s.repeat]
      : 'Finished or off'}</small></div>
    <label class="sw"><input type="checkbox" ${s.on ? 'checked' : ''} aria-label="Turn on"><i></i></label>
    <button class="link" data-a="x">Delete</button></div>`).join('')
    : '<p class="empty">Nothing scheduled. Add a link and a time.</p>';
}
async function addS(test) {
  const raw = $('#su').value.trim();
  if (!raw) { err('#smsg', 'Paste a link to schedule.', $('#su')); return; }
  err('#smsg', '');
  const [h, m] = $('#stm').value.split(':').map(Number);
  const r = await window.hz.scheduleAdd({ url: raw, hour: h || 0, minute: m || 0, repeat: $('#srp').value, test });
  if (!r.ok) { err('#smsg', r.error, $('#su')); return; }
  $('#su').value = '';
  toast(test ? 'Test starts in 5 seconds' : 'Schedule added', 1);
}
$('#sAdd').onclick = () => addS(false);
$('#sTest').onclick = () => addS(true);
$('#sList').onchange = async (e) => {
  const id = Number(e.target.closest('[data-s]').dataset.s);
  await window.hz.scheduleToggle(id, e.target.checked);
};
$('#sList').onclick = async (e) => {
  if (e.target.dataset.a === 'x') {
    const el = e.target.closest('[data-s]');
    el.style.cssText = 'transition:all .3s;opacity:0;transform:translateX(20px)';
    setTimeout(() => window.hz.scheduleDelete(Number(el.dataset.s)), 280);
  }
};
window.hz.on('schedules', (list) => { SCHED = list; rSched(); });

/* ---------- History ---------- */
function rHist() {
  const q = $('#hq').value.toLowerCase(), F = ['All', 'Video', 'Audio', 'Converted'];
  $('#hf').innerHTML = F.map((f) => `<button data-f="${f}" aria-pressed="${f === hFilter}">${f}</button>`).join('');
  const k = { Video: 'v', Audio: 'a', Converted: 'c' }[hFilter];
  const L = HIST.filter((h) => (!k || h.k === k) && h.t.toLowerCase().includes(q));
  $('#hList').innerHTML = L.length ? L.map((h) => doneHTML(h, true)).join('')
    : '<p class="empty">' + (HIST.length ? 'No downloads match.' : 'No downloads yet. Paste a link on the Download page.') + '</p>';
}
$('#hq').oninput = rHist;
$('#hf').onclick = (e) => { const b = e.target.closest('button'); if (b) { hFilter = b.dataset.f; rHist(); } };
$('#hList').onclick = histClick;
let sure = 0;
$('#hClr').onclick = async (e) => {
  if (!HIST.length) return toast('The list is already empty.', 1);
  if (!sure) {
    sure = 1; e.target.textContent = 'Click again to clear'; e.target.classList.add('danger');
    setTimeout(() => { sure = 0; e.target.textContent = 'Clear list'; e.target.classList.remove('danger'); }, 3000);
  } else {
    await window.hz.historyClear();
    sure = 0; e.target.textContent = 'Clear list'; e.target.classList.remove('danger');
    toast('List cleared', 1);
  }
};

/* ---------- Settings ---------- */
function theme() {
  document.documentElement.removeAttribute('data-theme');
  if (S.theme !== 'auto') document.documentElement.setAttribute('data-theme', S.theme);
  $('#thm').innerHTML = ['auto', 'light', 'dark']
    .map((t) => `<button data-t="${t}" aria-pressed="${S.theme === t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('');
}
async function saveSettings(patch) {
  Object.assign(S, patch);
  const r = await window.hz.updateSettings(patch);
  if (r.ok) S = r.settings;
  rSet();
}
$('#thm').onclick = (e) => { const b = e.target.closest('button'); if (b) saveSettings({ theme: b.dataset.t }); };
function rSet() {
  $('#mxv').textContent = S.max;
  $('#lm').value = S.limit;
  $('#lmL').textContent = S.limit ? S.limit + ' MB/s at most' : 'No limit';
  $('#stCb').checked = S.clip;
  $('#stNt').checked = S.notify;
  if (!S.clip) $('#smart').classList.add('gone');
  rFold(); theme(); cvE();
}
$('#mxm').onclick = () => saveSettings({ max: Math.max(1, S.max - 1) });
$('#mxp').onclick = () => saveSettings({ max: Math.min(4, S.max + 1) });
$('#lm').oninput = (e) => saveSettings({ limit: +e.target.value });
$('#stCb').onchange = (e) => saveSettings({ clip: e.target.checked });
$('#stNt').onchange = (e) => { saveSettings({ notify: e.target.checked }); if (e.target.checked) toast('Notifications are on', 1); };
$('#stC').onclick = folderPick;
$('#up').onclick = async () => {
  const b = $('#up'); b.classList.add('ld'); b.disabled = true;
  const r = await window.hz.checkUpdate();
  b.classList.remove('ld'); b.disabled = false;
  if (!r.ok) { $('#upT').textContent = r.error; return; }
  if (r.updateAvailable) {
    $('#upT').innerHTML = `Version ${esc(r.latest)} is available. <button class="link" id="upDl" style="min-height:0;padding:0">Download update</button>`;
    const dl = $('#upDl');
    if (dl) dl.onclick = () => window.hz.openExternal(r.downloadUrl || 'https://github.com/tanjeem180hz/180hz_video-downloader/releases/latest');
    $('#stat').innerHTML = '<b><span class="dot"></span>App is running</b><br>Update ' + esc(r.latest) + ' available.';
  } else {
    $('#upT').textContent = 'You are up to date. Checked just now.';
    $('#stat').innerHTML = '<b><span class="dot"></span>App is running</b><br>You are up to date.';
  }
};
$('#rs').onclick = async () => {
  const r = await window.hz.resetSettings();
  if (r.ok) S = r.settings;
  rSet(); toast('Settings reset', 1);
};

/* sidebar collapse */
function setCol(c) {
  $('#app').classList.toggle('col', !!c);
  saveSettings({ col: !!c });
  if (c) $('#sbO').focus(); else $('#sbX').focus();
}
$('#sbX').onclick = () => setCol(true);
$('#sbO').onclick = () => setCol(false);
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); setCol(!S.col); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); go('dl'); $('#u').focus(); }
  if (e.altKey && /^[1-6]$/.test(e.key)) {
    e.preventDefault();
    go(['dl', 'pl', 'cv', 'sc', 'hi', 'st'][Number(e.key) - 1]);
  }
});

/* init */
(async function init() {
  const st = await window.hz.getState();
  S = st.settings; HIST = st.history; SCHED = st.schedules; JOBS = st.jobs;
  if (S.col) {
    const a = $('#app'); a.style.transition = 'none'; a.classList.add('col');
    requestAnimationFrame(() => requestAnimationFrame(() => { a.style.transition = ''; }));
  }
  rGoals(); rTabs(); rOpts(); rFm(); rPl(); rSched(); rSet(); paint();
})();
