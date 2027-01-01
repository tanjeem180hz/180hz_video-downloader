<p align="center"><img src="assets/logo.svg" alt="180Hz Video Downloader logo" width="128" height="128"/></p>

# 🎬 180Hz Downloader

<p align="center"><em>First use then talk about this.</em></p>

<p align="center">
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20Linux%20%7C%20Android-blue?style=for-the-badge" alt="Platform" />
  <img src="https://img.shields.io/badge/Version-v4.7.16-D8FF3E?style=for-the-badge&logo=git&logoColor=black" alt="Version 4.7.16" />
  <img src="https://img.shields.io/badge/Max_Quality-8K_4320p_HDR-ff0055?style=for-the-badge&logo=youtube&logoColor=white" alt="8K Resolution" />
  <img src="https://img.shields.io/badge/Audio-320_kbps_MP3-a855f7?style=for-the-badge&logo=audiomack&logoColor=white" alt="320 kbps MP3" />
  <img src="https://img.shields.io/badge/License-MIT-brightgreen?style=for-the-badge" alt="License" />
</p>

**180Hz Downloader is a fast, modern media downloader for Windows, Linux and Android.** Paste a link from YouTube, Spotify, Facebook, Instagram and more, pick your quality — up to **8K (4320p) HDR video** or **320 kbps MP3 audio** — and download single videos, whole playlists, albums and tracks with live progress, history, scheduling and automatic updates.

## 📥 Download

