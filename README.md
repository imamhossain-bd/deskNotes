# DeskNotes

> **Your thoughts. Your goals. Your tasks.**  
> A fast, local-first, cross-platform floating sticky notes, checklists, and reminders desktop application for **Linux** and **Windows**, built with **Tauri 2**, **Rust**, **React 19**, **TypeScript**, **Tailwind CSS v4**, and **Embedded MySQL**.

---

## Features

- **Independent Floating Sticky Note Windows**
  - Each note opens in its own frameless, draggable, resizable window with 6 color themes (`Amber`, `Sky`, `Emerald`, `Rose`, `Violet`, `Slate`).
  - Per-note **Opacity (`55%–100%`)** and **Font Size (`11px–20px`)** controls.
  - Window position, size, color, and display mode automatically persist across app and OS restarts.
- **Desktop Mode & Always on Top**
  - Pin critical notes above all other applications (**Always on Top**), or keep them in normal **Desktop** window stacking.
- **Interactive Checklists & Daily Planner**
  - Add checklist tasks directly inside floating notes or the Dashboard with priorities (`Low`, `Medium`, `High`, `Urgent`), due dates, and a live completion progress bar.
  - Unified **Daily Tasks** view with `All`, `Today`, `Upcoming`, `Overdue`, and `Completed` filters.
- **Reminders & Native OS Notifications**
  - Schedule one-time or recurring (`Daily`, `Weekly`, `Monthly`) reminders with quick presets (`+15m`, `+1h`, `Tomorrow 9 AM`).
  - Native desktop notifications on Windows and Linux via `tauri-plugin-notification`, with **Snooze (`10m` / `1h`)** and **Done** actions.
- **Tags, Search, Markdown Preview & Templates**
  - Organize notes with `#tags`, search by title/content, filter by color/tag/archive/trash, preview Markdown (`#`, `**bold**`, `` `code` ``, lists, links), duplicate notes, or create from templates (`Daily Goals`, `Bug Tracker`, `Meeting Notes`).
- **Zero-Config Embedded SQLite + Safe Trash & Backup**
  - Runs out of the box with an embedded SQLite database (`desknotes.db` in the OS app data directory)—no MySQL, Docker, or external server setup required.
  - Soft-delete to **Trash** with restore, plus one-click **Local JSON Backup** export.
- **System Tray, Autostart & 1-Click Auto-Updater**
  - System tray menu: `New Floating Note`, `Show All Notes`, `Hide All Notes`, `Open Dashboard`, `Quit DeskNotes`.
  - Optional login autostart (`tauri-plugin-autostart`) and 1-click in-app updates via GitHub Releases (`tauri-plugin-updater`).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Desktop Shell & Backend | Tauri 2, Rust, `tokio`, `sqlx` (SQLite + migrations) |
| Frontend UI | React 19, TypeScript, Vite, Tailwind CSS v4, Zustand, Lucide Icons |
| Native Plugins | `notification`, `autostart`, `updater`, `process` |
| CI/CD | GitHub Actions (`ubuntu-24.04` & `windows-latest`) |

---

## Quick Install (1-Command — No Setup Required)

Anyone can install **DeskNotes** directly on their PC with a single command (no cloning, no Node/Rust, and no database setup needed):

### Linux (Ubuntu / Debian)
```bash
curl -fsSL https://raw.githubusercontent.com/imamhossain-bd/deskNotes/main/install.sh | bash
```

### Windows (10 / 11 — PowerShell)
```powershell
irm https://raw.githubusercontent.com/imamhossain-bd/deskNotes/main/install.ps1 | iex
```

---

## Manual Install (Pre-built Releases)

Download the latest installer for your OS from the [Releases](https://github.com/imamhossain-bd/deskNotes/releases) page:

### Linux (Ubuntu / Debian)

**Option 1 — `.deb` package:**
```bash
sudo apt install ./DeskNotes_0.1.0_amd64.deb
```

**Option 2 — `.AppImage`:**
```bash
chmod +x DeskNotes_0.1.0_amd64.AppImage
./DeskNotes_0.1.0_amd64.AppImage
```

### Windows (10 / 11)

- Download `DeskNotes_0.1.0_x64-setup.exe` (NSIS installer) or `DeskNotes_0.1.0_x64_en-US.msi` from [Releases](https://github.com/imamhossain-bd/deskNotes/releases) and double-click to install.

---

## Development Setup (Build from Source)

### Linux (Ubuntu 24.04 / Debian)

1. **Install system dependencies, Node.js (v20+), and Rust:**
   ```bash
   sudo apt update && sudo apt install -y pkg-config build-essential libglib2.0-dev libgtk-3-dev libsoup-3.0-dev libjavascriptcoregtk-4.1-dev libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev libxdo-dev patchelf curl file
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
   source "$HOME/.cargo/env"
   ```

2. **Clone, install npm dependencies, and run in development mode:**
   ```bash
   git clone https://github.com/imamhossain-bd/deskNotes.git
   cd deskNotes
   npm install
   npm run tauri dev
   ```

3. **Build production Linux packages (`.deb` / `.AppImage`):**
   ```bash
   npm run tauri build
   ```

---

### Windows (10 / 11 — PowerShell)

1. **Install prerequisites:**
   - [Node.js (LTS)](https://nodejs.org/)
   - [Rust (`rustup-init.exe`)](https://rustup.rs/)
   - [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (select **Desktop development with C++**)
   - Microsoft Edge WebView2 (pre-installed on Windows 10/11)

2. **Clone, install npm dependencies, and run in development mode:**
   ```powershell
   git clone https://github.com/imamhossain-bd/deskNotes.git
   cd deskNotes
   npm install
   npm run tauri dev
   ```

3. **Build production Windows installers (`.exe` / `.msi`):**
   ```powershell
   npm run tauri build
   ```

---

## Keyboard Shortcuts

- `Ctrl + N` — Create a new note
- `Ctrl + F` — Focus search bar

---

## Project Structure

```text
deskNotes/
├── .github/workflows/release.yml   # Automated Windows & Linux release workflow
├── docs/                           # Database schema, release checklist, publish guide
├── src/                            # React + TypeScript + Tailwind frontend
│   ├── app/                        # Root router (Dashboard vs Floating StickyNoteWindow)
│   ├── components/                 # Dashboard, NoteEditor, StickyNoteWindow, Checklist, UpdateBanner
│   ├── services/                   # Typed Tauri IPC command wrappers
│   ├── stores/                     # Zustand state management
│   ├── styles/                     # Tailwind v4 & dark theme styles
│   └── types/                      # Shared TypeScript interfaces
└── src-tauri/                      # Rust + Tauri 2 backend
    ├── capabilities/               # Window & plugin permissions
    ├── migrations/                 # Versioned SQLite SQLx migrations
    └── src/
        ├── commands/               # Tauri commands (notes, checklists, tags, reminders, backup)
        ├── db/                     # Embedded SQLite connection & migration runner
        ├── models/                 # Rust data models
        ├── services/               # Parameterized SQLx queries
        ├── tray/                   # System tray menu
        └── windows/                # Multi-window lifecycle & position persistence
```

---

## Publishing & 1-Click Updates

Automated cross-platform builds and signed updater manifests (`latest.json`) are configured in [`.github/workflows/release.yml`](.github/workflows/release.yml). See [`docs/publish-and-update-guide.md`](docs/publish-and-update-guide.md) for the step-by-step release instructions.

