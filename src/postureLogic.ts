/**
 * Posture angle math ported directly from shakyknees_manual.py / shakyknees_fixed.py
 * All geometry is scale-invariant — uses normalized 0..1 coordinates.
 */

export interface Keypoint {
  x: number;
  y: number;
  score?: number;
}

// MoveNet Lightning 17-point COCO keypoint indices
export const KP = {
  nose: 0,
  left_eye: 1,
  right_eye: 2,
  left_ear: 3,
  right_ear: 4,
  left_shoulder: 5,
  right_shoulder: 6,
  left_elbow: 7,
  right_elbow: 8,
  left_wrist: 9,
  right_wrist: 10,
  left_hip: 11,
  right_hip: 12,
  left_knee: 13,
  right_knee: 14,
  left_ankle: 15,
  right_ankle: 16,
};

interface Vec2 { x: number; y: number }

function norm(v: Vec2): Vec2 {
  const n = Math.sqrt(v.x * v.x + v.y * v.y);
  return n < 1e-6 ? { x: 0, y: 0 } : { x: v.x / n, y: v.y / n };
}

function dot(a: Vec2, b: Vec2) { return a.x * b.x + a.y * b.y; }
function cross(a: Vec2, b: Vec2) { return a.x * b.y - a.y * b.x; }
function sub(a: Vec2, b: Vec2): Vec2 { return { x: a.x - b.x, y: a.y - b.y }; }
function mid(a: Keypoint, b: Keypoint): Vec2 { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }

/** Signed angle in degrees between two 2D vectors — ported from signed_angle_2D() */
function signedAngle(a: Vec2, b: Vec2): number {
  const na = norm(a), nb = norm(b);
  const d = Math.max(-1, Math.min(1, dot(na, nb)));
  const ang = (Math.acos(d) * 180) / Math.PI;
  return cross(na, nb) < 0 ? -ang : ang;
}

export interface PostureAngles {
  trunk: number;   // degrees from vertical; 0 = upright
  neck: number;    // forward head angle relative to torso
  score: number;   // 0–100
}

export interface PostureResult extends PostureAngles {
  label: 'Good' | 'Mild forward head' | 'Slouch detected';
  color: string;
}

const MIN_CONF = 0.25;

/**
 * Compute trunk + neck angles from 17 keypoints.
 * Direct port of compute_angles() from shakyknees_manual.py.
 */
export function computePostureAngles(kps: Keypoint[]): PostureAngles | null {
  const need = [KP.left_shoulder, KP.right_shoulder, KP.left_hip, KP.right_hip,
                KP.left_ear, KP.right_ear, KP.left_eye, KP.right_eye];
  for (const i of need) {
    if (!kps[i] || (kps[i].score ?? 1) < MIN_CONF) return null;
  }

  const shoulderMid = mid(kps[KP.left_shoulder], kps[KP.right_shoulder]);
  const hipMid      = mid(kps[KP.left_hip],      kps[KP.right_hip]);
  const earMid      = mid(kps[KP.left_ear],       kps[KP.right_ear]);
  const eyeMid      = mid(kps[KP.left_eye],       kps[KP.right_eye]);

  const verticalUp: Vec2 = { x: 0, y: -1 };

  // Trunk: shoulder → hip vs vertical (ported directly)
  const trunkVec = norm(sub(shoulderMid, hipMid));
  const trunk = -signedAngle(trunkVec, verticalUp);

  // Neck: eye → ear vs torso-forward vector (ported directly)
  const torsoFwd: Vec2 = { x: -trunkVec.y, y: trunkVec.x };
  const neckVec = norm(sub(eyeMid, earMid));
  const neck = -signedAngle(neckVec, torsoFwd);

  // Score ported from compute_score() in shakyknees_manual.py
  let score = 100;
  score -= Math.abs(trunk) * 0.8;
  score -= Math.abs(neck) * 0.6;
  score = Math.max(0, Math.min(100, score));

  return { trunk, neck, score };
}

/** Classify into label + color using thresholds from shakyknees_fixed.py HUD */
export function classifyPosture(a: PostureAngles): PostureResult {
  const trunkBad = Math.abs(a.trunk) >= 15;
  const neckBad  = a.neck >= 15 || a.neck < -10;

  if (!trunkBad && !neckBad) {
    return { ...a, label: 'Good',              color: '#00C853' };
  } else if (neckBad && !trunkBad) {
    return { ...a, label: 'Mild forward head', color: '#FFD600' };
  } else {
    return { ...a, label: 'Slouch detected',   color: '#FF1744' };
  }
}