**[⬇️ Download desktop v4.7.16](https://github.com/tanjeem180hz/180hz_video-downloader/releases/tag/v4.7.16)**

> **Desktop release: v4.7.16** — Finalizing under 2 seconds for normal downloads - merge goes straight to the final MP4 in one stream-copy pass (no second pass, no faststart, embed OFF by default), no ffprobe/ffmpeg probe spawns in the finalizing path, sidecar cleanup and history write run in the background after COMPLETED shows, and MP3 extraction uses a fast LAME preset at the same 320K. Measured finalizing: YouTube Best 249MB 0.9s, Facebook 0.3s, Instagram 0.2s, playlist MP4 0.1s / MP3 0.3s. Very large files remain disk-bound: merge must read the parts and write the final once.

| Platform | Download | Notes |
|----------|----------|-------|
| 🪟 Windows (recommended) | [⬇️ 180HzDownloaderSetup.exe](https://github.com/tanjeem180hz/180hz_video-downloader/releases/download/v4.7.16/180HzDownloaderSetup.exe) | Installer with Start Menu shortcut |
| 🪟 Windows (portable) | [⬇️ 180HzDownloader.exe](https://github.com/tanjeem180hz/180hz_video-downloader/releases/download/v4.7.16/180HzDownloader.exe) | No install needed — just run it |
| 🐧 Linux | [⬇️ 180HzDownloader-linux-x64.tar.gz](https://github.com/tanjeem180hz/180hz_video-downloader/releases/download/v4.7.16/180HzDownloader-linux-x64.tar.gz) | Extract and run |
| 🐧 Linux (Debian/Ubuntu) | [⬇️ 180hz-downloader_4.7.16_all.deb](https://github.com/tanjeem180hz/180hz_video-downloader/releases/download/v4.7.16/180hz-downloader_4.7.16_all.deb) | Install with your package manager |
| Android (v1.3.8) | [APK](../../releases/download/android-v1.3.8/180HzDownloader-android-v1.3.8.apk)  | APK |

## 🚀 Installation

### Windows

1. Download `180HzDownloaderSetup.exe` from the [v4.7.16 release](https://github.com/tanjeem180hz/180hz_video-downloader/releases/tag/v4.7.16).
2. Run the installer and follow the setup steps.
3. If Windows SmartScreen appears, click **More info → Run anyway** (the app is not code-signed yet).
4. Launch **180Hz Downloader** from the Start Menu. FFmpeg and yt-dlp are downloaded automatically on first run — just wait for setup to finish.

**Portable option:** download `180HzDownloader.exe` instead and double-click it. No installation needed.

### Linux

1. Download `180hz-downloader_4.7.16_all.deb` (Debian/Ubuntu) or `180HzDownloader-linux-x64.tar.gz` from the [v4.7.16 release](https://github.com/tanjeem180hz/180hz_video-downloader/releases/tag/v4.7.16).
2. Install the `.deb` with your package manager, or extract the tarball:

   ```bash
   tar -xzf 180HzDownloader-linux-x64.tar.gz && cd 180HzDownloader-linux-x64
   ```

3. Make sure the requirements below are installed first.

### 📱 Android

1. Download the APK: [⬇️ 180HzDownloader-android-v1.3.8.apk](https://github.com/tanjeem180hz/180hz_video-downloader/releases/download/android-v1.3.8/180HzDownloader-android-v1.3.8.apk) (also on the [Android release page](https://github.com/tanjeem180hz/180hz_video-downloader/releases/tag/android-v1.3.8)).
2. Open the downloaded file. If Android asks, allow **install from your browser** (Settings → Install unknown apps) — the APK is installed directly, not through the Play Store.
3. Tap **Install**, then open **180Hz Downloader**. Requires **Android 7.0 or newer**.
4. Paste a link, tap **[ ANALYZE ]**, pick your quality and download. The app checks for updates automatically and offers the new APK when one is available.

## 📖 How to Use

1. **Copy a link** — a video, playlist, album or track from YouTube, Facebook, Instagram, Spotify or another supported site.
2. **Paste the link** into the box at the top of the app (or press **Ctrl+V** anywhere in the window, or drag and drop the link). Analysis starts automatically.
3. **Choose Video or Playlist** with the toggle below the paste box. For playlists, check the exact item count shown before downloading.
4. **Pick your quality** — a purpose preset (PC best MP4, phone 720p, music MP3, save-space 480p) or an exact quality up to 8K (4320p) HDR video / 320 kbps MP3 audio.
5. **Choose a folder** (optional) — downloads go to your chosen folder, or the default download folder.
6. **Click Download** (or press **Enter**) and watch the live progress box with speed and time left. Press **✕** on the progress box at any time to cancel the whole download.
7. **Find your file** in the download folder when it finishes. Past downloads are listed in **History**, where you can search and re-open them.

> **Tip:** If a site asks you to sign in (for example a Facebook story), log in in your own browser first — the app can retry using your logged-in session.

## ✨ Features

- **PEAK / 8K quality:** bit-exact 4K + 8K lossless video where available, with HDR support.
- **Spotify support:** paste a Spotify playlist, album or track link — every track is found (exact count, pagination included) and downloads as maximum-quality 320 kbps MP3.
- **Exact playlist count:** a playlist downloads exactly as many items as it contains, each at the real maximum quality.
- **No image files, ever:** a thumbnail or a 2–5 second image file can never download instead of the real video or MP3.
- **Studio MP3 audio:** 320 kbps MP3 extraction for music.
- **Purpose presets:** PC best MP4, phone 720p, music MP3, and save-space 480p.
- **Playlist and batch:** download whole playlists or many links at once, with a live progress box and one-click cancel.
- **Clip and converter:** trim clips and convert media without leaving the app.
- **Schedule and history:** plan downloads for later, with history search to find past downloads.
- **Clipboard friendly:** copy a link and the app offers to use it; Ctrl+V works anywhere in the window.
- **Custom folders:** choose where each download goes, with duplicate handling.
- **Browser extension:** send links from your browser straight to the app.
- **Auto-update:** the app checks this repository's `version.json` and the latest release, and restarts into the new version.
- **1-click installer** or a **portable** single-file edition — your choice.

### 📱 Android app (v1.3.8)

The Android app brings the same downloader to your phone with the **Terminal 180** interface — a fast black-green terminal UI with separate Home, Playlist, History, Settings and Guide sections:



- **True maximum quality:** up to 8K (4320p) video where available, silent fallback to the best available quality.
- **MP3 320K:** maximum-quality MP3 audio extraction.
- **Playlist + Mix:** whole playlists with exact counts, Mix capped at 50.
- **True cancel:** cancelling stops the download completely — no background retries.
- **History:** past downloads with thumbnails, one tap to re-analyze.
- **Auto-update:** the app checks for a new Android version and installs it in place.
- **What's new in Android v1.3.8:** explicit DOWNLOAD button on every quality row, fast analyze, back handling, responsive layout, green terminal animation / ripple, playlist rules and polish, audit fixes. **Optimized + faster:** flat, lightweight UI, analyze cache and paste-to-analyze.

## 🆕 What's New in v4.7.16

- Finalizing under 2 seconds for normal downloads - merge goes straight to the final MP4 in one stream-copy pass (no second pass, no faststart, embed OFF by default), no ffprobe/ffmpeg probe spawns in the finalizing path, sidecar cleanup and history write run in the background after COMPLETED shows, and MP3 extraction uses a fast LAME preset at the same 320K. Measured finalizing: YouTube Best 249MB 0.9s, Facebook 0.3s, Instagram 0.2s, playlist MP4 0.1s / MP3 0.3s. Very large files remain disk-bound: merge must read the parts and write the final once.

## 🆕 What's New in v4.7.15

- No Download Failed NOTICE card or toast anymore - a failed download shows only in the FAILED/SKIPPED panel, now with the real reason (stdout/stderr ERROR lines are captured and flushed, so generic 'Process exited with code 1' is replaced by the actual cause whenever yt-dlp prints one). New Reset settings button restores all defaults (Best, At once 10, Unlimited, Notify OFF) and persists them. Finalizing is much faster: thumbnail/metadata embed is OFF by default (each embed rewrote the whole file; toggles still opt in), no faststart second rewrite, stream-copy merge only, probe results cached.

## 🆕 What's New in v4.7.14

- Requested format is not available fixed permanently - analyze and download use the same implicit-default YouTube client (no visitor-cookie session, no explicit player_client), and an exact format pick automatically falls back to the same-height MP4 selector, then Best MP4, so a format id mismatch never fails the download while any format exists. Failed downloads no longer show the help/notify card below, and Notify is OFF by default (enable it in Settings if wanted).

## 🆕 What's New in v4.7.13

- Video is MP4 only - every quality downloads as .mp4 (WEBM/MKV options removed), and the MP4 merge/conversion ladder (copy, AAC, even-dimension transcode, video-only) means an MP4 download does not fail on codec combinations.

## 🆕 What's New in v4.7.12

- YouTube PO-token fix - client chain is PO-token-free only (web_safari, tv, default), android_vr/web_embedded/mweb SABR clients removed, warnings never show as download errors; Best/4K/8K formats download without a PO token.

## 🆕 What's New in v4.7.11

- Best/WEBM downloads never falsely fail - finished file in folder is adopted as COMPLETED (any-age title scan with height/clip guards), Best/4K/8K always merge to mkv, and the real error cause now shows on the failure card instead of a bare Download Failed.

## 🆕 What's New in v4.7.10

- **Finalizing never loops:** merge/postprocess failure rescues to one final file (max 3 attempts, no redownload ladder, no duplicate quality files, FAILED only when no valid file).
- **Settings defaults:** Best / At once 10 / Unlimited, At once up to 20 and honored in playlists, user edits persist and auto-save.

## 🆕 What's New in v4.7.9

- **One interface only:** the upper duplicate card is removed entirely; the lower card is the only downloading interface with realtime status.
- **No false failure notification:** a completed file never sends a "Download failed" notification.
- **Deep status/file-truth fixes** and **8K clip without re-encode**.

## 🆕 What's New in v4.7.8

- **Video FAILED deep-fix:** a finished file on disk is always COMPLETED, never FAILED.
- **One downloading interface** for a cleaner, consistent download view.
- **Watchdog and long-title/path fixes** for more reliable downloads.

## 🆕 What's New in v4.7.7

- **CLEAR buttons** for REMAINING and FAILED/SKIPPED panels.
- **Panels moved above History** for quicker access.
- **Spotify search retry** with alternate queries.

## 🆕 What's New in v4.7.6

- **Download process restored (v4.5.1 era):** the smooth analyze-free download pipeline is back — no preflight probe, no stall watchdog, no merge rescue; progress is shown exactly as yt-dlp reports it.
- Includes the v4.7.5 merge fix.

## 🆕 What's New in v4.7.5

- **Merge fix:** re-downloading a video whose completed file already exists returns that file instead of fighting over it during merge.
- **Progress totals:** totals persist across merge retries, so progress no longer resets to a small audio-only total at 98%.
- **Merge rescue:** manual merge rescue correctly identifies video/audio parts, and ETA never goes negative.
- Includes the v4.7.4 realtime progress and smooth download fixes.

## 🆕 What's New in v4.7.4 
- **Realtime progress:** progress now updates in real time during downloads; the percentage never goes backwards and never freezes.
- **Screenshot mismatch and failed download fixes:** duplicate concurrent same-video jobs are deduped, real title and formats are shown, the duplicate analyze card is hidden, and the quality list is honest.

- **PREPARING first, then downloading:** all preparation finishes before the pure download phase.
- **Honest progress:** DOWNLOADING shows the real aggregate percentage capped at 98%; MERGING and 99% appear only during the actual merge.
- **No more sticking at 99%:** a 75-second stall watchdog resumes stuck downloads.
- Includes the v4.7.3 smooth download fixes.
- **📱 Android v1.3.8 — Terminal 180:** background download, open button, share auto-analyze, download path, thumbnail interface, fixed quality, faster analyze, notification %, download speed, monotonic %, playlist/Mix 50, cancel, history and auto-update. [Download the APK](https://github.com/tanjeem180hz/180hz_video-downloader/releases/download/android-v1.3.8/180HzDownloader-android-v1.3.8.apk).

## ✅ Requirements

- **Windows:** Windows 10/11 (64-bit). FFmpeg and yt-dlp are downloaded automatically on first run.
- **Linux:** Python 3.9+ with Tkinter, plus FFmpeg — `sudo apt install ffmpeg python3-tk`. yt-dlp auto-downloads if missing.
- **Android:** Android 7.0 (API 24) or newer. No extra setup — everything needed is inside the APK.
- **Internet connection** for downloading media and for automatic updates.

## 🔐 Verify Your Download

Every release page lists the SHA256 checksum of each file. To check a download on Windows, run:

```powershell
Get-FileHash .\180HzDownloaderSetup.exe -Algorithm SHA256
```

On Linux:

```bash
sha256sum 180HzDownloader-linux-x64.tar.gz
```

The result should match the checksum shown on the [v4.7.16 release page](https://github.com/tanjeem180hz/180hz_video-downloader/releases/tag/v4.7.16).

## 🛟 Support

- Bugs and requests: use this repository's **Issues** tab.
- Questions and ideas: use the **Discussions** tab.

## 📄 License

MIT — see [LICENSE](LICENSE).

---

<p align="center">Developed by <strong>180Hz</strong></p>
