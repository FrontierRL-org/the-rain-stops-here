# Third-party notices

The game logic, writing, procedural models, textures, UI, music, effects and film are original to this project. No reference plate, concept image, recording or external font is embedded or redistributed.

## Three.js 0.180.0

Copyright © 2010-2025 three.js authors.

Released under the MIT License. The full license text is included at `site/vendor/three/LICENSE`. Local browser modules are distributed at `site/vendor/three/build/`.

## esbuild 0.25.12

Used only as a local development build tool for `tools/build-single.mjs`. MIT License. Not present in the generated HTML as a runtime service or dependency.

## Playwright / playwright-core 1.66.0

Used only for local clean-profile verification, screenshots, test-kit driving and real-time film capture. Apache License 2.0. Browsers are not downloaded or redistributed by this project; the helpers use the operator’s installed local Chrome.

## Host tools

Google Chrome, FFmpeg, FFprobe, Python 3 and Node.js are invoked locally for verification or optional encoding. Their licenses and installation terms belong to the host environment and are not changed by this project.

## Owner-recorded audio

No Suno recordings or other owner-recorded music are included. The fallback score is synthesized by `site/src/audio/` and `tools/synth_film_audio.py`. If owner recordings are added later, their individual rights and credits must travel with them and remain preview-only until explicitly cleared for export.
