# 180Hz Downloader (Desktop) — v3.9.0 source

Windows desktop app built from the uploaded UI design (navy `#101828` +
amber `#F2A900`), with every button wired to a real backend:

- **Download** — paste / Ctrl+V anywhere / drag-drop a link, real metadata probe
  (title, channel, duration, thumbnail), goal presets, Video MP4 / Audio MP3
  quality options, clip from–to, thumbnail+metadata embed, subtitles
  (English, Bangla), SponsorBlock skip, save-folder picker, duplicate prompt,
  live progress/speed/ETA, pause/resume, cancel, retry, open file/folder.
- **Playlist and many links** — playlist expansion into selectable entries,
  batch links, quality choice, queue selected.
- **Converter** — local file → MP4 / MKV / MP3 / WAV / GIF with real progress.
- **Schedule** — once / every day / weekdays, persisted, fires while the app
  is open, missed schedules run on next launch.
- **My downloads** — persisted history, search, Video/Audio/Converted filters,
  open, folder, download again, delete, clear list.
- **Settings** — theme (auto/light/dark), save folder, concurrent downloads,
  speed limit, clipboard link detection banner, OS notifications, update check
  against this repo's `version.json`, reset. Everything persists in the
  app's userData JSON.
- Clipboard banner with working **Download now / Customize / Dismiss**.

Engine: bundled official `yt-dlp.exe` + `ffmpeg.exe`/`ffprobe.exe`
(gyan.dev essentials build, GPL v3 — see `tools/win/FFMPEG-README.txt`;
yt-dlp license in `tools/win/YT-DLP-LICENSE.txt`). If the bundled tools are
missing the app falls back to `yt-dlp`/`ffmpeg` on the system PATH.

Only download content you have the right to download and keep.

## Develop

```bash
npm install
npm start          # run in Electron
npm test           # unit tests (core logic)
node test/integration.js   # real probe/download/convert test (Linux tools)
npm run dist:win   # Windows portable exe -> dist/
```

### Build prerequisites not in this repo yet

The tool binaries and icon assets are **not** committed yet:

- `tools/win/yt-dlp.exe`, `tools/win/ffmpeg.exe`, `tools/win/ffprobe.exe`
  (about 245 MB total) — download the official yt-dlp Windows build and a
  gyan.dev ffmpeg essentials build, and place the three `.exe` files in
  `tools/win/` before `npm run dist:win`. Without them the packaged app
  falls back to `yt-dlp`/`ffmpeg` on the system PATH.
- `assets/icon.png` and `assets/icon.ico` — referenced by `package.json`
  (`build.files` / `build.win.icon`); add them before building the exe.

Security: `contextIsolation` on, `nodeIntegration` off, sandboxed renderer,
preload IPC bridge only; URLs validated (http/https only); child processes are
spawned with argument arrays, never shell strings.

## Status

Source for v3.9.0. The portable exe was built and backend-tested on Linux
(unit 9/9, integration 16/16); it has **not** been run on Windows yet, and it
is unsigned. `version.json` stays at the released v3.8.0 until the Windows PC
test passes and a v3.9.0 release is made.
