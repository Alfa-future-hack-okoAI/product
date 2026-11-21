#!/usr/bin/env bash
set -euo pipefail

script="$(cd "$(dirname "$0")" && pwd)/up.ps1"
if command -v cygpath >/dev/null 2>&1; then
  script="$(cygpath -w "$script")"
fi
exec pwsh -NoProfile -File "$script" "$@"
