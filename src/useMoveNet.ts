/**
 * useMoveNet.ts
 *
 * Runs MoveNet Lightning TFLite on every camera frame.
 * Uses react-native-fast-tflite + react-native-vision-camera frame processor.
 *
 * MoveNet Lightning output: [1, 1, 17, 3] → flat [y, x, score] * 17
 * All values normalized 0..1.
 *
 * iOS + Android: identical code path, both supported by fast-tflite.
 */
import { useState, useCallback } from "react";
import { useTensorflowModel } from "react-native-fast-tflite";
import { useFrameProcessor } from "react-native-vision-camera";
import { useRunOnJS } from "react-native-worklets-core";
import { Keypoint } from "./postureLogic";

export function useMoveNet() {
  // require() with a static path so Metro bundles the .tflite as an asset
  const model = useTensorflowModel(
    require("../assets/movenet_lightning.tflite"),
  );

  const [keypoints, setKeypoints] = useState<Keypoint[] | null>(null);

  const updateKeypoints = useCallback((raw: number[]) => {
    if (raw.length < 51) return; // 17 keypoints * 3 values
    const kps: Keypoint[] = [];
    for (let i = 0; i < 17; i++) {
      const base = i * 3;
      kps.push({
        y: raw[base], // MoveNet outputs y first
        x: raw[base + 1],
        score: raw[base + 2],
      });
    }
    setKeypoints(kps);
  }, []);
  const updateKeypointsOnJS = useRunOnJS(updateKeypoints, [updateKeypoints]);

  const frameProcessor = useFrameProcessor(
    (frame) => {
      "worklet";
      if (model.state !== "loaded" || !model.model) return;

      try {
        const outputs = model.model.runSync([frame]);
        if (!outputs?.[0]) return;
        const raw = Array.from(outputs[0] as Float32Array);
        updateKeypointsOnJS(raw);
      } catch {
        // skip bad frames silently
      }
    },
    [model, updateKeypointsOnJS],
  );

  return {
    frameProcessor,
    keypoints,
    isReady: model.state === "loaded",
  };
}
