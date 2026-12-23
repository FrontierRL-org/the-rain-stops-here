#!/bin/sh
# Publish lightweight README copies. Preserve the original art supplied to the model.
set -eu
cd "$(dirname "$0")/.."
command -v magick >/dev/null || { echo 'ImageMagick 7 is required for previews' >&2; exit 1; }
mkdir -p documentation/previews
for source in references/*/*.png; do
    filename=${source##*/}
    plate=${filename%%-*}
    case "$plate" in
        10|11|18|20) width=1680 ;;
        02) width=520 ;;
        *) width=920 ;;
    esac
    magick "$source" -thumbnail "${width}x>" -strip -quality 85 "documentation/previews/$plate.webp"
done
