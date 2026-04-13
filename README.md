# InPosture

Real-time side-view posture tracker. Uses MoveNet Lightning (TFLite) for on-device
pose detection — no internet required after setup.

## Stack

- react-native-vision-camera — live camera feed + frame processor
- react-native-fast-tflite — runs MoveNet Lightning on every frame
- postureLogic.ts — trunk/neck angle math ported from shakyknees_manual.py
- SpineOverlay.tsx — skeleton + spine highlight rendered over camera

## Prerequisites (on the Mac)

- Node.js >= 20 — https://nodejs.org
- Xcode >= 15 with iOS SDK (from Mac App Store)
- CocoaPods: `sudo gem install cocoapods`
- A physical iPhone connected via USB with Developer Mode enabled

## One-time model download

MoveNet Lightning TFLite must be placed at `assets/movenet_lightning.tflite`.

Download it:
```bash
curl -L "https://tfhub.dev/google/lite-model/movenet/singlepose/lightning/tflite/float16/4?lite-format=tflite" \
  -o assets/movenet_lightning.tflite
```

Or manually: go to https://tfhub.dev/google/lite-model/movenet/singlepose/lightning/tflite/float16/4
and download the .tflite file into the assets/ folder.

## Fresh machine setup (on the Mac)

```bash
# 1. Clone/open the repo, then:
npm install

# 2. Download the MoveNet model (one-time)
curl -L "https://storage.googleapis.com/tfhub-lite-models/google/lite-model/movenet/singlepose/lightning/tflite/float16/4.tflite" \
  -o assets/movenet_lightning.tflite

# 3. Generate ios/ folder and install CocoaPods
npx expo prebuild --platform ios
cd ios && pod install && cd ..

# 4. Plug in iPhone, run
npx expo run:ios --device
```

That's it. Xcode will sign with your free Apple ID automatically.

## Project structure

```
App.tsx                  — root: camera + overlay wired together
index.js                 — entry point
assets/
  movenet_lightning.tflite  — MoveNet model (download separately, see above)
src/
  useMoveNet.ts          — TFLite frame processor hook
  postureLogic.ts        — angle math from shakyknees_manual.py
  SpineOverlay.tsx        — overlay component
```

## How it works

1. VisionCamera captures frames at native speed
2. Each frame runs through MoveNet Lightning TFLite → 17 keypoints
3. postureLogic.ts computes trunk angle + neck angle (same math as Python)
4. SpineOverlay draws skeleton + colored spine line + label on screen

## Posture math source

Ported from `InPosture_Baseline_SHAKYKNEES/Python/shakyknees_manual.py`:
- `compute_angles()` → `computePostureAngles()` in postureLogic.ts
- `compute_score()` → `classifyPosture()` in postureLogic.ts
- Thresholds from `draw_hud()` color logic in shakyknees_fixed.py
