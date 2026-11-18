# DreamNotes Release Checklist

## Functional Acceptance
- [ ] Create, edit, hide, reopen, archive, duplicate, and delete multiple notes
- [ ] Changes to one note never corrupt another note's content or window state
- [ ] Note window position, size, and display mode (`desktop` / `always_on_top`) persist across restart
- [ ] Auto-save debounce (500–800 ms) persists content and shows `Saving / Saved / Error`
- [ ] Checklist items can be added, completed, reordered, and deleted
- [ ] Search by title/content and filter by color, tag, pinned, archived state
- [ ] System tray menu: Show All, Hide All, New Note, Open Dashboard, Quit

## Reliability & QA
- [ ] App handles MySQL stopped/restarted gracefully (preserves unsaved editor state + retry)
- [ ] Migrations tested on both fresh and existing databases
- [ ] Backup & restore verified (note count and content match)
- [ ] Force-close, PC reboot, and multi-monitor/off-screen recovery tested
- [ ] Keyboard navigation, contrast, and text scaling verified

## Packaging (Ubuntu 24.04)
- [ ] `.deb` package built via Tauri bundler
- [ ] App icon, `.desktop` entry, and permissions configured
- [ ] MySQL prerequisite check & connection setup wizard verified
- [ ] Uninstall preserves user database by default

