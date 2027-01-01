<p align="center"><img src="assets/logo.svg" alt="180Hz Video Downloader logo" width="128" height="128"/></p>

# 180Hz Downloader

<p align="center"><em>First use then talk about this.</em></p>

<p align="center">The next-generation, resolution-agnostic lossless media download app with a futuristic dark-studio interface (PEAK/8K), custom folder selection, and live GitHub auto-updates.</p>

<p align="center">
  <a href="https://github.com/tanjeem180hz/180hz_video-downloader/releases/latest/download/180HzDownloaderSetup.exe"><strong>Download Setup (180HzDownloaderSetup.exe)</strong></a>
  &nbsp;|&nbsp;
  <a href="https://github.com/tanjeem180hz/180hz_video-downloader/releases/latest/download/180HzDownloader.exe"><strong>Download Portable (180HzDownloader.exe)</strong></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-v4.7.9-D8FF3E?style=for-the-badge&logo=git&logoColor=black" alt="Version 4.7.9" />
  <img src="https://img.shields.io/badge/Max_Quality-8K_4320p_HDR-ff0055?style=for-the-badge&logo=youtube&logoColor=white" alt="8K Resolution" />
  <img src="https://img.shields.io/badge/Audio-320_kbps_MP3-a855f7?style=for-the-badge&logo=audiomack&logoColor=white" alt="320 kbps MP3" />
  <img src="https://img.shields.io/badge/OS-Windows_10_%7C_11-0078d7?style=for-the-badge&logo=windows&logoColor=white" alt="Windows 10 / 11" />
  <img src="https://img.shields.io/badge/License-MIT-brightgreen?style=for-the-badge" alt="License" />
</p>

---

## What's new in v4.7.9

- **One interface only:** the upper duplicate card is removed entirely -- the lower card shows realtime downloading status/%, pause/cancel and saved options.
- **No false failure notification:** a completed file never sends a "Download failed" notification; notifications follow the final file-truth status.

## What's new in v4.7.8

- **Video FAILED deep-fix:** a finished file on disk is always COMPLETED, never FAILED (file-truth completion, realtime status).
- **One downloading interface:** no duplicate card after analyze.
- Watchdog no longer kills slow extraction/merge; long titles/paths are safe; same-tier mkv merge fallback instead of dropping quality; subtitle embed gated on big files.

## What's new in v4.7.7

- **CLEAR buttons:** REMAINING panel clear cancels only queued (not-yet-started) jobs -- active downloads untouched; FAILED/SKIPPED clear removes those entries only, no files deleted.
- **Panels above History:** REMAINING / FAILED-SKIPPED / COMPLETE panels now sit at the end, directly above the History section.
- **Spotify retry:** if a track's search query fails, alternate queries (title only, +audio, cleaned punctuation) are retried instead of marking the track FAILED.

## What's new in v4.7.6

- **Download process restored (v4.5.1 era):** the smooth analyze-free download pipeline from before the optimization rounds is back -- no preflight/probe/PREPARING stage, download starts directly, concurrent fragments 8 / buffer 1M, original client fallback chain, no same-video dedupe, At once max 4. UI/analyze/features unchanged.

## What's new in v4.7.5

- **Merge fixed:** re-downloading a video whose completed file already exists returns that file instead of merge fighting it and ending FAILED.
- Progress totals persist across merge retries — no more reset to a small audio-only total at 98%.
- Manual merge rescue correctly identifies video/audio parts; ETA never shows negative values.
- Smooth download system unchanged.

## What's new in v4.7.4

- **Realtime progress:** percent equals actual downloaded/total bytes (video + audio), refreshed every 500ms.
- Speed and ETA come from real byte movement, so they always match the numbers on screen.
- No more stale 98% at half-download; 99% appears only during merging, after download completes.

## What's new in v4.7.3

- **Smooth download restored:** the proven smooth download path is back — quick preparation, then uninterrupted transfer at full network speed.
- **Honest progress:** real download percentage from start to finish; merging only after the download fully completes.
- Includes the v4.7.2 duplicate-job, real-title and layout fixes.

## What's new in v4.7.2

