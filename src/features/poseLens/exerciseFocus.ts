import type { PilatesExercise } from '../../types/pilates';
import type { Joint } from './motion';

interface Focus {
  joint: Joint;
  cue: string;
}

const general: Record<Joint, string> = {
  knee: '넓적다리와 정강이 사이 각도가 언제 달라지는지 보세요.',
  hip: '몸통과 넓적다리 사이 각도가 언제 달라지는지 보세요.',
  shoulder: '팔과 몸통 사이가 얼마나 벌어지는지 보세요.',
  elbow: '팔꿈치가 굽혀졌다 펴지는 구간을 보세요.',
  ankle: '정강이와 발등 사이 각도가 언제 달라지는지 보세요.',
};

// These are viewing prompts, never classifications of an observed person.
// Prefer a named action over a body-region match (e.g. Shoulder Bridge).
const prompts: readonly [RegExp, Joint, string][] = [
  [/bean[ -]bag|빈백/i, 'shoulder', '줄을 감는 동안 팔과 몸통이 이루는 각도를 보세요.'],
  [
    /스캐퓰라 푸시업|scapular push[ -]?up/i,
    'elbow',
    '몸이 오르내릴 때 팔꿈치 각도가 달라지는지 보세요.',
  ],
  [/hamstring curl|햄스트링 컬/i, 'knee', '뒤꿈치를 당겼다 놓는 동안 무릎의 변화를 보세요.'],
  [/ankle[ -]pump|발목 펌핑/i, 'ankle', '발끝을 당겼다 밀 때 발목 각도를 보세요.'],
  [
    /풋워크|foot[ -]?work|leg press|pedal press|페달 프레스/i,
    'knee',
    '밀고 돌아올 때 무릎 각도가 바뀌는 시점을 보세요.',
  ],
  [/엘리펀트|elephant/i, 'hip', '캐리지가 움직일 때 몸통과 허벅지 사이의 변화를 보세요.'],
  [
    /프랜싱|pranc|calf rais|heel raise|힐 레이즈/i,
    'ankle',
    '뒤꿈치가 움직일 때 정강이와 발등 사이를 보세요.',
  ],
  [
    /브리[지징]|브릿지|bridge|hip roll|pelvic lift/i,
    'hip',
    '골반을 들고 내릴 때 몸통과 허벅지가 이루는 각도를 보세요.',
  ],
  [/점프보드|jump[ -]?board/i, 'knee', '발이 보드에 다시 닿을 때 무릎 각도의 변화를 보세요.'],
  [
    /스쿼트|런지|lunge|squat|going up front|step[ -]?up|스텝업/i,
    'knee',
    '몸이 오르내릴 때 지지하는 쪽 무릎을 보세요.',
  ],
  [
    /니 폴드|knee[ -]fold|knee[ -]lift|toe[ -]tap|토 탭/i,
    'hip',
    '허벅지가 몸통에 가까워졌다 멀어지는 시점을 보세요.',
  ],
  [
    /니 스트레치|knee[ -]stretch|knee[ -]tuck|heel slide/i,
    'knee',
    '무릎이 몸쪽으로 왔다가 멀어지는 구간을 보세요.',
  ],
  [
    /leg kick|레그 킥|\bfrogs?\b|프로그|bend & stretch/i,
    'knee',
    '다시 펴기 직전에 무릎이 얼마나 접히는지 보세요.',
  ],
  [/발목|ankle|running/i, 'ankle', '뒤꿈치가 움직일 때 정강이와 발등 사이를 보세요.'],
  [
    /푸시업|푸쉬업|push[ -]?up|bicep|tricep|이두|삼두|팔꿈치|암 컬|elbow|zip[ -]?up|chest press/i,
    'elbow',
    '지지하거나 당길 때 팔꿈치 각도의 변화를 보세요.',
  ],
  [/side splits?|사이드 스플릿/i, 'hip', '다리가 벌어지고 모일 때 양쪽 고관절 각도를 보세요.'],
  [
    /leg circles?|레그 서클/i,
    'hip',
    '다리로 원을 그릴 때 허벅지가 몸통에 가까워지는 지점을 보세요.',
  ],
  [/side[ -]kicks?|사이드 킥/i, 'hip', '다리가 앞뒤로 움직일 때 몸통과 허벅지 사이를 보세요.'],
  [/hip extension|hip abduction|hip hinge|힙 힌지|둔근/i, 'hip', general.hip],
  [/bear hover|베어 호버/i, 'knee', '바닥에서 무릎이 뜨는 순간 무릎 각도가 달라지는지 보세요.'],
  [
    /plank|플랭크|long[ -]?stretch|롱 스트레치|leg pull front/i,
    'hip',
    '몸을 지지하는 동안 어깨·골반·무릎이 이루는 선을 보세요.',
  ],
  [
    /spine stretch|스파인 스트레치|roll[ -]?over|roll[ -]?down|롤다운|롤 오버/i,
    'hip',
    '몸통을 접었다 펼 때 몸통과 허벅지 사이를 보세요.',
  ],
  [
    /스완|swan|teaser|티저|roll[ -]?up|롤업|roll[ -]?back|롤백/i,
    'hip',
    '몸통을 일으키고 돌아올 때 몸통과 허벅지 사이를 보세요.',
  ],
  [
    /백 펌핑|헌드레드|hundred|스위밍|swimming/i,
    'shoulder',
    '팔이 위아래로 움직이는 리듬을 보세요.',
  ],
  [
    /mermaid|머메이드|side bend|사이드 벤드/i,
    'shoulder',
    '옆으로 기울 때 위쪽 팔과 몸통 사이를 보세요.',
  ],
  [
    /chest expansion|체스트 익스팬션|pulling straps|풀링 스트랩/i,
    'shoulder',
    '팔을 뒤로 보낼 때 팔과 몸통 사이 각도를 보세요.',
  ],
  [
    /shoulder (external|internal) rotation|어깨 (외|내)회전/i,
    'shoulder',
    '회전량은 측정하기 어려워요. 팔과 몸통 사이의 간격을 보세요.',
  ],
  [
    /팔 들|암 아크|\barms?\b|rowing|로잉|리치|reach|shoulder|어깨|bird[ -]?dog|버드독/i,
    'shoulder',
    '팔이 몸통에서 멀어졌다 돌아오는 구간을 보세요.',
  ],
  [/호흡|breath/i, 'shoulder', '호흡은 측정할 수 없어요. 어깨 움직임만 살펴보세요.'],
  [
    /회전|트위스트|twist|rotation/i,
    'shoulder',
    '몸통의 회전은 화면 각도로 알기 어려워요. 팔 위치를 보세요.',
  ],
  [/무릎|\bknee\b/i, 'knee', general.knee],
];

export function exerciseFocus(exercise: PilatesExercise, selected?: Joint): Focus {
  const name = exercise.nameKo + ' ' + exercise.nameEn;
  const match = prompts.find(([pattern]) => pattern.test(name));
  const fallback =
    exercise.blockCategory === 'footwork'
      ? 'knee'
      : exercise.blockCategory === 'upper-body'
        ? 'shoulder'
        : 'hip';
  const joint = selected ?? match?.[1] ?? fallback;
  return { joint, cue: match && joint === match[1] ? match[2] : general[joint] };
}
