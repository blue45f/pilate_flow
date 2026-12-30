import { useSyncExternalStore } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import rose from '../../assets/atelier/instructor-guide.webp';
import mint from '../../assets/atelier/instructor-mint.webp';
import oat from '../../assets/atelier/instructor-oat.webp';
import { STUDIO_INSTRUCTORS, type StudioInstructorId } from '../../data/blenderStudioGlbManifest';
import { studioInstructorStore } from '../../utils/skinnedHumanoidRetargeter';
import './instructors.css';

const choices = ['rose', 'mint', 'oat'] as const;
const portraits = { rose, mint, oat } satisfies Record<StudioInstructorId, string>;

export function InstructorPicker() {
  const { loading, active, notice } = useSyncExternalStore(
    studioInstructorStore.subscribe, studioInstructorStore.state, studioInstructorStore.state,
  );
  const current = active && active !== 'legacy' ? active : null;
  return (
    <details className="pf-instructor-picker">
      <summary>
        {current && <img src={portraits[current]} alt="" width={30} height={30} />}
        시범 강사
        {current && <span>{STUDIO_INSTRUCTORS[current].labelKo.split(' · ')[0]}</span>}
        <ChevronDown size={16} aria-hidden />
      </summary>
      <div role="group" aria-label="시범 강사 선택">
        {choices.map((id) => {
          const [name, hair] = STUDIO_INSTRUCTORS[id].labelKo.split(' · ');
          return (
            <button type="button" key={id} aria-pressed={current === id}
              onClick={() => { void studioInstructorStore.select(id); }}>
              <img src={portraits[id]} alt="" width={74} height={74} loading="lazy" />
              <strong>{name}{current === id && <Check size={15} aria-hidden />}</strong>
              <span>{hair}</span>
            </button>
          );
        })}
      </div>
      <div role="status">{loading ? '강사를 불러오고 있어요…' : notice}</div>
    </details>
  );
}
