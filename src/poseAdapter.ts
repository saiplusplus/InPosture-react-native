/**
 * poseAdapter.ts
 *
 * MediaPipe compatibility verdict: C (not directly usable — see below)
 *
 * WHY THE PYTHON SETUP CANNOT RUN HERE:
 * - The Python files use `mediapipe` (Google's Python SDK) + OpenCV.
 *   These are desktop-only libraries with no React Native equivalent.
 * - The Python model files (.task, .tflite) cannot be loaded directly
 *   in a JS/RN runtime — they require the MediaPipe Python or C++ runtime.
 *
 * WHAT IS REUSABLE:
 * - All angle math in postureLogic.ts (trunk, neck, scoring, thresholds).
 *   This is pure geometry — fully ported and working.
 * - The landmark index mapping (KP constants).
 * - The classification thresholds from shakyknees_fixed.py.
 *
 * WHAT NEEDS REPLACEMENT:
 * - The pose detection itself. Options ranked by feasibility:
 *
 *   1. [RECOMMENDED] react-native-webview + @mediapipe/pose JS (CDN)
 *      - Runs MediaPipe Pose in a WebView's WebGL context
 *      - Camera snapshots sent as base64 JPEG via postMessage
 *      - Returns 33 normalized landmarks
 *      - REQUIRES: custom dev build (react-native-webview is native)
 *      - Status: wired below, needs dev build to activate
 *
 *   2. @tensorflow-models/pose-detection (MoveNet) via tfjs-react-native
 *      - Pure JS inference, 17-point COCO keypoints
 *      - Slower than MediaPipe but no WebView needed
 *      - REQUIRES: @tensorflow/tfjs-react-native + expo-gl (native)
 *      - Status: not wired, needs dev build
 *
 *   3. @thinksys/react-native-mediapipe
 *      - Native bridge to MediaPipe on-device
 *      - Best performance, uses device camera directly
 *      - REQUIRES: custom dev build + paid Apple Developer account for iOS
 *      - Status: not wired, future milestone
 *
 * HOW TO ACTIVATE OPTION 1 (WebView + MediaPipe JS):
 *   1. Complete EAS dev build (react-native-webview is already in package.json)
 *   2. Import usePoseDetection from this file in App.tsx
 *   3. Pass keypoints to SpineOverlay and postureLogic
 */

import { Keypoint } from './postureLogic';

export interface PoseResult {
  keypoints: Keypoint[];
  rawLandmarks?: unknown;
}

/**
 * Placeholder hook — returns null until a pose engine is wired in.
 * Replace the body of this hook with your chosen option above.
 */
export function usePoseDetection(): {
  keypoints: Keypoint[] | null;
  isReady: boolean;
  error: string | null;
} {
  // TODO: wire in WebView-based MediaPipe or TFLite MoveNet here
  return {
    keypoints: null,
    isReady: false,
    error: 'Pose engine not yet wired — see poseAdapter.ts',
  };
}

/**
 * Converts MediaPipe 33-point landmarks (from @mediapipe/pose JS)
 * to the 17-point subset used by postureLogic.ts.
 *
 * MediaPipe landmark indices → COCO 17-point mapping:
 * MediaPipe uses indices 0-32. We only need the ones in KP (postureLogic.ts).
 * MediaPipe nose=0, left_eye=2, right_eye=5, left_ear=7, right_ear=8,
 * left_shoulder=11, right_shoulder=12, left_hip=23, right_hip=24,
 * left_knee=25, right_knee=26, left_ankle=27, right_ankle=28
 */
export function mediapipeToKeypoints(landmarks: Array<{x: number; y: number; visibility?: number}>): Keypoint[] {
  // Map MediaPipe 33-point indices to COCO 17-point layout used by postureLogic
  const MP_TO_COCO: Record<number, number> = {
    0: 0,   // nose
    2: 1,   // left_eye
    5: 2,   // right_eye
    7: 3,   // left_ear
    8: 4,   // right_ear
    11: 5,  // left_shoulder
    12: 6,  // right_shoulder
    13: 7,  // left_elbow
    14: 8,  // right_elbow
    15: 9,  // left_wrist
    16: 10, // right_wrist
    23: 11, // left_hip
    24: 12, // right_hip
    25: 13, // left_knee
    26: 14, // right_knee
    27: 15, // left_ankle
    28: 16, // right_ankle
  };

  const out: Keypoint[] = new Array(17).fill({ x: 0, y: 0, score: 0 });
  for (const [mpIdx, cocoIdx] of Object.entries(MP_TO_COCO)) {
    const lm = landmarks[Number(mpIdx)];
    if (lm) {
      out[cocoIdx] = { x: lm.x, y: lm.y, score: lm.visibility ?? 0 };
    }
  }
  return out;
}
