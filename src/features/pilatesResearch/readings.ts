import type { StudyId } from './studies';

// Conditions are in the same order as the labels in comparisons.ts. Only
// means with a reported SD qualify. A median, ratio or p-value is not a pair.
type Reading = readonly [mean: number, standardDeviation: number];

export interface Series {
  readonly metric: string;
  readonly unit: '% MVIC' | '°' | 'μV' | 'mm' | '%' | 'cm';
  readonly values: readonly Reading[];
  readonly table: number;
  readonly anchor: string;
  readonly exerciseIds?: readonly string[];
}

export interface SourceTables {
  readonly pmc: string;
  readonly series: readonly Series[];
}

export const sourceTables: Readonly<Partial<Record<StudyId, SourceTables>>> = {
  // Table 4, IO (not marked †), pooled by spring condition. The † rows
  // report medians and quartiles and are deliberately left out.
  'spring-experience': {
    pmc: 'PMC13912720',
    series: [
      {
        metric: '엘리펀트에서 내복사근 신호 · 두 집단을 합친 값',
        table: 4,
        anchor: 'tab4',
        unit: '% MVIC',
        values: [
          [18.6, 12.4],
          [26.0, 12.4],
          [39.9, 23.4],
        ],
      },
    ],
  },
  // RA row in each of the three tables.
  'hip-roll-load': {
    pmc: 'PMC11641042',
    series: [
      {
        metric: '엘리펀트 · 복직근 신호',
        table: 4,
        anchor: 'healthcare-12-02447-t004',
        unit: '% MVIC',
        values: [
          [7.5, 4.8],
          [14.4, 7.7],
          [24.6, 13.3],
        ],
        exerciseIds: ['expanded-reformer-elephant'],
      },
      {
        metric: '힙 롤 · 복직근 신호',
        table: 2,
        anchor: 'healthcare-12-02447-t002',
        unit: '% MVIC',
        values: [
          [5.4, 3.3],
          [6.3, 3.5],
          [6.9, 2.8],
        ],
      },
      {
        metric: '니 오프 · 복직근 신호',
        table: 3,
        anchor: 'healthcare-12-02447-t003',
        unit: '% MVIC',
        values: [
          [11.2, 5.6],
          [13.9, 5.6],
          [18.1, 7.0],
        ],
      },
    ],
  },
  'side-splits': {
    pmc: 'PMC10051858',
    series: [
      {
        metric: '고정 발판 쪽 벌림 각도',
        table: 3,
        anchor: 'sports-11-00066-t003',
        unit: '°',
        values: [
          [15.42, 5.22],
          [12.39, 3.32],
        ],
      },
      {
        metric: '캐리지 쪽 벌림 각도',
        table: 3,
        anchor: 'sports-11-00066-t003',
        unit: '°',
        values: [
          [13.25, 4.41],
          [9.76, 2.9],
        ],
      },
    ],
  },
  // Table 2, IO under RPP. These are microvolts, not % MVIC.
  'knee-stretch': {
    pmc: 'PMC8657451',
    series: [
      {
        metric: '등을 둥글게 했을 때의 내복사근 신호',
        table: 2,
        anchor: 'ijerph-18-12804-t002',
        unit: 'μV',
        values: [
          [33.35, 26.14],
          [9.84, 2.46],
        ],
      },
    ],
  },
  'arm-work': {
    pmc: 'PMC12029123',
    series: [
      {
        metric: '팔을 멈춰 유지할 때 위쪽 승모근 신호',
        table: 2,
        anchor: 'medicina-61-00645-t002',
        unit: '% MVIC',
        values: [
          [2.26, 1.6],
          [10.99, 3.75],
          [13.34, 7.04],
          [14.73, 7.95],
        ],
      },
    ],
  },
  // Table 5, EO only. Select a specific movement only for a direct link.
  'mat-experience': {
    pmc: 'PMC11625765',
    series: [
      {
        metric: '체스트 리프트 · 외복사근',
        table: 5,
        anchor: 'T5',
        unit: '% MVIC',
        values: [
          [54.6, 18.27],
          [40.26, 10.62],
        ],
        exerciseIds: ['original-mat-chest-lift'],
      },
      {
        metric: '스파인 스트레치 · 외복사근',
        table: 5,
        anchor: 'T5',
        unit: '% MVIC',
        values: [
          [52.5, 18.83],
          [39.8, 11.4],
        ],
        exerciseIds: [
          'crawled-mat-spine-stretch-forward',
          'specialty-mat-classical-spine-stretch-forward-wall',
        ],
      },
      {
        metric: '롤업 · 외복사근',
        table: 5,
        anchor: 'T5',
        unit: '% MVIC',
        values: [
          [54.4, 17.02],
          [40.1, 12.15],
        ],
        exerciseIds: ['expanded-mat-roll-up'],
      },
      {
        metric: '더블 레그 스트레치 · 외복사근',
        table: 5,
        anchor: 'T5',
        unit: '% MVIC',
        values: [
          [54.2, 18.09],
          [41, 15.24],
        ],
        exerciseIds: ['crawled-mat-double-leg-stretch'],
      },
      {
        metric: '티저 · 외복사근',
        table: 5,
        anchor: 'T5',
        unit: '% MVIC',
        values: [
          [56.5, 13.91],
          [42.2, 16.66],
        ],
        exerciseIds: ['crawled-mat-teaser-classic'],
      },
      {
        metric: '잭나이프 · 외복사근',
        table: 5,
        anchor: 'T5',
        unit: '% MVIC',
        values: [
          [53.3, 13.02],
          [41.7, 17.59],
        ],
        exerciseIds: ['crawled-mat-jack-knife'],
      },
    ],
  },
  // Table 2, Total Sample (absolute values, not percentage change).
  'dead-bug': {
    pmc: 'PMC10443248',
    series: [
      {
        metric: '동작 중 초음파로 잰 복횡근 두께',
        table: 2,
        anchor: 'jfmk-08-00110-t002',
        unit: 'mm',
        values: [
          [6.68, 0.7],
          [7.25, 0.73],
          [7.64, 0.68],
          [8.07, 0.64],
          [8.41, 0.68],
        ],
      },
    ],
  },
  'leg-pull-front': {
    pmc: 'PMC9818814',
    series: [
      {
        metric: '오른쪽 복횡근·내복사근 부위의 신호',
        table: 1,
        anchor: 'healthcare-11-00060-t001',
        unit: '% MVIC',
        values: [
          [58.46, 26.7],
          [42.8, 20.39],
          [27.23, 14.05],
        ],
      },
    ],
  },
  'leg-beat': {
    pmc: 'PMC3927047',
    series: [
      {
        metric: '오른쪽 다열근 신호',
        table: 1,
        anchor: 'tbl_001',
        unit: '% MVIC',
        values: [
          [38.5, 12.5],
          [52.3, 11.0],
          [51.8, 12.8],
        ],
      },
      {
        metric: '왼쪽 반힘줄근 신호',
        table: 1,
        anchor: 'tbl_001',
        unit: '% MVIC',
        values: [
          [32.4, 7.7],
          [37.8, 8.1],
          [52.9, 9.3],
        ],
      },
    ],
  },
  'breathing-practice': {
    pmc: 'PMC5332969',
    series: [
      {
        metric: '컬업 · 다열근 신호',
        table: 1,
        anchor: 'tbl_001',
        unit: '% MVIC',
        values: [
          [6.34, 4.77],
          [8.95, 4.48],
        ],
      },
      {
        metric: '가슴·머리 들기 · 다열근 신호',
        table: 1,
        anchor: 'tbl_001',
        unit: '% MVIC',
        values: [
          [45.69, 14.26],
          [54.4, 15.27],
        ],
      },
      {
        metric: '물건 들기 · 다열근 신호',
        table: 1,
        anchor: 'tbl_001',
        unit: '% MVIC',
        values: [
          [50.17, 12.64],
          [62.59, 18.22],
        ],
      },
    ],
  },
  // TrA, percentage change from rest, bracing then hollowing.
  'toe-tap-ultrasound': {
    pmc: 'PMC11036226',
    series: [
      {
        metric: '토 탭 · 복횡근 두께 변화율',
        table: 2,
        anchor: 'jfmk-09-00070-t002',
        unit: '%',
        values: [
          [81.3, 23.4],
          [91.9, 22.2],
        ],
        exerciseIds: ['world-mat-toe-taps'],
      },
      {
        metric: '데드 버그 · 복횡근 두께 변화율',
        table: 2,
        anchor: 'jfmk-09-00070-t002',
        unit: '%',
        values: [
          [82.9, 26.1],
          [99.6, 24.2],
        ],
        exerciseIds: ['world-mat-dead-bug-core'],
      },
    ],
  },
  // Table 3, SA: PUP_Q, PUP_S, STD_Q, STD_S.
  'quadruped-scapula': {
    pmc: 'PMC12734928',
    series: [
      {
        metric: '날개뼈를 벌리는 구간의 앞톱니근 신호',
        table: 3,
        anchor: 'life-15-01840-t003',
        unit: '% MVIC',
        values: [
          [33.7, 13.27],
          [51.57, 15.72],
          [29.85, 14.04],
          [24.79, 12.59],
        ],
      },
    ],
  },
  'teaser-mat-thickness': {
    pmc: 'PMC9884365',
    series: [
      {
        metric: '압력중심이 이동한 거리',
        table: 1,
        anchor: 'T1',
        unit: 'cm',
        values: [
          [3.1999, 0.8362],
          [3.2957, 0.6705],
          [2.7855, 0.7194],
        ],
      },
    ],
  },
};
