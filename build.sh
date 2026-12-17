#!/bin/bash
set -e

# Specify the base URL
BASE_URL=${1:-"http://localhost:1313"}

echo "Using base URL: $BASE_URL"

# Hugo versions
HUGO_CURRENT="0.172.3"
HUGO_LEGACY="0.161.1" # the v0.10 and v0.11 docs use APIs that newer Hugo versions removed

# Version configuration - modify these arrays to specify versions to build
# MAIN_VERSION format: "ref:display_name:source_dir:hugo_version"
# VERSIONS format: "ref:display_name:source_dir:hugo_version" where source_dir is either "docs" or "exampleSite"
MAIN_VERSION="$(git tag --list "v[0-9]*" --sort=-v:refname | head -n 1):latest:docs:$HUGO_CURRENT"
VERSIONS=(
  "main:latest:docs:$HUGO_CURRENT" # latest version always builds from main
  "v0.12.3:v0.12:docs:$HUGO_CURRENT"
  "v0.11.3:v0.11:docs:$HUGO_LEGACY"
  "v0.10.3:v0.10:exampleSite:$HUGO_LEGACY"
)

# Keep a copy of the Hugo installer, since older refs checked out below don't have it
SETUP_HUGO="$(mktemp)"
cp .github/scripts/setup-hugo.sh "$SETUP_HUGO"

# Make sure the given Hugo version is the one on PATH
use_hugo() {
  local version="$1"
  if command -v hugo > /dev/null && hugo version | grep -qF "hugo v${version}-"; then
    return
  fi
  if [ -n "${GITHUB_ACTIONS:-}" ]; then
    echo "Installing Hugo $version"
    bash "$SETUP_HUGO" "$version"
  else
    echo "Warning: Hugo $version is expected here, found: $(hugo version 2> /dev/null || echo "none")" >&2
  fi
}

# Parse main version
IFS=':' read -r MAIN_REF MAIN_NAME MAIN_DIR MAIN_HUGO <<< "$MAIN_VERSION"

# Ensure clean public directory
rm -rf public
mkdir -p public
mkdir -p public/versions

# Checkout and build main site
git checkout $MAIN_REF
GIT_HASH=$(git rev-parse --short HEAD)
echo "Building main site from $MAIN_REF (commit: $GIT_HASH)"
use_hugo "$MAIN_HUGO"
hugo \
  --minify \
  --themesDir=../.. --source=$MAIN_DIR \
  --baseURL "$BASE_URL/" \
  --destination=../public

# Build all versions
for VERSION in "${VERSIONS[@]}"; do
  IFS=':' read -r REF NAME DIR HUGO <<< "$VERSION"

  git checkout $REF
  GIT_HASH=$(git rev-parse --short HEAD)
  echo "Building version $NAME from $REF (commit: $GIT_HASH)"

  mkdir -p "public/versions/$NAME"
  use_hugo "$HUGO"
  hugo \
    --minify \
    --themesDir=../.. --source=$DIR \
    --baseURL "$BASE_URL/versions/$NAME/" \
    --destination="../public/versions/$NAME"
done

# Return to main branch
git checkout main

echo "Build completed"
