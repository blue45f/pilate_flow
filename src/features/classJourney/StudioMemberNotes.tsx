import { Copy, Download, Share2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { z } from 'zod';
import {
  INSTAGRAM_3D_REELS_CAPTIONS,
  SITUATIONAL_5MIN_CARE_CARDS,
  TRIAL_OBSERVATION_CHECKLIST,
  buildPreExpiryRenewalKakaoMessage,
  deriveSpotPatchFromTrialObservations,
  extractMasteredSkillNamesFromMap,
  sanitizeStudioNonMedicalKo,
  type RenewalToneMode,
} from '../../data/studioFieldPlaybooksAndPresets';
import {
  STUDIO_SPOT_STORAGE_KEY,
  loadSkillMasteryMap,
  saveStudioSpotProfiles,
  type StudioMachineSpotProfile,
} from '../../utils/competitorStudioOpsAndMastery';
import { useStudioActions } from './StudioActions';
import { useStudioPractice } from './studioPractice';

const spring = {
  standard: '기본 설정 확인',
  'lighter-support': '약한 스프링에서 지지력 확인',
  'extra-stability': '지지와 복귀 속도 확인',
};
const rest = {
  standard: '머리 받침 확인',
  'up-neck-comfort': '머리 받침 높이 확인 · 브리지 전 내리기',
  'flat-neutral': '머리 받침 평평하게',
};
const shape = z.array(
  z.object({
    spotNumber: z.number().int().positive(),
    memberAliasKo: z.string(),
    springLoadPref: z.enum(['standard', 'lighter-support', 'extra-stability']),
    headrestPref: z.enum(['standard', 'up-neck-comfort', 'flat-neutral']),
    propPadNoteKo: z.string(),
    careFocus: z.string(),
  }),
);

function readSpots() {
  try {
    const raw = localStorage.getItem(STUDIO_SPOT_STORAGE_KEY);
    const stored = raw === null ? [] : JSON.parse(raw);
    if (!shape.safeParse(stored).success) return null;
    const list: StudioMachineSpotProfile[] = [...stored];
    for (let i = 1; i <= 8; i++) {
      if (!list.some((v) => v.spotNumber === i))
        list.push({
          spotNumber: i,
          memberAliasKo: '',
          springLoadPref: 'standard',
          headrestPref: 'standard',
          propPadNoteKo: '',
          careFocus: 'none',
        });
    }
    return { raw, list: list.sort((a, b) => a.spotNumber - b.spotNumber) };
  } catch {
    return null;
  }
}

function PracticeMark({ number }: { number: number }) {
  const { state, warning, save } = useStudioPractice();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [marked, setMarked] = useState(false);
  const drawing = useRef<number | undefined>(undefined);
  if (!state) return null;
  return (
    <details className="studio-fold">
      <summary>서명 연습{state.signedSpots[number] && ' · 연습 완료'}</summary>
      <p>예시 자리에서 연습합니다. 그림은 저장하지 않고 연습 여부만 남겨요.</p>
      <canvas
        ref={canvas}
        width={600}
        height={160}
        className="studio-signature"
        data-testid="os-waiver-canvas"
        aria-label="서명 연습 칸"
        onPointerDown={(e) => {
          const area = e.currentTarget;
          const ctx = area.getContext('2d');
          if (!ctx || drawing.current !== undefined) return;
          const rect = area.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          area.setPointerCapture(e.pointerId);
          drawing.current = e.pointerId;
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#285245';
          ctx.beginPath();
          ctx.moveTo(
            ((e.clientX - rect.left) * area.width) / rect.width,
            ((e.clientY - rect.top) * area.height) / rect.height,
          );
        }}
        onPointerMove={(e) => {
          if (drawing.current === undefined || drawing.current !== e.pointerId) return;
          const area = e.currentTarget;
          const ctx = area.getContext('2d');
          if (!ctx) return;
          const rect = area.getBoundingClientRect();
          ctx.lineTo(
            ((e.clientX - rect.left) * area.width) / rect.width,
            ((e.clientY - rect.top) * area.height) / rect.height,
          );
          ctx.stroke();
          setMarked(true);
        }}
        onLostPointerCapture={() => {
          drawing.current = undefined;
        }}
      />
      <div className="studio-actions">
        <button
          type="button"
          disabled={!marked}
          onClick={() => {
            canvas.current?.getContext('2d')?.clearRect(0, 0, 600, 160);
            setMarked(false);
          }}
        >
          지우기
        </button>
        <button
          type="button"
          disabled={!marked}
          data-testid="os-confirm-waiver-btn"
          onClick={() => {
            if (save({ ...state, signedSpots: { ...state.signedSpots, [number]: true } })) {
              canvas.current?.getContext('2d')?.clearRect(0, 0, 600, 160);
              setMarked(false);
            }
          }}
        >
          연습 완료
        </button>
      </div>
      {warning && <p role="alert">{warning}</p>}
    </details>
  );
}

function SeatNotes() {
  const [spots, setSpots] = useState(readSpots);
  const [number, setNumber] = useState(1);
  const current = spots?.list.find((v) => v.spotNumber === number);
  const [alias, setAlias] = useState(current?.memberAliasKo ?? '');
  const [note, setNote] = useState(current?.propPadNoteKo ?? '');
  const [springChoice, chooseSpring] = useState<keyof typeof spring>();
  const [restChoice, chooseRest] = useState<keyof typeof rest>();
  const [checked, check] = useState<string[]>([]);
  const { notify, download, feedback } = useStudioActions();
  const [problem, setProblem] = useState('');
  if (!spots || !current)
    return <p role="alert">이 기기의 자리 메모를 읽을 수 없어요. 원본은 그대로 두었어요.</p>;
  const observed = deriveSpotPatchFromTrialObservations(checked, alias);
  const handover = spots.list.filter(
    (s) =>
      s.memberAliasKo ||
      s.propPadNoteKo ||
      s.springLoadPref !== 'standard' ||
      s.headrestPref !== 'standard',
  );
  const dirty =
    alias !== current.memberAliasKo ||
    note !== current.propPadNoteKo ||
    !!checked.length ||
    (springChoice && springChoice !== current.springLoadPref) ||
    (restChoice && restChoice !== current.headrestPref);
  const draft = {
    ...current,
    memberAliasKo: sanitizeStudioNonMedicalKo(alias.trim()),
    propPadNoteKo: sanitizeStudioNonMedicalKo(note.trim()),
    springLoadPref: springChoice ?? current.springLoadPref,
    headrestPref:
      restChoice ?? (checked.includes('c4') ? observed.headrestPref! : current.headrestPref),
    careFocus:
      observed.careFocus === 'none' ? current.careFocus : (observed.careFocus ?? current.careFocus),
  };
  const additional = checked.length ? observed.propPadNoteKo : '';
  if (additional) {
    draft.propPadNoteKo = Array.from(
      new Set([...draft.propPadNoteKo.split(' · '), ...additional.split(' · ')]),
    )
      .filter(Boolean)
      .join(' · ');
  }

  return (
    <>
      {feedback}
      <p>이 기기에 저장됩니다. 실명과 연락처는 적지 마세요.</p>
      <div className="studio-pair">
        <label>
          기구 자리
          <select
            disabled={dirty}
            value={number}
            onChange={(e) => {
              const next = spots.list.find((v) => v.spotNumber === Number(e.target.value));
              if (!next) return;
              setAlias(next.memberAliasKo);
              setNote(next.propPadNoteKo);
              setNumber(next.spotNumber);
              setProblem('');
              chooseSpring(undefined);
              chooseRest(undefined);
            }}
          >
            {spots.list.map((v) => (
              <option key={v.spotNumber} value={v.spotNumber}>
                {v.spotNumber}번
              </option>
            ))}
          </select>
        </label>
        <label>
          자리 별칭
          <input maxLength={48} value={alias} onChange={(e) => setAlias(e.target.value)} />
        </label>
      </div>
      <label>
        준비물과 설정
        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
      </label>
      <details className="studio-fold">
        <summary>
          첫 수업에서 확인할 점{checked.length > 0 && ' · ' + checked.length + '개'}
        </summary>
        <p>
          기록할 항목을 고르세요. 동작에 따라 스프링이 움직임을 돕거나 저항을 더하므로 기구에서 다시
          확인하세요.
        </p>
        {TRIAL_OBSERVATION_CHECKLIST.map((item) => (
          <label className="studio-check" key={item.id}>
            <input
              type="checkbox"
              checked={checked.includes(item.id)}
              onChange={(e) =>
                check(
                  e.target.checked ? [...checked, item.id] : checked.filter((id) => id !== item.id),
                )
              }
            />
            <span>
              {item.labelKo}
              {checked.includes(item.id) && <small>{item.mappingHintKo}</small>}
            </span>
          </label>
        ))}
        {!!checked.length && (
          <button className="studio-link" type="button" onClick={() => check([])}>
            선택 해제
          </button>
        )}
      </details>
      <details className="studio-fold">
        <summary>스프링과 머리 받침</summary>
        <div className="studio-pair">
          <label>
            스프링
            <select
              value={draft.springLoadPref}
              onChange={(e) => chooseSpring(e.target.value as keyof typeof spring)}
            >
              {Object.entries(spring).map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            머리 받침
            <select
              value={draft.headrestPref}
              onChange={(e) => chooseRest(e.target.value as keyof typeof rest)}
            >
              {Object.entries(rest).map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </details>
      {additional && <p>메모에 추가 · {additional}</p>}
      {checked.includes('c4') && <p>{rest[draft.headrestPref]}</p>}
      {problem && <p role="alert">{problem}</p>}
      <div className="studio-actions">
        <button
          type="button"
          className="studio-primary"
          data-testid="os-apply-obs-to-spot-btn"
          disabled={!dirty}
          onClick={() => {
            try {
              if (localStorage.getItem(STUDIO_SPOT_STORAGE_KEY) !== spots.raw) {
                setProblem('다른 화면에서 메모를 바꿨어요. 이 도구를 다시 여세요.');
                return;
              }
              const list = spots.list.map((item) => (item.spotNumber === number ? draft : item));
              saveStudioSpotProfiles(list);
              const raw = localStorage.getItem(STUDIO_SPOT_STORAGE_KEY);
              if (raw !== JSON.stringify(list)) throw new Error();
              setSpots({ raw, list });
              setAlias(draft.memberAliasKo);
              setNote(draft.propPadNoteKo);
              check([]);
              chooseSpring(undefined);
              chooseRest(undefined);
              setProblem('');
              notify(number + '번 자리 메모를 저장했어요.');
            } catch {
              setProblem('이 기기에 저장하지 못했어요. 입력한 내용은 이 화면에 남아 있어요.');
            }
          }}
        >
          메모 저장
        </button>
        {dirty && (
          <button
            type="button"
            onClick={() => {
              setAlias(current.memberAliasKo);
              setNote(current.propPadNoteKo);
              check([]);
              chooseSpring(undefined);
              chooseRest(undefined);
            }}
          >
            수정 취소
          </button>
        )}
        {!dirty && !!handover.length && (
          <button
            type="button"
            onClick={() => {
              const lines = handover.map((v) =>
                [
                  v.spotNumber + '번',
                  v.memberAliasKo,
                  spring[v.springLoadPref],
                  rest[v.headrestPref],
                  v.propPadNoteKo,
                ]
                  .filter(Boolean)
                  .join(' · '),
              );
              download(
                '기구별-인수인계.md',
                ['# 기구별 인수인계', '', ...lines.map((line) => '- ' + line)].join('\n'),
                'text/markdown;charset=utf-8',
              );
            }}
          >
            <Download size={16} aria-hidden />
            인수인계표 저장
          </button>
        )}
      </div>
      <PracticeMark key={number} number={number} />
    </>
  );
}

function MemberMessage() {
  const [name, setName] = useState('');
  const [pass, setPass] = useState('');
  const [seat, setSeat] = useState('');
  const [initial, setInitial] = useState('');
  const [current, setCurrent] = useState('');
  const [goal, setGoal] = useState('');
  const [tone, setTone] = useState<RenewalToneMode>('gentle-slot');
  const [mastered] = useState(() => extractMasteredSkillNamesFromMap(loadSkillMasteryMap()));
  const [selected, select] = useState<string[]>([]);
  const { feedback, copy, share, download } = useStudioActions();
  const message = buildPreExpiryRenewalKakaoMessage({
    memberCallNameKo: name,
    remainingPassLabelKo: pass,
    spotScheduleLabelKo: seat,
    initialSetupMemoryKo: initial,
    currentSetupProgressKo: current,
    nextFourWeekGoalKo: goal,
    masteredSkillNamesKo: selected,
    tone,
  });

  return (
    <>
      {feedback}
      <label>
        안내 목적
        <select value={tone} onChange={(e) => setTone(e.target.value as RenewalToneMode)}>
          <option value="gentle-slot">다음 수업 일정</option>
          <option value="early-benefit">재등록 문의</option>
          <option value="pure-report">수업 복습</option>
        </select>
      </label>
      <div className="studio-pair">
        <label>
          부를 이름
          <input
            value={name}
            placeholder="회원님"
            maxLength={36}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          남은 수강권
          <input value={pass} maxLength={80} onChange={(e) => setPass(e.target.value)} />
        </label>
      </div>
      <label>
        수업 시간과 자리
        <input value={seat} maxLength={80} onChange={(e) => setSeat(e.target.value)} />
      </label>
      <details className="studio-fold">
        <summary>수업 내용 추가</summary>
        <label>
          첫 수업
          <input value={initial} maxLength={180} onChange={(e) => setInitial(e.target.value)} />
        </label>
        <label>
          이번 수업
          <input value={current} maxLength={180} onChange={(e) => setCurrent(e.target.value)} />
        </label>
        <label>
          다음 목표
          <input value={goal} maxLength={180} onChange={(e) => setGoal(e.target.value)} />
        </label>
        {!!mastered.length && <p>이 기기의 연습 기록 중 해당 회원의 동작만 고르세요.</p>}
        {mastered.map((skill, n) => (
          <label className="studio-check" key={n}>
            <input
              type="checkbox"
              checked={selected.includes(skill)}
              onChange={(e) =>
                select(
                  e.target.checked ? [...selected, skill] : selected.filter((v) => v !== skill),
                )
              }
            />
            {skill}
          </label>
        ))}
      </details>
      <p className="studio-preview" data-testid="os-renewal-kakao-preview">
        {message}
      </p>
      <div className="studio-actions">
        <button
          type="button"
          className="studio-primary"
          data-testid="os-copy-renewal-kakao-btn"
          onClick={() => copy(message)}
        >
          <Copy size={16} aria-hidden />
          복사
        </button>
        <button
          type="button"
          data-testid="os-share-renewal-kakao-btn"
          onClick={() => share('수업 안내', message)}
        >
          <Share2 size={16} aria-hidden />
          공유
        </button>
        <button type="button" onClick={() => download('수업-안내.txt', message)}>
          <Download size={16} aria-hidden />
          저장
        </button>
      </div>
    </>
  );
}

function PracticeCards() {
  const [recipient, setRecipient] = useState('');
  const { feedback, copy, share } = useStudioActions();
  return (
    <>
      {feedback}
      <label>
        부를 이름
        <input
          value={recipient}
          placeholder="회원님"
          maxLength={36}
          onChange={(e) => setRecipient(e.target.value)}
        />
      </label>
      {SITUATIONAL_5MIN_CARE_CARDS.map((card) => {
        const text = card.buildMessageKo(recipient.trim() || '회원님');
        return (
          <details className="studio-fold" key={card.id}>
            <summary>{card.badgeKo}</summary>
            <p className="studio-preview">{text}</p>
            <div className="studio-actions">
              <button
                type="button"
                data-testid={'os-copy-care-' + card.id}
                onClick={() => copy(text)}
              >
                문구 복사
              </button>
              <button type="button" onClick={() => share(card.titleKo, text)}>
                공유
              </button>
            </div>
          </details>
        );
      })}
      <details className="studio-fold">
        <summary>영상 소개 문구</summary>
        {INSTAGRAM_3D_REELS_CAPTIONS.map((r) => (
          <div key={r.id}>
            <p className="studio-preview">{r.captionKo}</p>
            <button type="button" onClick={() => copy(r.captionKo)}>
              {r.titleKo} 복사
            </button>
          </div>
        ))}
      </details>
    </>
  );
}

const modes = { observe: '자리 메모', renewal: '수업 안내', carecards: '복습 문구' };
export function StudioMemberNotes() {
  const [mode, show] = useState<keyof typeof modes>('observe');
  return (
    <div className="studio-tool">
      <h2>자리 메모와 회원 안내</h2>
      <div className="studio-modes" role="group" aria-label="회원 도구">
        {(Object.keys(modes) as Array<keyof typeof modes>).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={mode === key}
            data-testid={'os-memsub-' + key}
            onClick={() => show(key)}
          >
            {modes[key]}
          </button>
        ))}
      </div>
      <div className="studio-section" hidden={mode !== 'observe'}>
        <SeatNotes />
      </div>
      <div className="studio-section" hidden={mode !== 'renewal'}>
        <MemberMessage />
      </div>
      <div className="studio-section" hidden={mode !== 'carecards'}>
        <PracticeCards />
      </div>
    </div>
  );
}
