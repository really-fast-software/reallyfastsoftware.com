#!/usr/bin/env sh
set -eu

VERSION="1.0.0-beta.4"
ZIP_URL="https://downloads.reallyfastsoftware.com/layout/v1.0.0-beta.4/ReallyFastLayout-1.0.0-beta.4-mac-arm64.zip"
ZIP_SHA="39f574db35ffc66cade84189817dc42fe8f198396fc8d67550c38f7fd0a3620e"

if [ "$(uname -s)" != "Darwin" ] || [ "$(uname -m)" != "arm64" ]; then
  echo "Really Fast Layout beta currently requires an Apple Silicon Mac (M1/M2/M3/M4) on macOS 15+." >&2
  exit 1
fi

TMP=$(mktemp -d "${TMPDIR:-/tmp}/rfl-install.XXXXXX")
trap 'rm -rf "$TMP"' EXIT

echo "Downloading Really Fast Layout ${VERSION} (40.4 MB)..."
curl -fsSL "$ZIP_URL" -o "$TMP/ReallyFastLayout.zip"

ACTUAL_SHA=$(shasum -a 256 "$TMP/ReallyFastLayout.zip" | awk '{print $1}')
if [ "$ACTUAL_SHA" != "$ZIP_SHA" ]; then
  echo "Checksum mismatch! Expected $ZIP_SHA, got $ACTUAL_SHA" >&2
  exit 1
fi

echo "Installing /Applications/ReallyFastLayout.app..."
ditto -x -k "$TMP/ReallyFastLayout.zip" "$TMP/unpack"
rm -rf /Applications/ReallyFastLayout.app
ditto "$TMP/unpack/ReallyFastLayout.app" /Applications/ReallyFastLayout.app
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f /Applications/ReallyFastLayout.app >/dev/null 2>&1 || true

echo "Installed Really Fast Layout ${VERSION} to /Applications/ReallyFastLayout.app!"
echo "Launch with: open -a ReallyFastLayout"
