import { useId, useState } from 'react';
import { ArrowUpRight, BookOpenText, ChevronDown, Film } from 'lucide-react';
import type { PilatesExercise } from '../../types/pilates';
import { findExerciseVideos, PUBLIC_VIDEO_ACCESS_LABELS, type PublicVideo } from '../publicVideos';
import { VIDEO_APPARATUS } from '../publicVideos/catalog';
import { findExerciseStudies, type ExerciseStudy } from '../pilatesResearch';
import StudyComparison from '../pilatesResearch/StudyComparison';
import './exercise-references.css';

const previewCount = 2;
interface LinkedData {
  exerciseId: string;
  videos: readonly PublicVideo[];
  papers: readonly ExerciseStudy[];
}

function RoomLink({ section }: { section?: 'studies' | 'videos' }) {
  const href = section ? '?view=research&section=' + section : '?view=research';
  return (
    <a
      className="exercise-ref-room"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="자료실 열기 · 새 창"
    >
      <BookOpenText size={17} aria-hidden />
      자료실 열기
      <ArrowUpRight size={15} aria-hidden />
    </a>
  );
}

function Demo({ video }: { video: PublicVideo }) {
  const gear = video.apparatus
    .map((key) => VIDEO_APPARATUS[key])
    .filter((name) => !video.title.includes(name));
  const title = [...gear, video.title].join(' · ');
  const credit = [video.provider, video.instructor, PUBLIC_VIDEO_ACCESS_LABELS[video.access]]
    .filter(Boolean)
    .join(' · ');
  return (
    <a
      className="exercise-ref-demo"
      href={video.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={title + ' 시범 안내 · ' + credit + ' · 새 창'}
    >
      <Film size={18} aria-hidden />
      <span>
        {title}
        <small>{credit}</small>
      </span>
      <ArrowUpRight size={16} aria-hidden />
    </a>
  );
}

function Paper({
  entry,
  exerciseId,
  expanded,
  onToggle,
}: {
  entry: ExerciseStudy;
  exerciseId: string;
  expanded: boolean;
  onToggle: () => void;
}) {
  const id = useId();
  const { study, relation } = entry;
  return (
    <article className="exercise-ref-paper">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={expanded ? id : undefined}
        onClick={onToggle}
      >
        <span className="exercise-ref-relation" data-relation={relation}>
          {relation === 'direct' ? '직접 연구' : '관련 연구'}
        </span>
        <span>
          {study.title}
          <small>
            {study.author} · {study.year}
          </small>
        </span>
        <ChevronDown size={16} aria-hidden />
      </button>
      {expanded && (
        <div className="exercise-ref-study" id={id}>
          <p className="exercise-ref-context">
            {relation === 'direct'
              ? '이 동작을 같은 기구에서 살펴본 연구입니다.'
              : '비슷한 동작을 다룬 연구입니다. 기구나 자세가 다를 수 있어요.'}
          </p>
          <StudyComparison
            study={study}
            directExerciseId={relation === 'direct' ? exerciseId : undefined}
          />
        </div>
      )}
    </article>
  );
}

function ReferenceList({ exerciseId, videos, papers }: LinkedData) {
  const [all, setAll] = useState(false);
  const [current, setCurrent] = useState('');
  const shown = all ? papers : papers.slice(0, previewCount);
  const id = useId();
  return (
    <div className="exercise-ref-list">
      {videos.length > 0 && (
        <div className="exercise-ref-videos">
          {videos.map((video) => (
            <Demo key={video.id} video={video} />
          ))}
          {videos.some((video) => video.access !== 'free') && (
            <p>재생하려면 로그인이나 구독이 필요할 수 있어요.</p>
          )}
        </div>
      )}
      <div id={id}>
        {shown.map((entry) => (
          <Paper
            key={entry.study.id}
            entry={entry}
            exerciseId={exerciseId}
            expanded={current === entry.study.id}
            onToggle={() => setCurrent(current === entry.study.id ? '' : entry.study.id)}
          />
        ))}
      </div>
      <div className="exercise-ref-actions">
        {papers.length > previewCount && (
          <button
            type="button"
            aria-expanded={all}
            aria-controls={id}
            onClick={() => {
              if (all && papers.slice(previewCount).some(({ study }) => study.id === current))
                setCurrent('');
              setAll(!all);
            }}
          >
            {all ? '목록 접기' : '논문 ' + (papers.length - previewCount) + '편 더 보기'}
            <ChevronDown size={16} aria-hidden />
          </button>
        )}
        <RoomLink section={papers.length ? 'studies' : 'videos'} />
      </div>
    </div>
  );
}

function LinkedReferences({ exerciseId, videos, papers }: LinkedData) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const direct = papers.filter((entry) => entry.relation === 'direct').length;
  const research = direct === 0 ? '관련 연구' : direct === papers.length ? '직접 연구' : '논문';
  const summary = [
    videos.length && '동작 시범 ' + videos.length + '개',
    papers.length && research + ' ' + papers.length + '편',
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <section className="exercise-references" aria-label="동작 참고 자료">
      <button
        type="button"
        className="exercise-ref-toggle"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
      >
        <BookOpenText size={18} aria-hidden />
        <span>{summary}</span>
        <ChevronDown size={18} aria-hidden />
      </button>
      {open && (
        <div id={id}>
          <ReferenceList exerciseId={exerciseId} videos={videos} papers={papers} />
        </div>
      )}
    </section>
  );
}

export default function ExerciseReferences({ exercise }: { exercise: PilatesExercise }) {
  const videos = findExerciseVideos(exercise);
  const papers = findExerciseStudies(exercise);
  if (!videos.length && !papers.length)
    return (
      <div className="exercise-references">
        <RoomLink />
      </div>
    );
  return (
    <LinkedReferences key={exercise.id} exerciseId={exercise.id} videos={videos} papers={papers} />
  );
}
