'use strict';
const test = require('node:test');
const assert = require('node:assert');
const core = require('../src/lib/core');

test('parseUrl accepts supported + direct, rejects junk and other schemes', () => {
  assert.equal(core.parseUrl('https://www.youtube.com/watch?v=abc').site, 'YouTube');
  assert.equal(core.parseUrl('youtube.com/watch?v=abc').url, 'https://youtube.com/watch?v=abc');
  assert.equal(core.parseUrl('https://example.com/movie.mp4').site, 'Direct link');
  assert.equal(core.parseUrl('https://vimeo.com/123').site, 'Vimeo');
  assert.equal(core.parseUrl('not a link'), null);
  assert.equal(core.parseUrl(''), null);
  assert.equal(core.parseUrl('javascript:alert(1)'), null);
  assert.equal(core.parseUrl('file:///etc/passwd'), null);
  assert.equal(core.parseUrl('https://localhost/x'), null);
  assert.equal(core.parseUrl('https://example.com/page').site, null); // valid URL, unsupported site
});

test('formatSelector maps UI quality options', () => {
  assert.equal(core.formatSelector('v', 0), 'bv*+ba/b');
  assert.match(core.formatSelector('v', 1), /height<=1080/);
  assert.match(core.formatSelector('v', 2), /height<=720/);
  assert.match(core.formatSelector('v', 3), /height<=480/);
  assert.equal(core.formatSelector('a', 0), 'ba/b');
});

test('buildYtDlpArgs: video best with embed, subs, sponsor, limit, clip', () => {
  const args = core.buildYtDlpArgs(
    { url: 'https://youtube.com/watch?v=x', type: 'v', q: 0, clipStart: 90, clipEnd: 150, embed: true, subs: true, sponsor: true },
    { folder: 'D:\\Media', limitMBs: 5, ffmpegDir: 'C:\\tools' });
  const s = args.join(' ');
  assert.match(s, /--merge-output-format mp4/);
  assert.match(s, /--download-sections \*00:01:30-00:02:30/);
  assert.match(s, /--embed-thumbnail/);
  assert.match(s, /--sub-langs en\.\*,bn\.\*/);
  assert.match(s, /--sponsorblock-remove sponsor/);
  assert.match(s, /--limit-rate 5M/);
  assert.match(s, /--ffmpeg-location C:\\tools/);
  assert.equal(args[args.length - 2], '--');
  assert.equal(args[args.length - 1], 'https://youtube.com/watch?v=x');
});

test('buildYtDlpArgs: audio 320kbps, no subs embed, overwrite flag', () => {
  const args = core.buildYtDlpArgs(
    { url: 'https://soundcloud.com/a/b', type: 'a', q: 0, embed: true, subs: true, overwrite: true },
    { folder: '/tmp' });
  const s = args.join(' ');
  assert.match(s, /-x --audio-format mp3 --audio-quality 320K/);
  assert.doesNotMatch(s, /--embed-subs/);
  assert.match(s, /--force-overwrites/);
  const args2 = core.buildYtDlpArgs({ url: 'https://x.com/a', type: 'a', q: 3 }, { folder: '/tmp' });
  assert.match(args2.join(' '), /--audio-quality 96K/);
  assert.match(args2.join(' '), /--no-overwrites/);
});

test('parseYtDlpLine progress/destination/already/error', () => {
  const p = core.parseYtDlpLine('PROGRESS: 42.5%|  3.20MiB/s|00:07|12345|29000');
  assert.equal(p.kind, 'progress'); assert.equal(p.percent, 42.5);
  assert.match(p.speed, /3\.20MiB\/s/); assert.equal(p.eta, '00:07');
  assert.equal(core.parseYtDlpLine('[download] Destination: C:\\Videos\\a.mp4').path, 'C:\\Videos\\a.mp4');
  assert.equal(core.parseYtDlpLine('[Merger] Merging formats into "C:\\Videos\\a.mp4"').path, 'C:\\Videos\\a.mp4');
  assert.equal(core.parseYtDlpLine('[download] C:\\Videos\\a.mp4 has already been downloaded').kind, 'already');
  assert.equal(core.parseYtDlpLine('ERROR: Video unavailable').text, 'Video unavailable');
  assert.equal(core.parseYtDlpLine('[youtube] abc: Downloading webpage'), null);
});

test('buildConvertArgs for every UI format', () => {
  for (const f of ['MP4', 'MKV', 'MP3', 'WAV', 'GIF']) {
    const a = core.buildConvertArgs('in.mkv', 'out.' + f.toLowerCase(), f);
    assert.equal(a[a.length - 1], 'out.' + f.toLowerCase());
    assert.ok(a.includes('-progress'));
  }
  assert.match(core.buildConvertArgs('a.mp4', 'b.mp3', 'MP3').join(' '), /libmp3lame.*320k/);
  assert.throws(() => core.buildConvertArgs('a', 'b', 'AVI'));
});

test('parseFfmpegProgress', () => {
  assert.equal(core.parseFfmpegProgress('out_time_ms=2500000').seconds, 2.5);
  assert.equal(core.parseFfmpegProgress('progress=end').kind, 'end');
  assert.equal(core.parseFfmpegProgress('frame=10'), null);
});

test('nextRun once/daily/weekdays', () => {
  // Friday 2026-12-18 10:00 local
  const fri = new Date(2026, 11, 18, 10, 0, 0);
  assert.equal(new Date(core.nextRun(2, 0, 'once', fri)).getDate(), 19); // tomorrow
  assert.equal(new Date(core.nextRun(23, 30, 'day', fri)).getDate(), 18); // today
  const wk = new Date(core.nextRun(2, 0, 'wk', fri)); // Sat 19 -> Mon 21
  assert.equal(wk.getDay(), 1); assert.equal(wk.getDate(), 21);
  const adv = new Date(core.advanceSchedule({ next: new Date(2026, 11, 18, 2, 0).getTime(), repeat: 'day' }));
  assert.equal(adv.getDate(), 19);
});

test('compareVersion + estimateSizeMB', () => {
  assert.equal(core.compareVersion('3.9.0', '3.8.0'), 1);
  assert.equal(core.compareVersion('3.9.0', '3.10.0'), -1);
  assert.equal(core.compareVersion('3.9.0', '3.9.0'), 0);
  const meta = { duration: 100, formats: [
    { vcodec: 'avc1', acodec: 'none', height: 720, filesize: 50e6 },
    { vcodec: 'none', acodec: 'mp4a', filesize: 5e6 },
  ] };
  assert.equal(Math.round(core.estimateSizeMB(meta, 'v', 2)), 55);
  assert.equal(Math.round(core.estimateSizeMB(meta, 'a', 0)), 4); // 320kbps*100s
  assert.equal(core.estimateSizeMB(null, 'v', 0), null);
});
