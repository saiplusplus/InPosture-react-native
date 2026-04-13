/**
 * InPosture — main screen
 * Camera (VisionCamera) → MoveNet TFLite → postureLogic → SpineOverlay
 */
import React, { useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Camera, useCameraDevice, useCameraPermission } from 'react-native-vision-camera';
import { useMoveNet } from './src/useMoveNet';
import { computePostureAngles, classifyPosture } from './src/postureLogic';
import SpineOverlay from './src/SpineOverlay';

const { width: W, height: H } = Dimensions.get('window');

export default function App() {
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('back');
  const { frameProcessor, keypoints, isReady } = useMoveNet();

  // Run posture math on latest keypoints
  const postureResult = useMemo(() => {
    if (!keypoints) return null;
    const angles = computePostureAngles(keypoints);
    if (!angles) return null;
    return classifyPosture(angles);
  }, [keypoints]);

  const label = postureResult?.label ?? (isReady ? 'Turn sideways' : 'Loading model...');
  const color = postureResult?.color ?? '#FFFFFF';

  if (!hasPermission) {
    return (
      <View style={[s.container, s.center]}>
        <Text style={s.msg}>Camera permission is required.</Text>
        <TouchableOpacity style={s.btn} onPress={requestPermission}>
          <Text style={s.btnTxt}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={[s.container, s.center]}>
        <Text style={s.msg}>No camera found.</Text>
      </View>
    );
  }

  return (
    <View style={s.container}>
      {/* Live camera feed */}
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={true}
        frameProcessor={frameProcessor}
        pixelFormat="rgb"
      />

      {/* Skeleton + posture overlay */}
      <SpineOverlay
        width={W}
        height={H}
        keypoints={keypoints}
        postureLabel={label}
        postureColor={color}
        debugInfo={postureResult ? {
          trunk: postureResult.trunk,
          neck: postureResult.neck,
          score: postureResult.score,
        } : null}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  center: { justifyContent: 'center', alignItems: 'center', gap: 16 },
  msg: { color: '#fff', fontSize: 16, textAlign: 'center', paddingHorizontal: 32 },
  btn: { backgroundColor: '#00C853', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  btnTxt: { color: '#000', fontWeight: '700', fontSize: 15 },
});
