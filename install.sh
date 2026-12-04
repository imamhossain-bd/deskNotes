#!/usr/bin/env bash
set -euo pipefail

REPO="imamhossain-bd/deskNotes"
API_URL="https://api.github.com/repos/${REPO}/releases/latest"
TMP_DEB="/tmp/DeskNotes_latest_amd64.deb"

echo "Checking latest DeskNotes release..."
RELEASE_JSON="$(curl -fsSL "$API_URL" || true)"

if [ -z "$RELEASE_JSON" ] || echo "$RELEASE_JSON" | grep -q '"message": "Not Found"'; then
  echo "Error: No published release found at https://github.com/${REPO}/releases"
  echo "Maintainer: push a tag (e.g. git tag v0.1.0 && git push origin v0.1.0) to build & publish installers."
  exit 1
fi

DEB_URL="$(echo "$RELEASE_JSON" | grep -oE 'https://[^"]+\.deb' | head -n 1 || true)"

if [ -z "$DEB_URL" ]; then
  echo "Error: Could not find a .deb installer in the latest release."
  exit 1
fi

echo "Downloading DeskNotes from: $DEB_URL"
curl -fL "$DEB_URL" -o "$TMP_DEB"

echo "Installing DeskNotes (sudo password may be required)..."
sudo apt-get install -y "$TMP_DEB"

rm -f "$TMP_DEB"
echo ""
echo "DeskNotes installed successfully!"
echo "Launch it from your Applications menu or run: desknotes"
