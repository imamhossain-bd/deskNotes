# DeskNotes

> **Your thoughts. Your goals. Your tasks.**  
> A fast, lightweight, local-first floating sticky notes, checklists, and reminders desktop app for **Windows** and **Linux**.

[![Latest Release](https://img.shields.io/github/v/release/imamhossain-bd/deskNotes?style=flat-square&color=f59e0b)](https://github.com/imamhossain-bd/deskNotes/releases/latest)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Linux-0ea5e9?style=flat-square)](https://github.com/imamhossain-bd/deskNotes/releases/latest)

---

## Screenshots

### Floating Sticky Notes on Desktop
![DeskNotes Floating Sticky Notes](docs/screenshots/desktop-sticky-notes.png)

### Dashboard, Checklists & Task Management
![DeskNotes Dashboard](docs/screenshots/dashboard.png)

---

## Download & Install (No Setup Required)

DeskNotes runs completely offline with its own built-in database—no extra software, Node.js, or database setup is needed.

### Windows (10 / 11)

**Option 1 — Direct Download (Recommended):**
1. Go to the [**Latest Release**](https://github.com/imamhossain-bd/deskNotes/releases/latest) page.
2. Under **Assets**, download **`DeskNotes_0.1.0_x64-setup.exe`** (or `.msi`).
3. Double-click the downloaded file and follow the installer.

**Option 2 — 1-Command Install (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/imamhossain-bd/deskNotes/main/install.ps1 | iex
```

---

### Linux (Ubuntu 22.04 / 24.04, Debian, Linux Mint, Pop!_OS)

**Option 1 — 1-Command Install (Recommended):**
Open your terminal and run:
```bash
curl -fsSL https://raw.githubusercontent.com/imamhossain-bd/deskNotes/main/install.sh | bash
```
Once finished, open **DeskNotes** from your Applications menu or run `desknotes`.

**Option 2 — Manual `.deb` Install:**
1. Download **`DeskNotes_0.1.0_amd64.deb`** from the [**Latest Release**](https://github.com/imamhossain-bd/deskNotes/releases/latest) page.
2. Install it by double-clicking or running:
   ```bash
   sudo apt install ./DeskNotes_0.1.0_amd64.deb
   ```

**Option 3 — Portable `.AppImage` (Any Linux Distro):**
1. Download **`DeskNotes_0.1.0_amd64.AppImage`** from [**Latest Release**](https://github.com/imamhossain-bd/deskNotes/releases/latest).
2. Make it executable and run:
   ```bash
   chmod +x DeskNotes_0.1.0_amd64.AppImage
   ./DeskNotes_0.1.0_amd64.AppImage
   ```

---

## 1-Click Automatic Updates

Once installed, **DeskNotes checks for updates automatically**. Whenever a new version is released, an **"Update & Restart (1-Click)"** banner appears inside the Dashboard—just click it to update without re-downloading manually.

---

## Features

- **Floating Sticky Notes:** Open each note in its own draggable, resizable window with 6 color themes (`Amber`, `Sky`, `Emerald`, `Rose`, `Violet`, `Slate`), adjustable **Opacity (`55%–100%`)**, and **Font Size (`11px–20px`)**.
- **Pin on Desktop:** Switch between **Always on Top** (pinned above other windows) and **Desktop** mode. Positions and sizes are saved across restarts.
- **Checklists & Daily Tasks:** Add to-do items inside any note with priorities (`Low`, `Medium`, `High`, `Urgent`), due dates, and `Today / Upcoming / Overdue / Completed` views.
- **Reminders & Notifications:** Schedule one-time or recurring (`Daily`, `Weekly`, `Monthly`) reminders with quick presets (`+15m`, `+1h`, `Tomorrow 9 AM`), **Snooze**, and native OS notifications.
- **Tags, Search, Markdown & Templates:** Organize with `#tags`, search notes, preview Markdown, duplicate notes, or use built-in templates (`Daily Goals`, `Bug Tracker`, `Meeting Notes`).
- **Safe Trash & Backup:** Soft-delete to **Trash** with restore, export local JSON backups in 1 click, and toggle **Autostart on Login**.
- **System Tray:** Quick access to `New Floating Note`, `Show All Notes`, `Hide All Notes`, and `Open Dashboard`.

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl + N` | Create a new note |
| `Ctrl + F` | Focus search bar |

---

## Uninstall

### Linux (Ubuntu / Debian)
```bash
sudo apt remove -y desk-notes
```
*(Optional — also remove all saved notes & local settings:)*
```bash
rm -rf ~/.local/share/com.desknotes.desktop ~/.config/com.desknotes.desktop
```

### Windows (10 / 11)
- Open **Settings → Apps → Installed apps**, search for **DeskNotes**, and click **Uninstall**.

---

## For Developers (Build from Source)

<details>
<summary>Click to expand Linux & Windows build instructions</summary>

### Prerequisites
- **Node.js** (v20+)
- **Rust** (`rustup`)
- **Linux (Ubuntu/Debian) system packages:**
  ```bash
  sudo apt update && sudo apt install -y pkg-config build-essential libglib2.0-dev libgtk-3-dev libsoup-3.0-dev libjavascriptcoregtk-4.1-dev libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev libxdo-dev patchelf curl file
  ```
- **Windows:** [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (Desktop development with C++) & Edge WebView2 (pre-installed on Windows 10/11).

### Run Locally or Build
```bash
git clone https://github.com/imamhossain-bd/deskNotes.git
cd deskNotes
npm install
npm run tauri dev     # Development mode
npm run tauri build   # Production installer
```

For publishing releases, see [`docs/publish-and-update-guide.md`](docs/publish-and-update-guide.md).

</details>
