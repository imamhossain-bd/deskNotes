# DeskNotes — Publish & 1-Click Auto-Update Guide

## 1. One-Time GitHub Setup
1. Create a GitHub repository (e.g. `https://github.com/<YOUR_USERNAME>/desknotes`).
2. Open `src-tauri/tauri.conf.json` and replace `YOUR_GITHUB_USERNAME` in `plugins.updater.endpoints` with your actual GitHub username.
3. In your GitHub repository, go to **Settings → Secrets and variables → Actions → New repository secret**:
   - **Name:** `TAURI_SIGNING_PRIVATE_KEY`
   - **Value:** Paste the contents of `~/.tauri/dreamnotes.key` (your private signing key).
4. Push your code to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial release-ready DeskNotes"
   git branch -M main
   git remote add origin https://github.com/<YOUR_USERNAME>/desknotes.git
   git push -u origin main
   ```

## 2. How to Publish a Release (Windows + Linux)
Whenever you finish adding new features or fixes:
1. Bump the version in `package.json`, `src-tauri/Cargo.toml`, and `src-tauri/tauri.conf.json` (for example, `0.1.0` → `0.2.0`).
2. Commit and push a version tag:
   ```bash
   git add .
   git commit -m "Release v0.2.0"
   git tag v0.2.0
   git push origin main --tags
   ```
3. GitHub Actions (`.github/workflows/release.yml`) will automatically build:
   - **Windows:** `.exe` (NSIS installer) and `.msi`
   - **Linux:** `.deb` and `.AppImage`
   - **`latest.json`:** Updater manifest signed with your private key.

## 3. How Users Get 1-Click Updates
- New users download the `.exe` (Windows) or `.deb`/`.AppImage` (Linux) from your **GitHub Releases** page and double-click to install. No MySQL or external setup is required (DeskNotes uses embedded SQLite).
- Existing users automatically see a banner inside DeskNotes whenever a new version is published:
  **"DeskNotes vX.Y.Z is available — [Update & Restart (1-Click)]"**.
- Clicking that button downloads, verifies the signature, installs the update, and restarts DeskNotes automatically.