- **No more duplicate-job FAILED:** submitting the same video twice returns the running job instead of two jobs fighting over one file.
- **Real job card:** title, thumbnail and author show correctly (no URL as title), with the real analyzed quality list and sizes.
- **Layout fixed:** duplicate analyze card and stretched thumbnail gone; clip row only for real clips.
- **Safer preflight:** the probe-chosen client leads, but the default-client fallback stays if it gets blocked.

## What's new in v4.7.1

- **PREPARING first, then pure download:** clicking Download completes all preparation first (engine/ffmpeg ready, format + client resolved, merge plan decided), then the file downloads uninterrupted at full network speed, and merging runs only after the download fully finishes.
- **Honest progress:** the real download percentage shows from the start — MERGING 99% no longer appears early or hides how much has downloaded.
- **No more sticking:** a stalled download is detected and silently resumed instead of hanging part-way.
- **Deep-check fixes:** PREPARING can never hang, pause/cancel work during preparation, queue limits hold, duplicate checks are exact.

## What's new in v4.7.0

- **Process reliability:** yt-dlp engine (latest nightly) updates at most once a day, never during a download; blocked clients silently fall back and complete.
- **Faster merge:** 4K/8K single stream-copy pass, no second full-file copy.
- **Default Video:** Playlist opens only when you click it; pasting a link analyzes both in the background for instant switching.
- **Deep-check fixes:** no fake COMPLETED without a file, cancel/pause races, cleanup safety, verified auto-update.

## What's new in v4.6.3

- **Merge faster, never stuck:** the extra full-file rewrite passes after merging are gone — merge is stream-copy only, never a re-encode. The UI now honestly shows **MERGING** while it finishes instead of sitting at "DOWNLOADING 100%".
- **No more stall:** a download stuck around 30% (dead/throttled fragment) is caught by a watchdog and silently retried with resume, instead of hanging forever.
- **Progress never goes backwards:** fallback attempts and the audio stream starting no longer drop the percentage — 50% will never fall back to 20%. 100% only shows when the download is truly complete.
- **One final file, correct quality:** if merging fails, the already-downloaded best parts are merged directly at the selected quality instead of stepping down to a low-quality file — and no part/intermediate files are left in your folder.

## What's new in v4.6.2

- **Cleaner UI:** unnecessary hint texts removed (clip/playlist/panel/settings hints), and the error card no longer shows error codes or long cause text — just Retry and Help.
- **At once up to 10:** Settings parallel downloads now go from 1 to 10, error-free.
- **Extra files totally gone:** any playlist URL on any platform (YouTube, Facebook, Instagram, Spotify) — single, playlist, batch or schedule — leaves **only the final file** in your folder. No extra .jpg/.webm/.webp, thumbnail, intermediate or partial files, ever.
- **Faster everywhere:** analyze cache (repeat link is instant), parallel YouTube/Facebook probes, no artificial delays, faster Spotify playlist and batch handling. Every process step is under 2 seconds except the platform server response and the file transfer itself.

## What's new in v4.6.1

- **ffmpeg auto-repair, no popup ever:** a broken ffmpeg copy used to show a Windows "ffmpeg.exe - Application Error (0xc0000142)" popup and leave downloads (e.g. Spotify MP3) hanging. The app now validates ffmpeg before use, silently replaces a broken copy with a clean static build, and suppresses Windows loader error dialogs — the popup can never appear. If ffmpeg truly cannot run, the download still finishes via silent fallback instead of hanging.
- **Facebook story download permanently fixed:** every browser profile (Chrome/Edge/Brave/Vivaldi/Opera/Firefox) is tried for your own logged-in session, the Firefox session is read directly, and a built-in story extractor fetches the real HD/SD video when yt-dlp cannot. The fake quality list shown on failure is gone, and analyze/download always use the same session. Private stories only download for accounts that can view them.

## What's new in v4.6.0

- **Spotify support (new feature):** paste a Spotify playlist, album or track link — every track is found (exact count, pagination included, none missed) and downloads as maximum-quality 320 kbps MP3. A green **Spotify** button now sits in the header next to YouTube, Facebook and Instagram.
- **Exact playlist count, real maximum quality:** a playlist downloads exactly as many items as it contains, each at the real maximum quality (true-max video / best-source 320 kbps MP3), and one bad item never stops the rest with an error.
- **No image files, ever:** a .webp/.jpg thumbnail or a 2–5 second image file can never download again — only the full-duration video or MP3 file stays in your folder.
- **Playlist ✕ = cancel:** the ✕ on the playlist progress box now cancels the whole playlist download directly — nothing keeps downloading in the background.
- **Facebook fixed:** story links retry with your own logged-in browser session instead of showing a login-page error, and Facebook videos download as the full video, never a .jpg image.

