#!/bin/bash
set -e

# Specify the base URL
BASE_URL=${1:-"http://localhost:1313"}

echo "Using base URL: $BASE_URL"

# Version configuration - modify these arrays to specify versions to build
# MAIN_VERSION format: "ref:display_name:source_dir"
# VERSIONS format: "ref:display_name:source_dir" where source_dir is either "docs" or "exampleSite"
# Each ref is built with the Hugo version pinned in its own netlify.toml.
MAIN_VERSION="$(git tag --list "v[0-9]*" --sort=-v:refname | head -n 1):latest:docs"
VERSIONS=(
  "main:latest:docs" # latest version always builds from main
  "v0.12.3:v0.12:docs"
  "v0.11.3:v0.11:docs"
  "v0.10.3:v0.10:exampleSite"
)

# Downloaded Hugo binaries are kept here, one directory per version
HUGO_CACHE="${HUGO_CACHE:-$PWD/.cache/hugo}"

# Prints the path of a Hugo binary matching the version pinned in the given ref's netlify.toml
hugo_for() {
  local ref="$1" version arch asset dir
  version=$(git show "$ref:netlify.toml" | sed -n 's/^HUGO_VERSION = "\(.*\)"/\1/p')
  if [ -z "$version" ]; then
    echo "No HUGO_VERSION found in $ref:netlify.toml" >&2
    return 1
  fi

  # Hugo publishes tarballs only for Linux; elsewhere use the Hugo on PATH
  if [ "$(uname -s)" != "Linux" ]; then
    if ! hugo version 2> /dev/null | grep -qF "hugo v${version}-"; then
      echo "Warning: $ref expects Hugo $version, using: $(hugo version 2> /dev/null || echo "none")" >&2
    fi
    echo hugo
    return
  fi

  dir="$HUGO_CACHE/$version"
  if [ ! -x "$dir/hugo" ]; then
    case "$(uname -m)" in
      x86_64) arch=amd64 ;;
      aarch64 | arm64) arch=arm64 ;;
      *)
        echo "Unsupported architecture: $(uname -m)" >&2
        return 1
        ;;
    esac
    # Hugo has a single edition from 0.170.0; earlier versions need the extended one
    asset=hugo
    if [ "$(echo "$version" | cut -d. -f2)" -lt 170 ]; then
      asset=hugo_extended
    fi
    echo "Downloading Hugo $version" >&2
    mkdir -p "$dir"
    curl -fsSL "https://github.com/gohugoio/hugo/releases/download/v${version}/${asset}_${version}_linux-${arch}.tar.gz" |
      tar -xz -C "$dir" hugo
  fi
  echo "$dir/hugo"
}

# Parse main version
IFS=':' read -r MAIN_REF MAIN_NAME MAIN_DIR <<< "$MAIN_VERSION"

# Ensure clean public directory
rm -rf public
mkdir -p public
mkdir -p public/versions

# Checkout and build main site
HUGO=$(hugo_for "$MAIN_REF")
git checkout $MAIN_REF
GIT_HASH=$(git rev-parse --short HEAD)
echo "Building main site from $MAIN_REF (commit: $GIT_HASH) with $("$HUGO" version)"
"$HUGO" \
  --minify \
  --themesDir=../.. --source=$MAIN_DIR \
  --baseURL "$BASE_URL/" \
  --destination=../public

# Build all versions
for VERSION in "${VERSIONS[@]}"; do
  IFS=':' read -r REF NAME DIR <<< "$VERSION"

  HUGO=$(hugo_for "$REF")
  git checkout $REF
  GIT_HASH=$(git rev-parse --short HEAD)
  echo "Building version $NAME from $REF (commit: $GIT_HASH) with $("$HUGO" version)"

  mkdir -p "public/versions/$NAME"
  "$HUGO" \
    --minify \
    --themesDir=../.. --source=$DIR \
    --baseURL "$BASE_URL/versions/$NAME/" \
    --destination="../public/versions/$NAME"
done

# Return to main branch
git checkout main

echo "Build completed"
