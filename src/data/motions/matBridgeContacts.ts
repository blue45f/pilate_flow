import type { Vec3 } from '../universal3dExerciseRigs';
import { MAT_TOP } from '../../features/motionEvidenceReview/kinematics/ground';
import {
  ease,
  end,
  pose,
  spine,
  symmetric,
  rad,
  type Pose,
} from '../../features/motionEvidenceReview/kinematics/pose';
import type { LessonTrack } from './lessonContacts';

type Footing = 'roller' | 'band' | 'ball' | 'slider';
type Option = 'prep' | 'hold' | 'loopband';
const instruction: Record<Footing, string> = {
  roller: '골반 높이를 유지하며 양발로 롤러 짧게 밀기',
  band: '두 발을 나란히 두고 무릎을 바깥으로 두 번 밀기',
  ball: '골반을 든 채 두 뒤꿈치로 짐볼 당기기',
  slider: '골반을 수평으로 두고 두 뒤꿈치를 멀리 밀기',
};
function bridge(footing: Footing, option?: Option): LessonTrack {
  const prep = option === 'prep',
    hold = option === 'hold';
  const band = option === 'loopband' || footing === 'band';
  const ball = footing === 'ball';
  const draw = (t: number, back: boolean): Pose => {
    // A preparation turns at .65 in the player. Give it its own lower
    // bridge and shorter stroke. Complete both band pulses before lowering.
    const q = prep ? Math.min(1, t / 0.65) : t;
    const lift = ease(q, 0, back ? 0.72 : 0.4);
    const height = (prep ? 0.115 : ball ? 0.203 : 0.178) * lift;
    const outward = ease(q, 0.4, hold ? 0.71 : 1);
    const pull = hold ? ease(q, 0.71, 1) : 0;
    const slide = hold && back ? 0 : (prep ? 0.52 : 1) * (outward - pull);
    const spread = back
      ? ease(q, 0.72, 1)
      : Math.sin(1.5 * Math.PI * Math.max(0, (q - 0.4) / 0.6)) ** 2;
    const pelvis: Vec3 = [-0.018 - 0.049 * lift * (prep ? 0.42 : 1), 0, 0.145 + height];
    const torso = spine(
      pelvis,
      [-0.442, 0, 0.143],
      [-height / 0.38, 0, 1],
      [(pelvis[0] - 0.442) / 2, 0, 0.15 + height * 0.39],
    );
    const arms = symmetric(
      end([-0.014, 0.317, MAT_TOP + 0.04], [0, 1, -0.227 - 0.173 * height], [1, 0.22, -0.15]),
    );
    const support = (
      x: number,
      y: number,
      z: number,
      pole: number,
      toe: Vec3,
      props: Pick<Pose, 'traceJoint' | 'rollerCenter' | 'fitnessBallCenter' | 'sliderCenters'> = {},
    ): Pose => ({
      ...pose(
        instruction[footing],
        footing === 'band' ? 'pelvis' : 'rFoot',
        ['glutes', 'core', 'back'],
        torso,
        symmetric(end([x, y, z], [0, pole, 1], toe)),
        arms,
      ),
      ...(band ? { propPlacement: 'thighs' } : {}),
      ...props,
    });
    switch (footing) {
      case 'roller': {
        const x = 0.425 + 0.162 * slide;
        return support(x - 0.071, 0.118, 0.2335, 0.058, [1, 0, 0.15], {
          rollerCenter: [x, 0, 0.113],
        });
      }
      case 'band':
        return support(
          0.326,
          0.119,
          0.084,
          0.042 + (prep ? 0.11 : 0.19) * spread,
          [1, 0.04, -0.17],
          { traceJoint: 'rKnee' },
        );
      case 'ball': {
        const x = 0.61 - 0.204 * slide;
        // Start tangent to the calves, then roll onto the heels as the
        // knees flex. ACE Stability Ball Hamstring Curl (59).
        const z =
          0.5707 - 0.0078 * (1 - lift) + 0.0091 * slide - 0.00165 * Math.sin(Math.PI * slide) ** 2;
        return support(x, 0.098, z, 0.02, [0.16 + 0.32 * slide, 0, 1], {
          fitnessBallCenter: [x + 0.066 + 0.03 * (1 - lift), 0, 0.301],
        });
      }
      case 'slider': {
        const x = 0.342 + 0.22 * slide,
          y = 0.127;
        // The toe lift changes the distance from the ankle to the heel.
        const angle = rad(20 + 23 * slide);
        const z = 0.1427 - 0.0033 * slide + 0.00086 * Math.sin(Math.PI * slide) ** 2;
        return support(x, y, z, 0.04, [Math.cos(angle), 0, Math.sin(angle)], {
          sliderCenters: [
            [x - 0.02, -y, 0.052],
            [x - 0.02, y, 0.052],
          ],
        });
      }
    }
  };
  return { draw, alternateReturn: footing === 'band' || hold };
}

export const matBridgeTracks = {
  'world-mat-roller-bridge-rollout': bridge('roller'),
  'world-mat-roller-bridge-rollout--var-loopband': bridge('roller', 'loopband'),
  'world-mat-roller-bridge-rollout--var-prep': bridge('roller', 'prep'),
  'world-mat-loopband-glute-bridge-abduction': bridge('band'),
  'world-mat-loopband-glute-bridge-abduction--var-prep': bridge('band', 'prep'),
  'world-mat-fitnessball-bridge-curl': { ...bridge('ball'), timing: ['pulse'] },
  'world-mat-fitnessball-bridge-curl--var-loopband': bridge('ball', 'loopband'),
  'world-mat-fusion-athletic-sliders-hamstring-curl': bridge('slider'),
  'world-mat-fusion-athletic-sliders-hamstring-curl--var-loopband': bridge('slider', 'loopband'),
  'world-mat-fusion-athletic-sliders-hamstring-curl--var-prep': bridge('slider', 'prep'),
  'world-mat-fusion-athletic-sliders-hamstring-curl--var-hold': bridge('slider', 'hold'),
} satisfies Record<string, LessonTrack>;
