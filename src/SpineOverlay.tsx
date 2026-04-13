/**
 * SpineOverlay — renders skeleton + spine highlight + posture label
 * over the camera feed using plain React Native Views.
 * No Skia, no SVG, works in any RN build.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { KP, Keypoint } from './postureLogic';

// ── Overlay config — tweak these to reposition/resize ──────────────────────
const MIN_CONF    = 0.25;
const DOT_R       = 6;
const BONE_W      = 2;
const SPINE_W     = 5;
// ───────────────────────────────────────────────────────────────────────────

interface Props {
  width: number;
  height: number;
  keypoints: Keypoint[] | null;
  postureLabel: string;
  postureColor: string;
  debugInfo?: { trunk: number; neck: number; score: number } | null;
}

const CONNECTIONS: [number, number][] = [
  [KP.left_ear,      KP.left_shoulder],
  [KP.right_ear,     KP.right_shoulder],
  [KP.left_shoulder, KP.right_shoulder],
  [KP.left_shoulder, KP.left_hip],
  [KP.right_shoulder,KP.right_hip],
  [KP.left_hip,      KP.right_hip],
  [KP.left_hip,      KP.left_knee],
  [KP.right_hip,     KP.right_knee],
  [KP.left_knee,     KP.left_ankle],
  [KP.right_knee,    KP.right_ankle],
];

// Side-view spine chain: ear → shoulder → hip
const SPINE_CHAIN = [KP.left_ear, KP.left_shoulder, KP.left_hip];

const DOT_KPS = [
  KP.nose, KP.left_ear, KP.right_ear,
  KP.left_shoulder, KP.right_shoulder,
  KP.left_hip, KP.right_hip,
  KP.left_knee, KP.right_knee,
];

function Bone({ x1, y1, x2, y2, color, w }: {
  x1: number; y1: number; x2: number; y2: number; color: string; w: number;
}) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy);
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);
  // RN doesn't support transformOrigin — rotate around center, then translate
  // We position the view at the midpoint and rotate around its center
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  return (
    <View style={{
      position: 'absolute',
      left: cx - len / 2,
      top: cy - w / 2,
      width: len,
      height: w,
      backgroundColor: color,
      borderRadius: w / 2,
      transform: [{ rotate: `${angle}deg` }],
    }} />
  );
}

export default function SpineOverlay({ width, height, keypoints, postureLabel, postureColor, debugInfo }: Props) {
  const ok  = (i: number) => !!keypoints?.[i] && (keypoints[i].score ?? 1) >= MIN_CONF;
  const sx  = (i: number) => keypoints![i].x * width;
  const sy  = (i: number) => keypoints![i].y * height;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">

      {/* Skeleton bones */}
      {keypoints && CONNECTIONS.map(([a, b], i) => {
        if (!ok(a) || !ok(b)) return null;
        return <Bone key={`b${i}`} x1={sx(a)} y1={sy(a)} x2={sx(b)} y2={sy(b)}
                     color={`rgba(255,255,255,0.55)`} w={BONE_W} />;
      })}

      {/* Spine highlight */}
      {keypoints && SPINE_CHAIN.map((idx, i) => {
        if (i === SPINE_CHAIN.length - 1) return null;
        const next = SPINE_CHAIN[i + 1];
        if (!ok(idx) || !ok(next)) return null;
        return <Bone key={`sp${i}`} x1={sx(idx)} y1={sy(idx)} x2={sx(next)} y2={sy(next)}
                     color={postureColor} w={SPINE_W} />;
      })}

      {/* Keypoint dots */}
      {keypoints && DOT_KPS.map(idx => {
        if (!ok(idx)) return null;
        return (
          <View key={`d${idx}`} style={{
            position: 'absolute',
            left: sx(idx) - DOT_R, top: sy(idx) - DOT_R,
            width: DOT_R * 2, height: DOT_R * 2,
            borderRadius: DOT_R, backgroundColor: postureColor,
          }} />
        );
      })}

      {/* Posture label */}
      <View style={s.labelRow}>
        <Text style={[s.label, { color: postureColor }]}>{postureLabel}</Text>
      </View>

      {/* Debug panel */}
      {debugInfo && (
        <View style={s.debug}>
          <Text style={s.debugTxt}>trunk  {debugInfo.trunk.toFixed(1)}°</Text>
          <Text style={s.debugTxt}>neck   {debugInfo.neck.toFixed(1)}°</Text>
          <Text style={s.debugTxt}>score  {Math.round(debugInfo.score)}/100</Text>
        </View>
      )}

      <View style={s.hint}>
        <Text style={s.hintTxt}>📐 Turn sideways for best results</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  labelRow: { position: 'absolute', top: 64, left: 0, right: 0, alignItems: 'center' },
  label: {
    fontSize: 28, fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.9)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6,
  },
  debug: {
    position: 'absolute', bottom: 110, left: 16,
    backgroundColor: 'rgba(0,0,0,0.7)', borderRadius: 8, padding: 10, gap: 3,
  },
  debugTxt: { color: '#00FF88', fontSize: 13, fontFamily: 'monospace' },
  hint: { position: 'absolute', bottom: 60, left: 0, right: 0, alignItems: 'center' },
  hintTxt: { color: 'rgba(255,255,255,0.55)', fontSize: 13 },
});
