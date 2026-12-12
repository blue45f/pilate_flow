/**
 * 4-Station Split-Frame Group Lesson Pose & Bilateral Symmetry GPU Batch Engine.
 *
 * - Packs up to 4 concurrent group-lesson stations (`4 x 16 = 64` f32 coordinates) into a single
 *   pre-allocated contiguous `Float32Array` scratch buffer (`0` per-frame heap allocations) and
 *   evaluates all stations simultaneously in ONE `@compute @workgroup_size(64)` WebGPU compute pass
 *   (`Math.ceil(count / 64) === 1` workgroup) or single WASM64/WASM32 `pf_pose_analyze_batch_v1` call.
 * - Non-medical notice: produces instructional alignment & symmetry reference cues for Pilates classes
 *   using non-PII apparatus station aliases (`1번 기구` ~ `4번 기구`).
 */

import {
  POSE_FRAME_INPUT_FLOATS,
  POSE_FRAME_OUTPUT_FLOATS,
} from '../wasm/pilatesWasm64Bridge';
import {
  WebGpuPoseCoachingComputeEngine,
  analyzePoseBatchViaWebGpuOrWasm64,
  type DecodedPoseBatchFrameMetrics,
  type PoseComputeAcceleratorBackend,
} from '../gpu/webgpuPoseCoachingCompute';
import {
  POSE_ANALYSIS_HEIGHT,
  POSE_ANALYSIS_WIDTH,
  type EstimatedPoseLandmarks,
  type SyntheticPoseFrameOptions,
} from './onDevicePoseAnalyzer';

export type GroupLayoutCount = 1 | 2 | 4;

export type GroupStationSourceKind =
  | 'live-camera'
  | 'webrtc-remote'
  | 'rehearsal-simulation';

export interface GroupStationSimPreset {
  readonly stationId: string;
  readonly stationLabelKo: string;
  readonly apparatusLabelKo: string;
  readonly poseOptions: Readonly<SyntheticPoseFrameOptions>;
}

export interface GroupStationInput {
  readonly stationId: string;
  readonly stationLabelKo: string;
  readonly apparatusLabelKo: string;
  readonly landmarks: EstimatedPoseLandmarks;
  readonly sourceKind?: GroupStationSourceKind;
}

export interface GroupStationEvaluatedMetrics extends DecodedPoseBatchFrameMetrics {
  readonly stationId: string;
  readonly stationLabelKo: string;
  readonly apparatusLabelKo: string;
  readonly sourceKind: GroupStationSourceKind;
  readonly priorityScore: number;
  readonly isFocusStation: boolean;
  readonly primaryCueKo: string;
}

export interface GroupPoseBatchEvaluation {
  readonly stations: GroupStationEvaluatedMetrics[];
  readonly focusStationId: string | null;
  readonly avgBalanceScore: number;
  readonly maxHipSymmetryDeltaDeg: number;
  readonly groupSymmetrySpreadPt: number;
  readonly workgroupCount: 1 | 0;
  readonly backend: PoseComputeAcceleratorBackend;
  readonly elapsedMs: number;
}

export const MAX_GROUP_STATIONS = 4 as const;

export const DEFAULT_GROUP_STATIONS: readonly GroupStationSimPreset[] = [
  {
    stationId: 'station-1',
    stationLabelKo: '1번 기구',
    apparatusLabelKo: '리포머 스테이션 1',
    poseOptions: { shoulderTiltDeg: 0.4, pelvisTiltDeg: -0.3, midlineShift: 0 },
  },
  {
    stationId: 'station-2',
    stationLabelKo: '2번 기구',
    apparatusLabelKo: '리포머 스테이션 2',
    poseOptions: { shoulderTiltDeg: 7.4, pelvisTiltDeg: 1.2, midlineShift: 0.025 },
  },
  {
    stationId: 'station-3',
    stationLabelKo: '3번 기구',
    apparatusLabelKo: '리포머 스테이션 3',
    poseOptions: { shoulderTiltDeg: -1.1, pelvisTiltDeg: -5.6, midlineShift: -0.065 },
  },
  {
    stationId: 'station-4',
    stationLabelKo: '4번 기구',
    apparatusLabelKo: '리포머 스테이션 4',
    poseOptions: { shoulderTiltDeg: 1.6, pelvisTiltDeg: 1.1, midlineShift: 0.015 },
  },
] as const;

const GROUP_IN_SCRATCH = new Float32Array(MAX_GROUP_STATIONS * POSE_FRAME_INPUT_FLOATS);
const GROUP_OUT_SCRATCH = new Float32Array(MAX_GROUP_STATIONS * POSE_FRAME_OUTPUT_FLOATS);

function buildNonMedicalStationCueKo(
  stationLabelKo: string,
  m: DecodedPoseBatchFrameMetrics,
): string {
  if (Math.abs(m.shoulderTiltDeg) >= 3.2) {
    const sideKo = m.shoulderTiltDeg > 0 ? '오른쪽' : '왼쪽';
    return `${stationLabelKo}: 내쉬는 숨에 ${sideKo} 어깨 긴장을 낮춰 양 쇄골 수평을 맞춰 보세요.`;
  }
  if (Math.abs(m.pelvisTiltDeg) >= 3.0) {
    const sideKo = m.pelvisTiltDeg > 0 ? '오른쪽' : '왼쪽';
    return `${stationLabelKo}: ${sideKo} 골반을 매트 쪽으로 길게 늘려 양 골반 높이를 고르게 유지해 보세요.`;
  }
  if (m.hipSymmetryDeltaDeg >= 4.0) {
    return `${stationLabelKo}: 좌우 고관절 접힘 각도 차이를 줄이며 양다리 지지력을 고르게 나눠 보세요.`;
  }
  if (Math.abs(m.midlineOffsetPct) >= 5.0) {
    const dirKo = m.midlineOffsetPct < 0 ? '왼쪽' : '오른쪽';
    return `${stationLabelKo}: 체중이 ${dirKo}으로 살짝 실렸어요. 배꼽과 흉곽 중심을 중앙선 위로 모아 보세요.`;
  }
  return `${stationLabelKo}: 어깨·골반 수평과 좌우 고관절 대칭이 안정적으로 유지되고 있어요.`;
}

