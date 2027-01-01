# Third-party files

The code in `index.html` and `coach.js` is MIT licensed (see `LICENSE`).

These files are redistributed unmodified from Google's MediaPipe and are licensed under Apache License 2.0:

- `vendor/vision_bundle.js`, `vendor/vision_wasm_internal.js`, `vendor/vision_wasm_internal.wasm`: from the npm package `@mediapipe/tasks-vision` 0.10.14 (`vision_bundle.js` is that package's `vision_bundle.mjs`, renamed).
- `model/pose_landmarker_lite.bin`: the MediaPipe Pose Landmarker "lite" model (`pose_landmarker_lite.task`, float16, version 1), renamed.

Apache License 2.0: https://www.apache.org/licenses/LICENSE-2.0
MediaPipe: https://github.com/google-ai-edge/mediapipe

## Coach voice

The recordings in `voice/` are computer generated with Kokoro-82M (voices `af_heart` and `hf_alpha`), a text-to-speech model released under Apache License 2.0: https://huggingface.co/hexgrad/Kokoro-82M

## Logos

The Moveboard and Wityliti logos in `assets/` are trademarks of their owners. They are shown to credit the sponsor and the builder and are not covered by the MIT licence.
