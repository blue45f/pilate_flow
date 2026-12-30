import { sourceTables } from './readings';
import { studies, type PilatesStudy, type StudyId } from './studies';

export type StudyDiagram =
  | 'coil'
  | 'angle'
  | 'hooks'
  | 'chair'
  | 'abs'
  | 'direction'
  | 'mat'
  | 'torso'
  | 'circles'
  | 'contact';

export interface Comparison {
  readonly sample: string;
  readonly axis: string;
  readonly conditions: readonly [string, string, ...string[]];
  readonly measure: string;
  readonly diagram?: StudyDiagram;
}

// Each row describes a selected comparison in its own paper. An exercise family
// may lead to the paper, but never changes what the participants actually did.
export const comparisons = {
  'spring-experience': {
    sample: '초보 여성 18명 · 숙련 여성 18명',
    axis: '캐리지 고정과 스프링 저항',
    conditions: ['캐리지 고정', '중간 저항', '낮은 저항'],
    measure: '몸통·허벅지 여섯 곳의 근전도',
  },
  'hip-roll-load': {
    sample: '여성 18명',
    axis: '캐리지 고정과 스프링 저항',
    conditions: ['캐리지 고정', '중간 저항', '낮은 저항'],
    measure: '몸통·허벅지 여섯 곳의 근전도',
  },
  'side-splits': {
    sample: '여성 28명',
    axis: '사이드 스플릿에서 고관절이 벌어진 각도',
    conditions: ['약한 저항', '강한 저항'],
    measure: '몸통·엉덩이 근전도와 다리·골반·몸통의 3차원 움직임',
  },
  'knee-stretch': {
    sample: '두 집단 각 16명',
    axis: '등을 둥글게 한 니 스트레치',
    conditions: ['경험자', '비경험자'],
    measure: '세 등 모양에서 몸통 근전도와 골반·몸통 움직임',
  },
  'pelvic-position': {
    sample: '필라테스 경험자 19명',
    axis: '골반과 몸통의 조합',
    conditions: [
      '골반 뒤로\n등 굽힘',
      '골반 앞으로\n등 젖힘',
      '골반 중립\n몸통 기울임',
      '골반 중립\n몸통 수평',
    ],
    measure: '고관절을 굽히고 펼 때 몸통·엉덩이 근전도',
  },
  'long-stretch-cue': {
    sample: '활동적인 성인 12명',
    axis: '롱 스트레치에서 들은 안내',
    conditions: ['별도 안내 없음', '몸통 중심에 힘주기'],
    measure: '등·배·엉덩이·허벅지 근전도와 골반 각도의 변화',
  },
  'long-stretch-load': {
    sample: '필라테스 수련자 15명',
    axis: '같은 리포머의 스프링 조합',
    conditions: ['빨강 1개\n0.19 kg/cm', '빨강·노랑 각 1개\n0.27 kg/cm', '빨강 2개\n0.38 kg/cm'],
    measure: '스프링 강성에 따른 몸통·어깨 근전도',
    diagram: 'coil',
  },
  'arm-work': {
    sample: '남성 26명',
    axis: '어깨에서 팔을 옆으로 벌린 각도',
    conditions: ['0°', '90°', '135°', '160°'],
    measure: '스트랩을 당길 때 어깨 주변 여섯 근육의 근전도',
    diagram: 'angle',
  },
  'seated-arm-lift': {
    sample: '남성 22명',
    axis: '팔을 올리기 전 팔꿈치 자세',
    conditions: ['90° 굽혀 시작', '편 채로 시작'],
    measure: '세 가지 스프링 저항에서 어깨 주변 근전도',
  },
  footbar: {
    sample: '참가자 1명',
    axis: '풋바에 가한 힘을 구한 방법',
    conditions: ['풋바 센서\n직접 측정', '스프링이 늘어난 길이\n계산으로 추정'],
    measure: '발 위치와 속도, 저항에 따른 두 값의 차이',
  },
  'swan-support': {
    sample: '여성 수련자 16명',
    axis: '스완 다이브와 브레스트 스트로크의 지지면',
    conditions: ['리포머', '운동용 공'],
    measure: '등을 펴고 돌아올 때 좌우 다열근의 근전도',
  },
  'cadillac-torque': {
    sample: '참가자 14명',
    axis: '고리 높이와 스프링 종류',
    conditions: ['높은 고리\n파랑·빨강 각각', '낮은 고리\n파랑·빨강 각각'],
    measure: '고관절 각도를 재고 스프링의 회전력과 근육이 내는 힘을 계산',
    diagram: 'hooks',
  },
  'cadillac-position': {
    sample: '여성 수련자 8명',
    axis: '고리 높이와 몸을 눕힌 위치',
    conditions: ['높은 고리\n가까이·멀리', '낮은 고리\n가까이·멀리'],
    measure: '허리의 다열근과 옆구리의 외복사근 근전도',
    diagram: 'hooks',
  },
  'wunda-trunk': {
    sample: '여성 16명',
    axis: '운다 체어의 세 동작',
    conditions: ['고잉 업 프런트', '마운틴 클라이머', '스완'],
    measure: '배 앞·옆과 등에서 네 근육의 근전도',
  },
  'wunda-pairs': {
    sample: '여성 수련자 16명',
    axis: '체어 세 동작에서 비교한 근육 쌍',
    conditions: ['다열근과 내복사근', '복직근과 최장근'],
    measure: '오른쪽 등과 배의 두 근육이 함께 수축한 비율',
  },
  'wunda-thigh': {
    sample: '여성 수련자 16명',
    axis: '체어에서 오른발을 디딘 곳',
    conditions: ['움직이는 페달', '고정된 좌판'],
    measure: '고잉 업 프런트와 마운틴 클라이머에서 허벅지 앞뒤 근육의 동시 수축률',
    diagram: 'chair',
  },
  teaser: {
    sample: '여성 수련자 15명',
    axis: '티저를 수행한 곳',
    conditions: ['매트', '리포머', '월 유닛'],
    measure: '몸을 굽힐 때 몸통·엉덩이·허벅지 근전도',
  },
  longspine: {
    sample: '여성 16명',
    axis: '기구를 바꿔 가며 한 두 동작',
    conditions: ['롱 스파인\n매트·캐딜락·리포머', '티저\n매트·캐딜락·콤보 체어'],
    measure: '근육이 짧아지고 늘어나는 구간별 복직근·외복사근 근전도',
  },
  'barrel-breath': {
    sample: '필라테스 초보 여성 19명',
    axis: '스텝 배럴에서 몸통을 굽힐 때의 호흡',
    conditions: ['먼저\n필라테스 호흡', '다음\n평소 호흡'],
    measure: '복횡근과 내복사근이 겹치는 아랫배 부위의 근전도',
  },
  'mat-experience': {
    sample: '두 집단 각 19명',
    axis: '매트 여섯 동작의 외복사근 신호',
    conditions: ['숙련자', '초보자'],
    measure: '몸통 오른쪽 네 근육의 근전도',
  },
  hundred: {
    sample: '필라테스 수련자 26명',
    axis: '헌드레드를 수행한 곳',
    conditions: ['매트', '리포머'],
    measure: '초음파로 본 복횡근·내복사근 두께',
  },
  'hundred-props': {
    sample: '20대 남성 28명',
    axis: '무릎 각도 90°와 180°에서 사용한 소도구',
    conditions: ['맨몸', '미니볼', '필라테스 링'],
    measure: '각 무릎 각도에서 소도구에 따른 몸통 근전도',
  },
  'dead-bug': {
    sample: '25~55세 여성 44명',
    axis: '매트 자세에 따른 복횡근 두께',
    conditions: ['기본 자세', '헌드레드', '힙 롤', '사이드 플랭크', '데드 버그'],
    measure: '초음파로 본 두께와 쉴 때에 비해 달라진 비율',
  },
  'double-leg-stretch': {
    sample: '여성 수련자 16명',
    axis: '더블 레그 스트레치에서 몸통을 받친 곳',
    conditions: ['매트', '롱 박스', '숏 박스'],
    measure: '배 앞쪽의 복직근과 옆쪽의 내복사근 근전도',
  },
  'roller-stretch': {
    sample: '필라테스 초보 여성 30명',
    axis: '한 다리 자세를 30초간 유지한 곳',
    conditions: ['바닥', '폼롤러 위'],
    measure: '두 가지 스트레치에서 복직근·외복사근 근전도',
  },
  'criss-cross': {
    sample: '허리 통증이 없는 19명 · 있는 13명',
    axis: '첫 수업에서 비교한 매트 동작',
    conditions: ['크리스 크로스', '싱글 레그 스트레치', '데드 버그'],
    measure: '몸통을 굽히고 돌릴 때 복부·허리 근전도',
  },
  'dynamic-abs': {
    sample: '필라테스 초보 여성 17명',
    axis: '두 종류의 운동에서 측정한 복직근 부위',
    conditions: ['위쪽', '아래쪽'],
    measure: '필라테스 다섯 동작과 윗몸일으키기·크런치의 근전도',
    diagram: 'abs',
  },
  'leg-pull-front': {
    sample: '성인 20명',
    axis: '레그 풀 프런트에서 배에 힘을 주는 방식',
    conditions: ['배 당기기', '복부 전체에 힘주기', '별도 지시 없음'],
    measure: '5초 동안 버틸 때 복부·허리 근전도와 골반 회전 각도',
  },
  'shoulder-bridge': {
    sample: '여성 60명',
    axis: '매트와 기구에서 비교한 세 동작',
    conditions: ['매트\n숄더 브리지', '기구\n힙 롤', '기구\n브리딩'],
    measure: '허리 통증 유무로 나눈 두 집단의 대둔근·외복사근 근전도',
  },
  'bridge-ultrasound': {
    sample: '세 집단 각 10명',
    axis: '복부를 관찰한 두 방법',
    conditions: ['초음파\n근육 두께', '표면 근전도\n근육의 전기 신호'],
    measure: '필라테스 강사·저항운동 강사·대조군이 같은 네 동작을 할 때의 차이',
  },
  'roll-up-pressure': {
    sample: '여성 20명',
    axis: '일어서기와 비교한 두 가지 복압 지표',
    conditions: ['가장 높은 압력', '시간에 따라 쌓인 압력'],
    measure: '매트·리포머 동작에서 최고치와 기준 압력을 넘는 구간의 누적값',
  },
  swimming: {
    sample: '18~30세 여성 11명',
    axis: '엎드려 하는 세 매트 동작',
    conditions: ['싱글 레그 킥', '더블 레그 킥', '스위밍'],
    measure: '영상으로 나눈 동작 구간별 허리 폄근의 근전도',
  },
  'leg-beat': {
    sample: '여성 수련자 18명',
    axis: '엎드려 다리를 움직이는 방식',
    conditions: ['더블 레그 킥', '스위밍', '레그 비트'],
    measure: '좌우 등·엉덩이·허벅지 뒤쪽 근전도',
  },
  swan: {
    sample: '20대 남성 24명',
    axis: '스완의 다섯 조건',
    conditions: ['기본', '푸시업', '자세 유지', '폼롤러', '링'],
    measure: '등과 어깨 다섯 근육의 근전도',
  },
  'breathing-practice': {
    sample: '여성 28명',
    axis: '같은 참가자의 호흡 연습 전후',
    conditions: ['연습 전', '2주 연습 후'],
    measure: '컬업·가슴과 머리 들기·물건 들기에서 몸통 근전도',
  },
  crunch: {
    sample: '참가자 19명',
    axis: '크런치에서 지지면과 안내의 조합',
    conditions: ['안정된 지지면\n안내 있음·없음', '불안정한 지지면\n안내 있음·없음'],
    measure: '동작을 세 번 반복하는 동안 복부·허리 근전도',
  },
  'squat-breath': {
    sample: '필라테스 경험자 13명',
    axis: '무릎을 60° 굽히는 스쿼트의 호흡 조건',
    conditions: ['평소 호흡', '배 당기기', '배 당기기와 필라테스 호흡'],
    measure: '무릎을 굽히고 펼 때 허벅지와 종아리 근전도',
  },
  'elbow-flexion': {
    sample: '여성 10명',
    axis: '팔꿈치를 굽힐 때 받은 안내',
    conditions: ['먼저\n호흡과 몸통 수축', '다음\n별도 안내 없음'],
    measure: '위팔 앞쪽과 배 위쪽의 근전도',
  },
  'clam-hip': {
    sample: '청년 21명',
    axis: '클램셸에서 고관절을 굽힌 각도',
    conditions: ['0°', '30°', '60°', '90°'],
    measure: '자세를 유지할 때 힘 측정기로 잰 힘과 중둔근 근전도',
    diagram: 'angle',
  },
  'clam-knee': {
    sample: '20~30세 여성 30명',
    axis: '변형 클램셸에서 무릎을 굽힌 각도',
    conditions: ['60°', '90°', '110°'],
    measure: '엉덩이·허벅지 바깥쪽·허리 근전도',
    diagram: 'angle',
  },
  'side-support': {
    sample: '여성 12명 · 남성 13명',
    axis: '오른쪽에서만 측정한 사이드 브리지',
    conditions: ['오른쪽으로 지지', '왼쪽으로 지지'],
    measure: '네 가지 변형에서 오른쪽 몸통·엉덩이 근전도',
  },
  'side-lift': {
    sample: '성인 20명',
    axis: '옆으로 누워 몸을 드는 방식',
    conditions: ['사이드 브리지', '두 다리 들기', '45° 벤치에서 몸통 들기', '골반 들기'],
    measure: '배와 허리 근육의 표면 근전도',
  },
  'single-heel-count': {
    sample: '19~30세 성인 28명',
    axis: '한 발 뒤꿈치 들기에서 따로 잰 두 지표',
    conditions: ['지칠 때까지\n반복한 횟수', '반복 전후\n발목을 미는 최대 힘'],
    measure: '반복 횟수와 별도로 잰 힘 사이의 관계',
  },
  'heel-direction': {
    sample: '남성 14명',
    axis: '뒤꿈치를 들 때 발끝 방향',
    conditions: ['정면', '안쪽 30°', '바깥쪽 30°'],
    measure: '발목과 발가락을 움직이는 네 근육의 근전도',
    diagram: 'direction',
  },
  'swan-dive-equipment': {
    sample: '20~30대 여성 12명',
    axis: '스완 다이브를 수행한 곳',
    conditions: ['매트', '캐딜락', '체어'],
    measure: '등과 엉덩이, 허벅지 뒤쪽의 근전도',
  },
  'hundred-swimming-prep': {
    sample: '여성 20명',
    axis: '기구와 매트에서 비교한 준비 동작',
    conditions: ['헌드레드 준비\n매트·리포머', '스위밍 준비\n매트·캐딜락'],
    measure: '두 집단에서 복부·허리·엉덩이 근육의 근전도',
  },
  'mat-feedback': {
    sample: '여성 15명',
    axis: '매트 동작 중 강사의 구두 안내',
    conditions: ['먼저\n안내 없이', '다음\n안내를 들으며'],
    measure: '네 동작에서 오른쪽 복부·허리 근전도',
  },
  'toe-tap-ultrasound': {
    sample: '성인 44명',
    axis: '배에 힘을 줄 때와 쉴 때의 차이',
    conditions: ['복부 둘레에 힘주기', '배 안으로 당기기'],
    measure: '초음파로 본 세 근육의 두께 변화율',
  },
  'quadruped-scapula': {
    sample: '남성 수련자 26명',
    axis: '날개뼈가 벌어질 때의 지지와 움직임',
    conditions: [
      '중립에서 밀기\n양 무릎 지지',
      '중립에서 밀기\n한 다리 들기',
      '가슴 더 내리기\n양 무릎 지지',
      '가슴 더 내리기\n한 다리 들기',
    ],
    measure: '날개뼈 주변 여섯 근육의 구간별 근전도',
  },
  'teaser-mat-thickness': {
    sample: '필라테스 숙련자 7명',
    axis: '티저에 사용한 매트의 두께',
    conditions: ['0.6 cm', '1.5 cm', '3.5 cm'],
    measure: '힘판으로 잰 압력중심의 이동 거리와 네 근육의 근전도',
    diagram: 'mat',
  },
  'chair-pull-up': {
    sample: '필라테스 숙련자 9명',
    axis: '체어 풀업에서 스프링을 건 위치',
    conditions: ['높은 고리', '낮은 고리'],
    measure: '페달이 올라가고 내려갈 때 몸통과 어깨 근전도',
    diagram: 'hooks',
  },
  'chair-prone-swan': {
    sample: '여성 수련자 15명',
    axis: '체어 스완에서 비교한 몸통 부위',
    conditions: ['배 쪽', '등 쪽'],
    measure: '골반은 좌판에, 양손은 페달에 댔을 때 몸통 앞뒤의 근전도 비율',
    diagram: 'torso',
  },
  'leg-circle-springs': {
    sample: '필라테스 강사 13명',
    axis: '두 다리로 원을 그릴 때의 지지 조건',
    conditions: ['매트', '캐딜락\n높은 고리', '캐딜락\n중간 고리'],
    measure: '누워서 원을 그릴 때 복부·허리 근전도',
    diagram: 'circles',
  },
  'roll-up-cadillac': {
    sample: '여성 11명',
    axis: '몸통을 접고 펼 때의 동작과 기구',
    conditions: ['매트\n롤업', '캐딜락 바를 잡고\n롤백'],
    measure: '복사근과 다열근의 표면 근전도',
  },
  'cadillac-arm-direction': {
    sample: '여성 9명',
    axis: '캐딜락을 바라보는 쪽과 팔의 방향',
    conditions: ['기구에 등을 지고\n앞으로 뻗기', '기구를 마주 보고\n뒤로 당기기'],
    measure: '스프링 손잡이를 잡고 선 자세에서 양쪽 몸통 근전도',
  },
  'footwork-v': {
    sample: '여성 수련자 20명',
    axis: '발 앞쪽으로 풋바를 밀 때의 다섯 조건',
    conditions: ['평행', 'V자', '넓은 V자', '평행에 공 추가', '평행에 밴드 추가'],
    measure: '다리와 엉덩이 근육의 표면 근전도',
  },
  'footwork-contact': {
    sample: '필라테스 초보 대학생 25명',
    axis: '풋바에 닿은 발바닥 부위',
    conditions: ['발 앞쪽', '가운데', '뒤꿈치'],
    measure: '오른쪽 허벅지와 종아리의 근전도',
    diagram: 'contact',
  },
  'footwork-ankle-motion': {
    sample: '필라테스 경험자 25명',
    axis: '풋워크에서 발을 놓은 자세',
    conditions: ['아치', '뒤꿈치', 'V자'],
    measure: '발목·무릎 각도 변화와 다리 근전도',
  },
  'footwork-force': {
    sample: '필라테스 경험자 20명',
    axis: '양발로 풋바를 밀 때의 스프링',
    conditions: ['약한 저항', '강한 저항'],
    measure: '두 힘판에서 따로 측정한 왼발·오른발의 수평 최대 힘',
  },
  'teaser-hundred-hold': {
    sample: '숙련 여성 11명',
    axis: '자세를 유지하며 비교한 동작과 기구',
    conditions: ['헌드레드\n매트·리포머', '티저\n매트·캐딜락'],
    measure: '가운데 5초 동안 좌우 복직근·대퇴직근 근전도',
  },
  'double-leg-lower': {
    sample: '성인 20명',
    axis: '고관절 45°로 멈췄을 때의 지지 조건',
    conditions: ['매트', '리포머\n발 스트랩', '캐딜락\n다리 스프링'],
    measure: '정지 구간 중 6초 동안 복부·다리 근전도',
  },
} as const satisfies Record<StudyId, Comparison>;

const byId = new Map<string, (typeof studies)[number]>(studies.map((study) => [study.id, study]));

// The public study interface permits any string ID. A figure must never follow
// a reused ID to a different article.
export function comparisonFor(study: PilatesStudy) {
  const paper = byId.get(study.id);
  if (!paper || paper.doi !== study.doi || paper.url !== study.url) return undefined;
  const comparison: Comparison = comparisons[paper.id];
  return { comparison, table: sourceTables[paper.id] };
}