/**
 * Packs 1..4 stations' landmarks (`[head, leftShoulder, rightShoulder, spineMid, leftHip, rightHip, leftKnee, rightKnee]`)
 * into `GROUP_IN_SCRATCH` and executes a SINGLE WebGPU 64-workgroup compute pass (or single WASM64 SIMD batch).
 */
export async function evaluateGroupPoseBatch(params: {
  readonly stations: readonly GroupStationInput[];
  readonly engine?: WebGpuPoseCoachingComputeEngine | null;
  readonly aspectRatio?: number;
}): Promise<GroupPoseBatchEvaluation> {
  const count = Math.min(MAX_GROUP_STATIONS, params.stations.length);
  if (count === 0) {
    return {
      stations: [],
      focusStationId: null,
      avgBalanceScore: 100,
      maxHipSymmetryDeltaDeg: 0,
      groupSymmetrySpreadPt: 0,
      workgroupCount: 0,
      backend: 'js-typedarray',
      elapsedMs: 0,
    };
  }

  for (let i = 0; i < count; i++) {
    const lm = params.stations[i]!.landmarks;
    const b = i * POSE_FRAME_INPUT_FLOATS;
    GROUP_IN_SCRATCH[b] = lm.head.x;
    GROUP_IN_SCRATCH[b + 1] = lm.head.y;
    GROUP_IN_SCRATCH[b + 2] = lm.leftShoulder.x;
    GROUP_IN_SCRATCH[b + 3] = lm.leftShoulder.y;
    GROUP_IN_SCRATCH[b + 4] = lm.rightShoulder.x;
    GROUP_IN_SCRATCH[b + 5] = lm.rightShoulder.y;
    GROUP_IN_SCRATCH[b + 6] = lm.spineMid.x;
    GROUP_IN_SCRATCH[b + 7] = lm.spineMid.y;
    GROUP_IN_SCRATCH[b + 8] = lm.leftHip.x;
    GROUP_IN_SCRATCH[b + 9] = lm.leftHip.y;
    GROUP_IN_SCRATCH[b + 10] = lm.rightHip.x;
    GROUP_IN_SCRATCH[b + 11] = lm.rightHip.y;
    GROUP_IN_SCRATCH[b + 12] = lm.leftKnee.x;
    GROUP_IN_SCRATCH[b + 13] = lm.leftKnee.y;
    GROUP_IN_SCRATCH[b + 14] = lm.rightKnee.x;
    GROUP_IN_SCRATCH[b + 15] = lm.rightKnee.y;
  }

  const batchRes = await analyzePoseBatchViaWebGpuOrWasm64({
    framesIn: GROUP_IN_SCRATCH.subarray(0, count * POSE_FRAME_INPUT_FLOATS),
    frameCount: count,
    aspectRatio: params.aspectRatio ?? POSE_ANALYSIS_WIDTH / POSE_ANALYSIS_HEIGHT,
    engine: params.engine,
    outMetrics: GROUP_OUT_SCRATCH,
  });

  let sumBalance = 0;
  let minBalance = 100;
  let maxBalance = 0;
  let maxHipDelta = 0;
  let topPriority = -1;
  let focusStationId: string | null = null;

  const prelim = batchRes.decoded.map((m, idx) => {
    const meta = params.stations[idx]!;
    const priorityScore =
      Math.round(
        ((100 - m.balanceScore) * 1.15 +
          m.hipSymmetryDeltaDeg * 1.8 +
          m.kneeSymmetryTiltDeg * 0.8) *
          10,
      ) / 10;

    sumBalance += m.balanceScore;
    if (m.balanceScore < minBalance) minBalance = m.balanceScore;
    if (m.balanceScore > maxBalance) maxBalance = m.balanceScore;
    if (m.hipSymmetryDeltaDeg > maxHipDelta) maxHipDelta = m.hipSymmetryDeltaDeg;

    if (priorityScore > topPriority && (m.balanceScore < 90 || m.hipSymmetryDeltaDeg >= 3.0)) {
      topPriority = priorityScore;
      focusStationId = meta.stationId;
    }

    return {
      ...m,
      stationId: meta.stationId,
      stationLabelKo: meta.stationLabelKo,
      apparatusLabelKo: meta.apparatusLabelKo,
      sourceKind: meta.sourceKind ?? 'rehearsal-simulation',
      priorityScore,
      primaryCueKo: buildNonMedicalStationCueKo(meta.stationLabelKo, m),
    };
  });

  const stations: GroupStationEvaluatedMetrics[] = prelim.map((item) => ({
    ...item,
    isFocusStation: item.stationId === focusStationId,
  }));

  return {
    stations,
    focusStationId,
    avgBalanceScore: Math.round(sumBalance / count),
    maxHipSymmetryDeltaDeg: Math.round(maxHipDelta * 10) / 10,
    groupSymmetrySpreadPt: Math.max(0, maxBalance - minBalance),
    workgroupCount: 1,
    backend: batchRes.backend,
    elapsedMs: batchRes.elapsedMs,
  };
}
