import type { ReactNode, Ref } from 'react';
import { ChevronDown } from 'lucide-react';
import { CANONICAL_BLOCKS, POSITION_LABELS } from '../data/pilatesCatalog';
import { EQUIPMENT_OPTIONS, PROP_OPTIONS, getEquipmentFamily } from '../data/equipmentCatalog';
import type { BodyPosition, ClassBlockCategory, PilatesExercise, PropType } from '../types/pilates';
import '../styles/exercise-note-fields.css';

interface FieldsProps {
  draft: PilatesExercise;
  onChange: (draft: PilatesExercise) => void;
  editorRef: Ref<HTMLDivElement>;
  showVideo: boolean;
  children: ReactNode;
}

export function ExerciseNoteFields({
  draft,
  onChange,
  editorRef,
  showVideo,
  children,
}: FieldsProps) {
  const update = <K extends keyof PilatesExercise>(key: K, value: PilatesExercise[K]) =>
    onChange({ ...draft, [key]: value });
  const equipment = draft.requiredEquipment ?? [draft.apparatus];
  const updateEquipment = (id: string) => {
    const next = equipment.includes(id)
      ? equipment.filter((item) => item !== id)
      : [...equipment, id];
    onChange({
      ...draft,
      requiredEquipment: next,
      apparatus: getEquipmentFamily(next[0] || '') || draft.apparatus,
    });
  };
  const updateProps = (id: PropType) =>
    update(
      'props',
      draft.props.includes(id)
        ? draft.props.filter((item) => item !== id)
        : id === 'none'
          ? ['none']
          : [...draft.props.filter((item) => item !== 'none'), id],
    );
  return (
    <div className="exercise-note-fields" ref={editorRef}>
      <div className="exercise-note-writing">
        <label className="form-field clipper-full-field">
          <span>수업에서 건넬 말</span>
          <textarea
            data-review-field="cues"
            value={draft.cues.join('\n')}
            onChange={(event) => update('cues', event.target.value.split('\n'))}
            placeholder="한 줄에 한 문장씩 적어 주세요."
            rows={3}
          />
        </label>
        <label className="form-field clipper-full-field">
          <span>호흡</span>
          <textarea
            value={draft.breathPattern}
            onChange={(event) => update('breathPattern', event.target.value)}
            rows={2}
          />
        </label>
        <label className="form-field clipper-full-field">
          <span>주의할 점</span>
          <textarea
            data-review-field="precautions"
            value={draft.precautions}
            onChange={(event) => update('precautions', event.target.value)}
            rows={2}
          />
        </label>
      </div>
      {children}
      <details className="exercise-note-more" data-note="settings">
        <summary>
          이름과 수업 설정 <ChevronDown size={16} aria-hidden />
        </summary>
        <div className="library-form-grid">
          <label className="form-field">
            <span>동작 이름</span>
            <input
              value={draft.nameKo}
              onChange={(event) => update('nameKo', event.target.value)}
              maxLength={160}
            />
          </label>
          <label className="form-field">
            <span>영문 이름</span>
            <input
              value={draft.nameEn}
              onChange={(event) => update('nameEn', event.target.value)}
              maxLength={160}
            />
          </label>
        </div>
        <div className="library-form-grid">
          <label className="form-field">
            <span>난이도</span>
            <select
              value={draft.level}
              onChange={(event) => update('level', event.target.value as PilatesExercise['level'])}
            >
              <option value="1.0">기초 · 1.0</option>
              <option value="1.5">중급 · 1.5</option>
              <option value="2.0">심화 · 2.0</option>
            </select>
          </label>
          <label className="form-field">
            <span>기본 시간(분, 양쪽 포함)</span>
            <input
              type="number"
              min={0.5}
              max={20}
              step={0.5}
              value={draft.defaultDurationMin}
              onChange={(event) => update('defaultDurationMin', Number(event.target.value))}
            />
          </label>
          <label className="form-field">
            <span>수업 구간</span>
            <select
              value={draft.blockCategory}
              onChange={(event) =>
                update('blockCategory', event.target.value as ClassBlockCategory)
              }
            >
              {CANONICAL_BLOCKS.map((block) => (
                <option key={block.category} value={block.category}>
                  {block.nameKo}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>시작 자세</span>
            <select
              value={draft.bodyPosition}
              onChange={(event) => update('bodyPosition', event.target.value as BodyPosition)}
            >
              {Object.entries(POSITION_LABELS).map(([id, meta]) => (
                <option key={id} value={id}>
                  {meta.ko}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>운동 부위(쉼표로 구분)</span>
            <input
              value={draft.targetMuscles.join(', ')}
              onChange={(event) =>
                update(
                  'targetMuscles',
                  event.target.value
                    .split(',')
                    .map((item) => item.trim())
                    .filter(Boolean),
                )
              }
            />
          </label>
          <label className="form-field">
            <span>속도</span>
            <select
              value={draft.tempo || ''}
              onChange={(event) =>
                update(
                  'tempo',
                  event.target.value ? (event.target.value as PilatesExercise['tempo']) : undefined,
                )
              }
            >
              <option value="">미지정</option>
              <option value="slow-precise">천천히</option>
              <option value="moderate-flow">보통</option>
              <option value="athletic-burn">빠르게</option>
            </select>
          </label>
        </div>
        <label className="local-review-consent">
          <input
            type="checkbox"
            checked={draft.isUnilateral}
            onChange={(event) => update('isUnilateral', event.target.checked)}
          />
          왼쪽과 오른쪽을 나누어 진행해요.
        </label>
      </details>
      <details className="exercise-note-more" data-note="gear">
        <summary>
          기구와 소도구 <ChevronDown size={16} aria-hidden />
        </summary>
        <fieldset>
          <legend>기구</legend>
          <div className="library-multi-chips">
            {EQUIPMENT_OPTIONS.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={equipment.includes(item.id)}
                className={equipment.includes(item.id) ? 'selected' : ''}
                onClick={() => updateEquipment(item.id)}
              >
                {item.labelKo}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>소도구</legend>
          <div className="library-multi-chips">
            {PROP_OPTIONS.map((item) => (
              <button
                type="button"
                key={item.id}
                aria-pressed={draft.props.includes(item.id)}
                className={draft.props.includes(item.id) ? 'selected' : ''}
                onClick={() => updateProps(item.id)}
              >
                {item.labelKo}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="library-form-grid">
          <label className="form-field">
            <span>스프링과 기구 설정</span>
            <input
              value={draft.springs}
              onChange={(event) => update('springs', event.target.value)}
              maxLength={240}
            />
          </label>
          <label className="form-field">
            <span>박스</span>
            <select
              value={draft.box}
              onChange={(event) => update('box', event.target.value as PilatesExercise['box'])}
            >
              <option value="none">사용 안 함</option>
              <option value="long-box">롱박스</option>
              <option value="short-box">숏박스</option>
            </select>
          </label>
          <label className="form-field">
            <span>풋바</span>
            <select
              value={draft.footbar}
              onChange={(event) =>
                update('footbar', event.target.value as PilatesExercise['footbar'])
              }
            >
              <option value="none">해당 없음</option>
              <option value="down">내림</option>
              <option value="low">낮음</option>
              <option value="mid">중간</option>
              <option value="high">높음</option>
            </select>
          </label>
          <label className="form-field">
            <span>머리 받침</span>
            <select
              value={draft.headrest}
              onChange={(event) =>
                update('headrest', event.target.value as PilatesExercise['headrest'])
              }
            >
              <option value="flat">평평하게</option>
              <option value="up">올림</option>
              <option value="down">내림</option>
            </select>
          </label>
        </div>
      </details>
      <details className="exercise-note-more" data-note="layers">
        <summary>
          난이도별 설명 <ChevronDown size={16} aria-hidden />
        </summary>
        <div className="library-form-grid">
          {(['easy', 'standard', 'hard'] as const).map((layer) => (
            <label className="form-field clipper-full-field" key={layer}>
              <span>
                {layer === 'easy' ? '조금 쉽게' : layer === 'standard' ? '기본' : '더 어렵게'}
              </span>
              <textarea
                value={draft.layers[layer]}
                onChange={(event) =>
                  update('layers', { ...draft.layers, [layer]: event.target.value })
                }
                rows={2}
              />
            </label>
          ))}
        </div>
      </details>
      <details className="exercise-note-more" data-note="video" open={showVideo}>
        <summary>
          참고 영상과 재생 구간 <ChevronDown size={16} aria-hidden />
        </summary>
        <div className="library-form-grid">
          <label className="form-field clipper-full-field">
            <span>유튜브 주소(선택)</span>
            <input
              type="url"
              value={draft.youtube.url}
              onChange={(event) => update('youtube', { ...draft.youtube, url: event.target.value })}
            />
          </label>
          <label className="form-field">
            <span>채널 이름</span>
            <input
              value={draft.youtube.channelName}
              onChange={(event) =>
                update('youtube', { ...draft.youtube, channelName: event.target.value })
              }
            />
          </label>
          <label className="form-field">
            <span>시작(초)</span>
            <input
              type="number"
              min={0}
              step={1}
              value={draft.youtube.startSec}
              onChange={(event) =>
                update('youtube', { ...draft.youtube, startSec: Number(event.target.value) })
              }
            />
          </label>
          <label className="form-field">
            <span>끝(초, 선택)</span>
            <input
              type="number"
              min={0}
              step={1}
              value={draft.youtube.endSec ?? ''}
              placeholder="미지정"
              onChange={(event) => {
                const raw = event.target.value.trim();
                const nextYoutube = { ...draft.youtube };
                if (raw === '') {
                  delete nextYoutube.endSec;
                } else {
                  nextYoutube.endSec = Number(raw);
                }
                update('youtube', nextYoutube);
              }}
            />
          </label>
        </div>
      </details>
    </div>
  );
}
