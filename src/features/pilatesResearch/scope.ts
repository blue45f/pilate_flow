import type { StudyId } from './studies';

export interface StudyScope {
  readonly studies: readonly StudyId[];
  readonly direct?: readonly string[];
  readonly family?: readonly string[];
}

// Only reviewed catalog roots belong here. A variant never inherits a direct link.
export const reviewedScopes: readonly StudyScope[] = [
  // 리포머에서 캐리지를 지지하며 몸통과 다리를 움직이는 동작
  {
    studies: ['spring-experience', 'hip-roll-load'],
    direct: ['expanded-reformer-elephant'],
    family: [
      'original-reformer-supported-bridge',
      'ex-plank-01',
      'ex-kr-reformer-01',
      'expanded-reformer-single-leg-elephant',
      'crawled-reformer-knee-stretches-knees-off',
      'world-reformer-reformer-bear-crawl',
      'world-reformer-reformer-reverse-elephant',
      'world-reformer-reformer-high-bridge',
      'specialty-reformer-jumpboard-bridge-against-board-articulation',
      'specialty-reformer-micro-athletic-supine-single-leg-bridge-slide',
    ],
  },
  {
    studies: ['side-splits'],
    direct: [
      'world-reformer-reformer-side-splits-heavy',
      'world-reformer-reformer-side-splits-light',
      'specialty-reformer-classical-reformer-side-splits-adductor-skate',
    ],
    family: ['ex-lower-02', 'world-reformer-reformer-kneeling-side-splits'],
  },
  {
    studies: ['knee-stretch'],
    direct: ['crawled-reformer-knee-stretches-round', 'world-reformer-reformer-knee-stretch-flat'],
    family: ['ex-plank-01', 'crawled-reformer-knee-stretches-knees-off'],
  },
  {
    studies: ['pelvic-position'],
    family: [
      'ex-plank-01',
      'crawled-reformer-knee-stretches-round',
      'crawled-reformer-knee-stretches-knees-off',
      'world-reformer-reformer-knee-stretch-flat',
    ],
  },
  {
    studies: ['long-stretch-cue', 'long-stretch-load'],
    direct: ['expanded-reformer-long-stretch'],
    family: ['ex-plank-01'],
  },
  {
    studies: ['footbar'],
    family: [
      'original-reformer-parallel-footwork',
      'ex-footwork-01',
      'ex-footwork-02',
      'ex-kr-reformer-01',
      'world-reformer-footwork-toes-parallel',
      'world-reformer-footwork-arches',
      'world-reformer-footwork-heels',
      'world-reformer-footwork-pilates-v',
      'world-reformer-footwork-second-wide',
      'world-reformer-footwork-single-leg',
      'specialty-reformer-bonesafe-reformer-footwork-arch-heel-loading',
      'specialty-reformer-classical-reformer-footwork-arches-wrap',
      'specialty-reformer-stott-reformer-second-position-parallel-glide',
    ],
  },

  // 스트랩을 쓰는 팔 동작과 캐딜락 다리 스프링
  {
    studies: ['arm-work'],
    family: [
      'expanded-reformer-arm-circles',
      'world-reformer-kneeling-chest-expansion',
      'world-reformer-kneeling-side-arm-pull',
    ],
  },
  { studies: ['seated-arm-lift'], family: ['world-reformer-seated-draw-a-sword'] },
  {
    studies: ['cadillac-torque', 'cadillac-position'],
    family: [
      'ex-straps-02',
      'ex-kr-cadillac-02',
      'expanded-cadillac-leg-springs-bicycle',
      'world-cadillac-legsprings-walking',
      'world-cadillac-legsprings-scissors',
      'world-cadillac-cadillac-quadruped-hip-extension',
      'world-cadillac-cadillac-prone-legspring-glute-lift',
      'specialty-cadillac-classical-cadillac-leg-springs-walking-beats-dolphin',
    ],
  },

  // 운다 체어의 계단 오르기와 스완
  {
    studies: ['wunda-trunk', 'wunda-pairs'],
    direct: [
      'expanded-chair-swan',
      'crawled-chair-going-up-front',
      'crawled-chair-mountain-climber',
    ],
    family: [
      'ex-lower-03',
      'world-chair-chair-prone-press-up',
      'world-chair-chair-swan-one-arm',
      'world-chair-chair-mountain-climber-handsfree',
      'specialty-chair-high-chair-going-up-front-vertical-ascent',
      'specialty-chair-wunda-chair-mountain-climber-sprinter-pump',
      'specialty-chair-wunda-chair-swan-dive-floor-to-pedal-rock',
      'specialty-chair-classical-wunda-swan-front-and-one-arm',
      'specialty-chair-classical-wunda-mountain-climb-and-going-up-side',
    ],
  },
  {
    studies: ['wunda-thigh'],
    direct: ['crawled-chair-going-up-front', 'crawled-chair-mountain-climber'],
    family: [
      'ex-lower-03',
      'world-chair-chair-mountain-climber-handsfree',
      'specialty-chair-high-chair-going-up-front-vertical-ascent',
      'specialty-chair-wunda-chair-mountain-climber-sprinter-pump',
      'specialty-chair-classical-wunda-mountain-climb-and-going-up-side',
    ],
  },

  // 티저, 롱 스파인, 스텝 배럴
  {
    studies: ['teaser'],
    direct: ['crawled-mat-teaser-classic', 'crawled-reformer-longbox-teaser'],
    family: [
      'ex-kr-cadillac-01',
      'crawled-cadillac-teaser-pushthrough',
      'crawled-chair-teaser-tricep-press',
      'world-mat-teaser-two',
      'world-mat-teaser-three',
      'world-mat-circle-teaser',
      'world-barrel-barrel-teaser',
      'world-barrel-spine-corrector-teaser',
      'world-chair-chair-reverse-pike',
      'world-reformer-reformer-shortbox-teaser',
      'world-cadillac-cadillac-teaser-top-rollup',
      'specialty-barrel-arc-teaser-on-step-balance',
      'specialty-chair-wunda-chair-side-lying-body-twist-teaser',
      'specialty-chair-classical-wunda-teaser-on-top-pedal-press',
      'specialty-chair-classical-wunda-tendon-stretch-and-floor-teaser',
    ],
  },
  {
    studies: ['longspine'],
    direct: [
      'crawled-mat-teaser-classic',
      'crawled-cadillac-teaser-pushthrough',
      'world-reformer-reformer-long-spine-massage',
      'specialty-reformer-classical-reformer-long-spine-massage-straps',
    ],
    family: [
      'ex-kr-cadillac-01',
      'crawled-reformer-longbox-teaser',
      'crawled-chair-teaser-tricep-press',
      'world-mat-teaser-two',
      'world-mat-teaser-three',
      'world-mat-circle-teaser',
      'world-barrel-barrel-teaser',
      'world-barrel-spine-corrector-teaser',
      'world-chair-chair-reverse-pike',
      'world-reformer-reformer-shortbox-teaser',
      'world-cadillac-cadillac-teaser-top-rollup',
      'specialty-barrel-arc-teaser-on-step-balance',
      'specialty-chair-wunda-chair-side-lying-body-twist-teaser',
      'specialty-chair-classical-wunda-teaser-on-top-pedal-press',
      'specialty-chair-classical-wunda-tendon-stretch-and-floor-teaser',
    ],
  },
  { studies: ['barrel-breath'], family: ['world-barrel-spine-corrector-chest-lift'] },

  // 매트 동작과 다른 지지 조건의 비교
  {
    studies: ['mat-experience'],
    direct: [
      'original-mat-chest-lift',
      'expanded-mat-roll-up',
      'crawled-mat-double-leg-stretch',
      'crawled-mat-spine-stretch-forward',
      'crawled-mat-jack-knife',
      'crawled-mat-teaser-classic',
      'specialty-mat-classical-spine-stretch-forward-wall',
    ],
    family: [
      'ex-core-03',
      'world-mat-teaser-two',
      'world-mat-teaser-three',
      'world-mat-oblique-chest-lift',
      'world-mat-miniball-thoracic-curl',
      'world-mat-circle-roll-up',
      'world-mat-circle-teaser',
      'specialty-mat-basi-mat-pelvic-curl-to-chest-lift-rotation-block',
    ],
  },
  {
    studies: ['hundred'],
    direct: [
      'expanded-mat-hundred',
      'expanded-mat-roll-up',
      'world-reformer-reformer-hundred-classic',
    ],
    family: [
      'ex-core-01',
      'expanded-mat-single-leg-circle',
      'world-mat-circle-supine-hundred',
      'world-mat-circle-roll-up',
      'world-mat-theraband-leg-circles',
      'world-barrel-arc-barrel-hundred',
      'specialty-mat-classical-one-leg-circle-control',
    ],
  },
  {
    studies: ['hundred-props'],
    family: [
      'ex-core-01',
      'expanded-mat-hundred',
      'world-mat-circle-supine-hundred',
      'world-reformer-reformer-hundred-classic',
      'world-barrel-arc-barrel-hundred',
    ],
  },
  {
    studies: ['dead-bug'],
    direct: ['original-mat-bridge', 'expanded-mat-hundred', 'world-mat-dead-bug-core'],
    family: [
      'world-mat-star-side-plank',
      'world-mat-side-plank-thread-needle',
      'world-mat-miniball-inner-thigh-bridge',
      'world-mat-circle-supine-hundred',
      'world-mat-roller-dead-bug',
      'world-mat-roller-bridge-rollout',
      'world-mat-bosu-side-plank',
      'world-mat-loopband-glute-bridge-abduction',
      'world-reformer-reformer-hundred-classic',
      'specialty-mat-gentle-mat-foam-roller-neck-release-deadbug',
      'specialty-mat-sport-runner-mat-side-plank-clamshell-drive',
      'specialty-mat-home-prop-loopband-supine-deadbug-hip-march',
      'specialty-mat-home-prop-loopband-clamshell-and-side-plank-lift',
    ],
  },
  {
    studies: ['double-leg-stretch'],
    direct: ['crawled-mat-double-leg-stretch'],
    family: ['ex-core-03'],
  },
  {
    studies: ['roller-stretch'],
    family: [
      'original-mat-single-leg-stretch',
      'ex-core-03',
      'world-mat-single-straight-leg-stretch',
      'specialty-mat-home-prop-magiccircle-supine-single-leg-stretch-press',
    ],
  },
  {
    studies: ['criss-cross'],
    direct: ['world-mat-criss-cross', 'world-mat-dead-bug-core'],
    family: [
      'original-mat-single-leg-stretch',
      'ex-core-03',
      'world-mat-roller-dead-bug',
      'specialty-mat-gentle-mat-foam-roller-neck-release-deadbug',
      'specialty-mat-home-prop-loopband-supine-deadbug-hip-march',
      'specialty-mat-home-prop-magiccircle-supine-single-leg-stretch-press',
    ],
  },
  {
    studies: ['dynamic-abs'],
    family: [
      'ex-core-01',
      'ex-core-03',
      'expanded-mat-roll-up',
      'expanded-mat-footwork',
      'crawled-mat-double-leg-stretch',
      'world-mat-criss-cross',
      'world-mat-circle-roll-up',
      'specialty-reformer-classical-reformer-coordination-triceps-beats',
    ],
  },
  {
    studies: ['leg-pull-front'],
    direct: ['expanded-mat-leg-pull-front'],
    family: ['specialty-mat-classical-leg-pull-front-heel-rock'],
  },
  {
    studies: ['shoulder-bridge'],
    family: [
      'original-reformer-supported-bridge',
      'original-mat-bridge',
      'ex-bridging-02',
      'ex-kr-reformer-01',
      'world-mat-shoulder-bridge-classic',
      'world-mat-miniball-inner-thigh-bridge',
      'world-mat-roller-bridge-rollout',
      'world-mat-loopband-glute-bridge-abduction',
      'world-cadillac-trapeze-breathing',
      'world-chair-chair-supine-bridge-pedal',
      'world-barrel-spine-corrector-shoulder-bridge',
      'world-reformer-reformer-high-bridge',
      'specialty-mat-classical-high-scissors-bicycle-prep',
      'specialty-barrel-arc-supported-bridge-articulation',
      'specialty-chair-split-chair-supine-bridge-alternating-heel-press',
      'specialty-reformer-jumpboard-bridge-against-board-articulation',
      'specialty-mat-bonesafe-supine-neutral-hinge-bridge',
      'specialty-mat-basi-mat-pelvic-curl-to-chest-lift-rotation-block',
      'specialty-mat-wall-pilates-footwork-articulating-bridge',
      'specialty-mat-wall-pilates-supine-single-leg-glute-march',
    ],
  },
  {
    studies: ['bridge-ultrasound'],
    family: [
      'original-mat-bridge',
      'expanded-mat-roll-up',
      'world-mat-shoulder-bridge-classic',
      'world-mat-miniball-inner-thigh-bridge',
      'world-mat-circle-roll-up',
      'world-mat-roller-bridge-rollout',
      'world-mat-loopband-glute-bridge-abduction',
      'specialty-mat-classical-high-scissors-bicycle-prep',
      'specialty-mat-bonesafe-supine-neutral-hinge-bridge',
      'specialty-mat-basi-mat-pelvic-curl-to-chest-lift-rotation-block',
      'specialty-mat-wall-pilates-footwork-articulating-bridge',
      'specialty-mat-wall-pilates-supine-single-leg-glute-march',
    ],
  },
  {
    studies: ['roll-up-pressure'],
    direct: ['expanded-mat-roll-up'],
    family: ['world-mat-circle-roll-up'],
  },

  // 엎드린 자세에서 등과 다리를 움직이는 동작
  {
    studies: ['swan-support'],
    direct: ['crawled-reformer-breaststroke-longbox', 'world-reformer-longbox-swan-dive'],
    family: [
      'world-mat-swan-dive',
      'world-mat-breast-stroke',
      'specialty-mat-stott-mat-breast-stroke-prep-thoracic-lift',
      'specialty-reformer-athletic-reformer-longbox-swan-to-swimming-beat',
    ],
  },
  {
    studies: ['swimming'],
    direct: [
      'expanded-mat-double-leg-kick',
      'expanded-mat-swimming',
      'crawled-mat-single-leg-kick',
      'specialty-mat-classical-double-leg-kick-chest-lift',
    ],
    family: [
      'original-mat-swimming-prep',
      'expanded-barrel-swimming',
      'world-reformer-longbox-swimming',
      'world-reformer-longbox-double-leg-kick',
      'world-barrel-spine-corrector-swimming',
      'specialty-chair-split-chair-prone-reciprocal-swimming',
      'specialty-reformer-athletic-reformer-longbox-swan-to-swimming-beat',
    ],
  },
  {
    studies: ['leg-beat'],
    family: [
      'original-mat-swimming-prep',
      'expanded-mat-double-leg-kick',
      'expanded-mat-swimming',
      'expanded-barrel-swimming',
      'world-reformer-longbox-swimming',
      'world-reformer-longbox-double-leg-kick',
      'world-barrel-barrel-prone-leg-beats',
      'world-barrel-spine-corrector-swimming',
      'specialty-mat-classical-double-leg-kick-chest-lift',
      'specialty-chair-split-chair-prone-reciprocal-swimming',
      'specialty-reformer-athletic-reformer-longbox-swan-to-swimming-beat',
    ],
  },
  {
    studies: ['swan'],
    family: [
      'original-barrel-supported-swan',
      'original-cadillac-prone-back-reach',
      'original-mat-swan-prep',
      'ex-extension-02',
      'expanded-chair-swan',
      'crawled-cadillac-prone-scapula-swan',
      'crawled-barrel-swan-dive-full',
      'world-mat-swan-dive',
      'world-mat-miniball-prone-swan-press',
      'world-mat-roller-prone-swan',
      'world-reformer-shortbox-swan',
      'world-reformer-longbox-swan-dive',
      'world-chair-chair-prone-press-up',
      'world-barrel-barrel-prone-swan-prep',
      'world-barrel-spine-corrector-swan',
      'world-chair-chair-swan-one-arm',
      'world-mat-fitnessball-prone-swan',
      'world-barrel-barrel-swan-arms-overhead',
      'specialty-barrel-arc-prone-swan-rocking-prep',
      'specialty-chair-wunda-chair-swan-dive-floor-to-pedal-rock',
      'specialty-chair-classical-wunda-swan-front-and-one-arm',
      'specialty-barrel-classical-ladder-barrel-swan-dive-and-grasshopper',
      'specialty-reformer-athletic-reformer-longbox-swan-to-swimming-beat',
    ],
  },

  // 동작을 할 때 몸통과 호흡을 사용하는 방식
  {
    studies: ['breathing-practice'],
    family: [
      'original-mat-chest-lift',
      'world-mat-oblique-chest-lift',
      'world-mat-miniball-thoracic-curl',
      'world-barrel-spine-corrector-chest-lift',
      'specialty-mat-basi-mat-pelvic-curl-to-chest-lift-rotation-block',
      'specialty-reformer-basi-reformer-supine-abdominal-curl-arm-reach',
    ],
  },
  {
    studies: ['crunch'],
    family: [
      'original-mat-chest-lift',
      'world-mat-oblique-chest-lift',
      'world-mat-miniball-thoracic-curl',
      'world-mat-bosu-supine-crunch',
      'world-barrel-spine-corrector-chest-lift',
    ],
  },
  {
    studies: ['squat-breath'],
    family: [
      'world-mat-standing-pilates-squat',
      'world-mat-bosu-balance-squat',
      'world-cadillac-pushthrough-standing-squat',
      'world-reformer-fusion-athletic-reformer-standing-pallof',
      'world-mat-fusion-mobility-deep-squat-thoracic-reach',
      'specialty-cadillac-cadillac-standing-rollback-bar-squat-row',
      'specialty-mat-wall-pilates-isometric-squat-heel-releve',
    ],
  },
  {
    studies: ['elbow-flexion'],
    family: [
      'expanded-cadillac-roll-back-biceps',
      'world-reformer-seated-biceps-curl-tower',
      'specialty-reformer-micro-athletic-kneeling-strap-biceps-posture-burn',
      'specialty-mat-barre-standing-dumbbell-biceps-plie-releve',
    ],
  },

  // 클램셸, 옆으로 지지하기, 서서 뒤꿈치 들기
  {
    studies: ['clam-hip', 'clam-knee'],
    family: [
      'original-mat-clam',
      'ex-lower-04',
      'world-reformer-reformer-side-lying-clam',
      'world-cadillac-legsprings-side-clam',
      'world-mat-fusion-athletic-loopband-clamshell',
      'specialty-mat-sport-runner-mat-side-plank-clamshell-drive',
      'specialty-mat-home-prop-loopband-clamshell-and-side-plank-lift',
    ],
  },
  {
    studies: ['side-support'],
    family: [
      'original-mat-clam',
      'expanded-mat-side-bend',
      'world-mat-star-side-plank',
      'world-mat-side-plank-thread-needle',
      'world-mat-bosu-side-plank',
      'world-reformer-reformer-star',
      'world-chair-chair-side-plank-pedal',
      'world-reformer-reformer-side-plank-press',
      'world-mat-fusion-athletic-loopband-clamshell',
      'specialty-mat-sport-runner-mat-side-plank-clamshell-drive',
      'specialty-mat-motr-side-plank-roller-band-abduction',
      'specialty-mat-home-prop-loopband-clamshell-and-side-plank-lift',
    ],
  },
  {
    studies: ['side-lift'],
    family: [
      'expanded-mat-side-bend',
      'world-mat-star-side-plank',
      'world-mat-side-plank-thread-needle',
      'world-mat-bosu-side-plank',
      'world-reformer-reformer-star',
      'world-chair-chair-side-plank-pedal',
      'world-reformer-reformer-side-plank-press',
      'specialty-mat-sport-runner-mat-side-plank-clamshell-drive',
      'specialty-mat-motr-side-plank-roller-band-abduction',
      'specialty-mat-home-prop-loopband-clamshell-and-side-plank-lift',
    ],
  },
  {
    studies: ['single-heel-count'],
    family: [
      'world-mat-fusion-barre-mat-passe-releve',
      'specialty-reformer-athletic-reformer-scooter-releve-heel-lift',
    ],
  },
  {
    studies: ['heel-direction'],
    family: [
      'original-chair-supported-calf-raise',
      'world-mat-standing-pilates-v-calf-raise',
      'world-reformer-fusion-barre-footbar-releve',
      'world-cadillac-fusion-barre-cadillac-plie-releve',
      'world-mat-fusion-barre-mat-passe-releve',
      'specialty-mat-wall-pilates-isometric-squat-heel-releve',
      'specialty-reformer-barre-reformer-second-position-plie-releve-pulse',
      'specialty-chair-barre-chair-curtsy-lunge-releve-combo',
      'specialty-cadillac-barre-cadillac-rolldown-bar-plie-releve-squat',
      'specialty-mat-barre-standing-magiccircle-releve-thigh-pulse',
      'specialty-reformer-athletic-reformer-scooter-releve-heel-lift',
    ],
  },

  // 매트와 기구에서 스완 다이브, 헌드레드와 스위밍 준비 동작 비교
  {
    studies: ['swan-dive-equipment'],
    direct: ['world-mat-swan-dive', 'world-cadillac-pushthrough-swan-dive'],
    family: [
      'original-cadillac-prone-back-reach',
      'original-mat-swan-prep',
      'expanded-chair-swan',
      'crawled-cadillac-prone-scapula-swan',
      'world-chair-chair-swan-one-arm',
      'specialty-chair-wunda-chair-swan-dive-floor-to-pedal-rock',
      'specialty-chair-classical-wunda-swan-front-and-one-arm',
    ],
  },
  {
    studies: ['hundred-swimming-prep'],
    direct: ['original-mat-swimming-prep'],
    family: [
      'ex-core-01',
      'expanded-mat-hundred',
      'expanded-mat-swimming',
      'world-mat-circle-supine-hundred',
      'world-reformer-reformer-hundred-classic',
    ],
  },
  // 매트·기구에 닿는 곳과 실제로 측정한 동작을 구분한다.
  {
    studies: ['mat-feedback'],
    direct: [
      'expanded-mat-half-roll-back',
      'expanded-mat-leg-pull-front',
      'expanded-mat-side-bend',
    ],
    family: [
      'original-mat-quadruped-reach',
      'specialty-mat-bonesafe-quadruped-opposite-arm-leg-neutral',
    ],
  },
  {
    studies: ['toe-tap-ultrasound'],
    direct: ['world-mat-toe-taps', 'world-mat-dead-bug-core'],
    family: ['original-mat-quadruped-reach', 'world-mat-shoulder-bridge-classic'],
  },
  {
    studies: ['quadruped-scapula'],
    direct: ['world-mat-fusion-mobility-scapular-pushup'],
  },
  {
    studies: ['teaser-mat-thickness'],
    direct: ['crawled-mat-teaser-classic'],
    family: ['world-mat-teaser-two', 'world-mat-teaser-three'],
  },
  {
    studies: ['chair-pull-up'],
    direct: [
      'crawled-chair-pull-up-hamstring3',
      'specialty-chair-wunda-chair-pull-up-hamstring-scoop',
    ],
    family: [
      'ex-plank-02',
      'ex-kr-chair-01',
      'world-chair-chair-standing-pike-one-arm',
      'expanded-chair-side-pull-up',
    ],
  },
  {
    studies: ['chair-prone-swan'],
    direct: ['expanded-chair-swan'],
    family: [
      'specialty-chair-classical-wunda-swan-front-and-one-arm',
      'specialty-chair-wunda-chair-swan-dive-floor-to-pedal-rock',
    ],
  },
  {
    studies: ['leg-circle-springs'],
    direct: ['world-cadillac-legsprings-circles'],
    family: [
      'ex-straps-02',
      'specialty-cadillac-basi-cadillac-hip-opener-frog-circle-flow',
      'expanded-mat-single-leg-circle',
      'specialty-mat-classical-one-leg-circle-control',
    ],
  },
  {
    studies: ['roll-up-cadillac'],
    direct: ['expanded-mat-roll-up'],
    family: [
      'original-cadillac-seated-roll-back',
      'crawled-cadillac-9-essential-flow',
      'world-cadillac-rollback-single-arm-twist',
    ],
  },
  {
    studies: ['cadillac-arm-direction'],
    family: [
      'world-cadillac-rollback-standing-chest-expansion',
      'world-cadillac-cadillac-kneeling-chest-expansion',
    ],
  },
  {
    studies: ['footwork-v'],
    direct: ['world-reformer-footwork-toes-parallel', 'world-reformer-footwork-pilates-v'],
    family: [
      'original-reformer-parallel-footwork',
      'world-reformer-footwork-second-wide',
      'ex-footwork-01',
    ],
  },
  {
    studies: ['footwork-contact'],
    direct: [
      'world-reformer-footwork-arches',
      'specialty-reformer-classical-reformer-footwork-arches-wrap',
      'world-reformer-footwork-heels',
    ],
    family: [
      'world-reformer-footwork-toes-parallel',
      'specialty-reformer-bonesafe-reformer-footwork-arch-heel-loading',
      'ex-footwork-01',
    ],
  },
  {
    studies: ['footwork-ankle-motion'],
    direct: ['world-reformer-footwork-heels', 'world-reformer-footwork-pilates-v'],
    family: ['world-reformer-footwork-arches', 'ex-footwork-01'],
  },
  {
    studies: ['footwork-force'],
    family: [
      'original-reformer-parallel-footwork',
      'ex-footwork-01',
      'world-reformer-footwork-toes-parallel',
      'world-reformer-footwork-heels',
    ],
  },
  {
    studies: ['teaser-hundred-hold'],
    direct: [
      'expanded-mat-hundred',
      'world-reformer-reformer-hundred-classic',
      'crawled-mat-teaser-classic',
    ],
    family: ['crawled-cadillac-teaser-pushthrough'],
  },
  {
    studies: ['double-leg-lower'],
    direct: ['world-reformer-reformer-straps-leg-lowers'],
  },
];