## What's new in v4.5.1

- **Playlist MP3 download fixed:** music-quality (320/192 kbps MP3) playlist downloads no longer fail item after item with "Requested format is not available". When YouTube returns no formats for a video, the app silently retries other player clients, so audio always downloads — single downloads too.
- **Real Mix count everywhere:** some Mix links do not start with `RD`, so the count could still inflate (e.g. 536). Mixes are now recognised by title as well and trimmed to the actual queue (max 50) in analyze and in the download queue. Static playlists stay uncapped.
- **Cancel means cancel:** cancelling stops the whole process tree (yt-dlp + ffmpeg) immediately — no background retry, no "Download failed" notification afterwards. Playlist item cancel keeps the rest going; Cancel All stops everything.
- **Visible ✕ button:** the clear button in the link box is now a clear white ✕ in every theme.
- **Guide cleanup:** the welcome header is removed from the first-install guided tour.

## What's new in v4.5.0

- **Video / Playlist toggle:** right below the paste box. Paste a link and analysis starts automatically in the selected mode — **Video** downloads just that video (list parameter ignored), **Playlist** takes the whole playlist/mix. No more confusion about what will download.
- **Real Mix count:** YouTube Mixes are endless generated radio, so the count used to inflate (e.g. 601). Mixes now stop at the real queue with duplicates/private/deleted items removed, so the count, list and DOWNLOAD SELECTED number all match the actual items. Static playlists stay fully dynamic — every item found and queued, no cap, no missed songs.
- **Back / Forward:** walk back through previous results step by step, all the way to the start, and forward again in the same sequence — without re-analyzing. Only pasting a link auto-analyzes.
- **Live playlist progress box:** pressing playlist download opens a History-style box that updates continuously — each item sequentially with percent, resolution or audio quality, speed, elapsed/ETA time and completion, plus overall progress.
- **History thumbnails:** small thumbnail on every history row (video icon fallback), and the history download button brings the link back to the top with analysis only — nothing downloads until you press Download yourself.
- **First-install guided tour:** brand-new installs get a professional step-by-step tour of every button with Next/Back/Skip. It never appears on update.
- **Polish:** clearly visible ✕ clear icon in the link box, **4320p / 8K** in every quality dropdown, **Unlimited** speed-limit option next to Off, and the AUTO-SAVE ACTIVE label removed.

## What's new in v4.4.0

- **True-max resolution analyze + download:** an 8K video no longer shows/downloads as 1080p. The forced YouTube player-client list that capped formats at 1080p is gone; default clients with a JS runtime/EJS expose the real maximum (8K when available), Best always means true max, and silent client/format fallbacks keep downloads completing without errors.

## What's new in v4.3.1

- **8K download fix + always-download fallback:** 8K AV1/VP9 now merges correctly; if a format fails the app silently retries the next best quality (8K → 4K → 1440p → 1080p → best) instead of showing an error.
- **Original full-feature frontend restored:** tanjeem's original lamp frontend from v3.5.0 (his own design with the Dec 2026 feature additions) is back on Windows + Linux with every feature panel — single download, playlist/batch, converter, schedule, settings and history — wired to the current backend.

## Linux edition (v4.7.9)

