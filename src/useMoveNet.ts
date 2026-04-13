/**
 * useMoveNet.ts
 *
 * Runs MoveNet Lightning TFLite model on camera frames via react-native-fast-tflite.
 * Returns a frame processor plugin + latest keypoints state.
 *
 * MoveNet Lightning output shape: [1, 1, 17, 3]
 * Each keypoint: [y, x, score] — all normalized 0..1
 */
import { useState, useCallback } from 'react';
import { useTensorflowModel } from 'react-native-fast-tflite';
import { useFrameProcessor } from 'react-native-vision-camera';
import { runOnJS } from 'react-native-worklets-core';
import { Keypoint } from './postureLogic';

// Model is bundled in assets/movenet_lightning.tflite
// Download instructions in README.md
const MODEL_PATH = require('../assets/movenet_lightning.tflite');

export function useMoveNet() {
  const model = useTensorflowModel(MODEL_PATH);
  const [keypoints, setKeypoints] = useState<Keypoint[] | null>(null);

  const updateKeypoints = useCallback((raw: number[]) => {
    // MoveNet output: flat array of 17 * 3 = 51 values [y, x, score, y, x, score, ...]
    const kps: Keypoint[] = [];
    for (let i = 0; i < 17; i++) {
      const base = i * 3;
      kps.push({
        y: raw[base],
        x: raw[base + 1],
        score: raw[base + 2],
      });
    }
    setKeypoints(kps);
  }, []);

  const frameProcessor = useFrameProcessor((frame) => {
    'worklet';
    if (model.state !== 'loaded' || !model.model) return;

    // Run inference — input is the raw camera frame
    const outputs = model.model.runSync([frame]);
    if (!outputs || !outputs[0]) return;

    // Flatten output tensor to number array
    const raw = Array.from(outputs[0] as Float32Array);
    runOnJS(updateKeypoints)(raw);
  }, [model, updateKeypoints]);

  return {
    frameProcessor,
    keypoints,
    isReady: model.state === 'loaded',
  };
}
