#!/usr/bin/env bash
# Installs Hugo from its GitHub release on a GitHub Actions runner.
# Usage: setup-hugo.sh <version>, for example: setup-hugo.sh 0.172.2
set -euo pipefail

version="${1:?usage: setup-hugo.sh <version>}"

# Hugo has a single edition from 0.170.0; earlier versions need the extended one.
minor="${version#*.}"
minor="${minor%%.*}"
asset="hugo"
if [ "$minor" -lt 170 ]; then
  asset="hugo_extended"
fi

base="https://github.com/gohugoio/hugo/releases/download/v${version}/${asset}_${version}"

case "$RUNNER_OS" in
  Linux)
    curl -fsSL -o "$RUNNER_TEMP/hugo.deb" "${base}_linux-amd64.deb"
    sudo dpkg -i "$RUNNER_TEMP/hugo.deb"
    ;;
  macOS)
    curl -fsSL -o "$RUNNER_TEMP/hugo.pkg" "${base}_darwin-universal.pkg"
    sudo installer -pkg "$RUNNER_TEMP/hugo.pkg" -target /
    ;;
  Windows)
    curl -fsSL -o "$RUNNER_TEMP/hugo.zip" "${base}_windows-amd64.zip"
    7z x -y -o"$RUNNER_TEMP/hugo" "$RUNNER_TEMP/hugo.zip" > /dev/null
    echo "$RUNNER_TEMP/hugo" >> "$GITHUB_PATH"
    ;;
  *)
    echo "Unsupported runner OS: $RUNNER_OS" >&2
    exit 1
    ;;
esac