- **Download:** [180HzDownloader-linux-x64.tar.gz](https://github.com/tanjeem180hz/180hz_video-downloader/releases/latest/download/180HzDownloader-linux-x64.tar.gz)
- **Debian/Ubuntu (.deb):** [180hz-downloader_4.7.9_all.deb](https://github.com/tanjeem180hz/180hz_video-downloader/releases/latest/download/180hz-downloader_4.7.9_all.deb) — `sudo apt install ./180hz-downloader_4.7.9_all.deb`, then run `180hz-downloader`.
- **Install (tarball):** `tar -xzf 180HzDownloader-linux-x64.tar.gz && cd 180HzDownloader-linux-x64 && ./install.sh`, then run `180hz-downloader` (UI opens at http://127.0.0.1:4000).
- **Requirements:** Python 3.9+ and ffmpeg (`sudo apt install ffmpeg`). yt-dlp auto-downloads if missing. Same UI and workflow as Windows; see `README-linux.md` inside the tarball for honest limits (no tray/app window, update check opens the release page).

## What's new in v3.8.0

- **New 180Hz logo everywhere:** dark rounded square, amber download arrow and tray, white **180** with amber **Hz** — in the titlebar, sidebar, tray icon, app/installer icons and shortcuts, browser extension and this README.
- **Clearer, calmer design:** better type scale and spacing, consistent buttons/cards/inputs, visible focus and hover states, polished clipboard banner, empty/loading/error states and a layout that fits small app windows. Plain English + Bangla wording throughout.
- **Faster to use:** press **Ctrl+V anywhere** to paste a link, **Enter** to check/download, **drag and drop** a link onto the window, **?** for keyboard shortcuts, **Ctrl+K** to jump to the link box, **Alt+1–6** to switch sections.
- **Clearer downloads:** speed and time-left pills, a **Retry** button on failed items, and an optional **open folder when a download finishes** setting.
- Every existing path was re-checked: single, playlist, batch, clip, converter, schedule, history, settings, extension, auto-update restart, folder-skip and duplicate handling.

## Features

- **PEAK / 8K quality:** bit-exact 4K + 8K lossless video where available, with HDR support.
- **Studio MP3 audio:** 320 kbps MP3 extraction for music.
- **Purpose presets:** PC best MP4, phone 720p, music MP3, and save-space 480p.
- **Controlled downloads:** YouTube, Spotify, Instagram, Facebook and more — paste a link, check it, pick quality, download.
- **Playlist and batch:** download whole playlists or many links at once.
- **Clip and converter:** trim clips and convert media without leaving the app.
- **Schedule:** plan downloads for later, with history search to find past downloads.
- **Clipboard friendly:** copy a link and the app offers to use it; Ctrl+V works anywhere in the window.
- **Custom folders:** choose where each download goes, with duplicate handling.
- **Browser extension:** send links from your browser straight to the app.
- **Auto-update:** the app checks this repository's `version.json` and the latest release, and restarts itself after updating.
- **1-click installer** or a **portable** single-file edition — your choice.

## Download

| Edition | File | Link |
| --- | --- | --- |
| Installer (recommended) | `180HzDownloaderSetup.exe` | [Download Setup](https://github.com/tanjeem180hz/180hz_video-downloader/releases/latest/download/180HzDownloaderSetup.exe) |
| Portable | `180HzDownloader.exe` | [Download Portable](https://github.com/tanjeem180hz/180hz_video-downloader/releases/latest/download/180HzDownloader.exe) |
| Linux .deb (Debian/Ubuntu) | `180hz-downloader_4.7.9_all.deb` | [Download .deb](https://github.com/tanjeem180hz/180hz_video-downloader/releases/latest/download/180hz-downloader_4.7.9_all.deb) |
| Linux x64 | `180HzDownloader-linux-x64.tar.gz` | [Download Linux](https://github.com/tanjeem180hz/180hz_video-downloader/releases/latest/download/180HzDownloader-linux-x64.tar.gz) |

Latest release: https://github.com/tanjeem180hz/180hz_video-downloader/releases/latest

Version info for auto-update: https://raw.githubusercontent.com/tanjeem180hz/180hz_video-downloader/main/version.json

## Screenshots

The app opens in its own window with a dark-studio interface: a sidebar for sections (download, playlist/batch, clip, converter, schedule, history, settings), purpose preset cards, a large link box with clipboard banner, and a downloads panel with speed/ETA pills and a status bar. Screenshots will be added here — the logo above shows the v3.8.0 amber-on-dark identity used across the app.

## How to use

1. Download the Setup or Portable edition above (Windows 10 / 11).
2. Open 180Hz Downloader.
3. Paste a video link with **Ctrl+V** (or drag and drop it onto the window).
4. Pick a purpose preset or quality, then press **Enter** / Download.
5. Find finished files in your chosen folder — or turn on "open folder when a download finishes" in Settings.

## Support

- Bugs and requests: use this repository's **Issues** tab.
- Questions and ideas: use the **Discussions** tab.

## License

MIT — see [LICENSE](LICENSE).
