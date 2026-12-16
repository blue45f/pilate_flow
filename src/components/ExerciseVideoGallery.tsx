import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ExternalLink, ImageOff, Play, Search, X } from 'lucide-react';
import type { PilatesExercise } from '../types/pilates';
import {
  buildExerciseVideoDiscoveryLinks,
  exerciseVideoGalleryKey,
  getInstructorVideoSources,
  getExerciseVideoReferences,
  type ExerciseVideoReference,
} from '../utils/exerciseVideoReferences';
import { INSTRUCTOR_VIDEO_SOURCE_CHECKED_ON } from '../data/instructorVideoSources';
import { normalizeReferenceUrlPolicy } from '../features/referenceLinkPolicyCandidate';
import { formatSecondsToMMSS } from '../utils/sequenceEngine';
import { isStrictNoAutoplayEmbedUrl } from '../features/referenceLinkPolicyCandidate/urlPolicyEngine';
import { ExerciseVideoStudyMoments } from './ExerciseVideoStudyMoments';
import '../styles/exercise-video-gallery.css';

export interface ExerciseVideoGalleryProps {
  exercise: PilatesExercise;
  active?: boolean;
  compact?: boolean;
  initialVisible?: number;
  onSelect?: (video: ExerciseVideoReference) => void;
  onUseForNoteDraft?: (video: ExerciseVideoReference) => void;
}

export function ExerciseVideoThumbnail({
  video,
  className,
}: {
  video: Pick<ExerciseVideoReference, 'hqThumbnailUrl' | 'thumbnailUrl'>;
  className?: string;
}) {
  const [attempt, setAttempt] = useState(0);
  return attempt < 2 ? (
    <img
      src={attempt === 0 ? video.hqThumbnailUrl : video.thumbnailUrl}
      alt=""
      loading="lazy"
      decoding="async"
      width={480}
      height={270}
      className={className}
      onError={() => setAttempt((value) => value + 1)}
    />
  ) : (
    <span className="evg-thumbnail-fallback">
      <ImageOff size={26} aria-hidden="true" />
      <span>미리보기 이미지 없음</span>
    </span>
  );
}

function VideoDiscoveryLinks({ links }: Readonly<{ links: ReturnType<typeof buildExerciseVideoDiscoveryLinks> }>) {
  return (
    <div className="evg-discovery">
      <div className="evg-discovery-links">
        <a href={links.youtube} target="_blank" rel="noopener noreferrer">
          <Search size={16} aria-hidden="true" /> YouTube 검색
        </a>
        <a href={links.browser} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={16} aria-hidden="true" /> 웹 영상 검색
        </a>
      </div>
      {!links.isCatalogSearch && (
        <p className="evg-evidence-limit">내가 만든 동작 이름이나 메모는 보내지 않고 기구 이름으로만 검색해요.</p>
      )}
    </div>
  );
}

function PublisherVideoSources({
  id,
  publisherSources,
  discovery,
  hasNoSavedVideo,
}: Readonly<{
  id: string;
  publisherSources: ReturnType<typeof getInstructorVideoSources>;
  discovery: ReturnType<typeof buildExerciseVideoDiscoveryLinks>;
  hasNoSavedVideo: boolean;
}>) {
  if (!publisherSources.length && !hasNoSavedVideo) return null;
  return (
    <section className="evg-original-sources" aria-labelledby={`${id}-original-sources`}>
      <h4 id={`${id}-original-sources`}>{publisherSources.length ? '발행처 영상' : '외부 영상 찾기'}</h4>
      {publisherSources.length > 0 ? (
        <>
          <ul>
            {publisherSources.map((item) => (
              <li key={item.href}>
                <a href={item.href} target="_blank" rel="noopener noreferrer">
                  <span>
                    <small>{item.publisher} · {item.match}</small>
                    <strong>{item.title}</strong>
                  </span>
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
                <p>{item.note}</p>
              </li>
            ))}
          </ul>
          <p className="evg-evidence-limit">
            발행처 페이지 확인 <time dateTime={INSTRUCTOR_VIDEO_SOURCE_CHECKED_ON}>{INSTRUCTOR_VIDEO_SOURCE_CHECKED_ON}</time> · 실제 영상 구간·강사 검수 미확인. 재생에는 로그인이 필요할 수 있어요.
          </p>
        </>
      ) : (
        <p className="evg-evidence-limit">아래는 검색 링크예요. 결과의 자세와 기구는 직접 비교해야 해요.</p>
      )}
      {hasNoSavedVideo && <VideoDiscoveryLinks links={discovery} />}
    </section>
  );
}

function GalleryContent({
  exercise,
  compact = false,
  initialVisible = 6,
  onSelect,
  onUseForNoteDraft,
}: Readonly<ExerciseVideoGalleryProps>) {
  const videos = useMemo(() => getExerciseVideoReferences(exercise), [exercise]);
  const publisherSources = useMemo(() => getInstructorVideoSources(exercise), [exercise]);
  const discovery = useMemo(() => buildExerciseVideoDiscoveryLinks(exercise), [exercise]);
  const [region, setRegion] = useState<'all' | 'kr' | 'global'>('all');
  const [selectedId, setSelectedId] = useState(videos[0]?.videoId ?? '');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const firstPageSize = Number.isFinite(initialVisible)
    ? Math.max(3, Math.floor(initialVisible))
    : 6;
  const [visibleCount, setVisibleCount] = useState(firstPageSize);
  const id = useId();
  const playButtonRef = useRef<HTMLButtonElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const restoreFocus = useRef(false);
  const newCardFocusIndex = useRef<number | null>(null);
  const hasNamedVideo = videos.some((video) => video.relation === 'named-movement');
  const filtered = region === 'all' ? videos : videos.filter((video) => video.region === region);
  const visible = filtered.slice(0, visibleCount);
  const selected = filtered.find((video) => video.videoId === selectedId) ?? filtered[0];
  const playing = Boolean(
    selected && selected.videoId === playingId && isStrictNoAutoplayEmbedUrl(selected.embedUrl),
  );

  useEffect(() => {
    if (playing) playerRef.current?.focus({ preventScroll: true });
    else if (restoreFocus.current) {
      restoreFocus.current = false;
      playButtonRef.current?.focus({ preventScroll: true });
    }
  }, [playing]);

  useEffect(() => {
    if (newCardFocusIndex.current !== null) {
      cardRefs.current[newCardFocusIndex.current]?.focus();
      newCardFocusIndex.current = null;
    }
  }, [visibleCount]);

  useEffect(() => {
    const stop = () => {
      restoreFocus.current = false;
      setPlayingId(null);
    };
    const visibility = () => {
      if (document.hidden) stop();
    };
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', stop);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', stop);
    };
  }, []);

  const select = (video: ExerciseVideoReference) => {
    restoreFocus.current = false;
    setPlayingId(null);
    setSelectedId(video.videoId);
    onSelect?.(video);
  };
  const selectRegion = (next: typeof region) => {
    restoreFocus.current = false;
    newCardFocusIndex.current = null;
    setPlayingId(null);
    setRegion(next);
    setVisibleCount(firstPageSize);
    setSelectedId(
      (next === 'all' ? videos : videos.filter((video) => video.region === next))[0]?.videoId ?? '',
    );
  };
  const close = () => {
    restoreFocus.current = true;
    setPlayingId(null);
  };
  const moveFocus = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next =
      event.key === 'ArrowRight'
        ? (index + 1) % visible.length
        : event.key === 'ArrowLeft'
          ? (index - 1 + visible.length) % visible.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? visible.length - 1
              : -1;
    if (next < 0) return;
    event.preventDefault();
    cardRefs.current[next]?.focus();
  };

  return (
    <section
      className={`evg-gallery ${compact ? 'is-compact' : ''}`}
      aria-label={`${exercise.nameKo} 참고 영상`}
      data-testid="exercise-video-gallery"
    >
      <div className="evg-heading">
        <div>
          <h3>
            참고 영상 <span>{videos.length}</span>
          </h3>
          {videos.length > 0 && <p>{hasNamedVideo ? '제목에 같은 동작이 나오는 영상이 있어요.' : '같은 동작으로 확인된 영상은 아직 없어요. 관련 영상만 모았어요.'}</p>}
        </div>
        {videos.some((video) => video.region === 'kr') &&
          videos.some((video) => video.region === 'global') && (
            <div className="evg-filters" role="group" aria-label="영상 국가 구분 필터">
              {(['all', 'kr', 'global'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={region === value}
                  onClick={() => selectRegion(value)}
                >
                  {value === 'all' ? '전체' : value === 'kr' ? '국내 (KR)' : '해외 (Global)'}{' '}
                  {value === 'all'
                    ? videos.length
                    : videos.filter((video) => video.region === value).length}
                </button>
              ))}
            </div>
          )}
      </div>
      <PublisherVideoSources id={id} publisherSources={publisherSources} discovery={discovery} hasNoSavedVideo={videos.length === 0} />
      {!videos.length ? (
        <p
          className="evg-empty"
          role="status"
          data-testid={
            exercise.youtube.url.trim() &&
            !/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(exercise.youtube.url.trim())
              ? 'evg-invalid-url-fallback'
              : 'evg-empty-state'
          }
        >
          {exercise.youtube.url.trim() &&
          !/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(exercise.youtube.url.trim())
            ? '등록된 영상 URL 형식을 확인하지 못해 재생할 수 없습니다. 영상 없이도 시퀀스 작성과 수업 진행은 계속할 수 있습니다.'
            : '이 동작에 저장된 YouTube 참고 영상은 아직 없어요.'}
        </p>
      ) : (
        <>
          <div className="evg-grid" id={`${id}-choices`} role="group" aria-label="동작별 영상 선택">
            {visible.map((video, index) => (
              <button
                key={video.videoId}
                type="button"
                className={`evg-card ${video.videoId === selected?.videoId ? 'is-selected' : ''}`}
                aria-label={`${video.title} (${video.authorName}) 영상 선택`}
                aria-pressed={video.videoId === selected?.videoId}
                aria-controls={`${id}-selected`}
                onClick={() => select(video)}
                onKeyDown={(event) => moveFocus(event, index)}
                ref={(element) => {
                  cardRefs.current[index] = element;
                }}
                data-video-id={video.videoId}
                data-video-relation={video.relation}
              >
                <span className="evg-card-image">
                  <ExerciseVideoThumbnail video={video} />
                  <span className="evg-region">{video.region === 'kr' ? '국내' : '해외'}</span>
                  {video.videoId === selected?.videoId && (
                    <span className="evg-selected-mark">
                      <Check size={14} aria-hidden="true" />
                      선택됨
                    </span>
                  )}
                </span>
                <span className="evg-card-copy">
                  <span className="evg-relation">
                    {video.isPrimary ? '저장한 영상 · ' : ''}
                    {video.relationLabelKo}
                  </span>
                  <strong>{video.title}</strong>
                  <span className="evg-channel">{video.authorName}</span>
                </span>
              </button>
            ))}
          </div>
          {visibleCount < filtered.length && (
            <button
              type="button"
              className="evg-more"
              aria-controls={`${id}-choices`}
              onClick={() => {
                newCardFocusIndex.current = visible.length;
                setVisibleCount((value) => value + 3);
              }}
            >
              관련 영상 {Math.min(3, filtered.length - visibleCount)}개 더 보기{' '}
              <span>
                ({visible.length}/{filtered.length})
              </span>
            </button>
          )}
          {selected && (
            <div className="evg-selected" id={`${id}-selected`}>
              <div className="evg-selected-copy">
                <span className="evg-relation">
                  {selected.isPrimary ? '저장한 영상 · ' : ''}
                  {selected.relationLabelKo}
                </span>
                <h4>{selected.title}</h4>
                <p>{selected.authorName}</p>
                <p className="evg-reason">{selected.matchReasonKo}</p>
                {(() => {
                  const sourceRef = exercise.sourceReference;
                  const playbackChecked =
                    sourceRef?.verificationStatus === 'partial-playback-checked' &&
                    normalizeReferenceUrlPolicy(sourceRef.url).youtubeVideoId === selected.videoId;
                  const verificationTierLabel = playbackChecked
                    ? '일부 구간을 재생해 확인했어요.'
                    : selected.metadataStatus === 'creator-page-and-oembed'
                      ? '제작자가 올린 제목과 채널을 확인했어요.'
                      : '저장된 영상 주소가 있어요.';
                  const startSec = selected.startSec ?? 0;
                  const segmentLabel =
                    startSec > 0 || selected.endSec !== undefined
                      ? `${formatSecondsToMMSS(startSec)} ~ ${
                          selected.endSec !== undefined
                            ? formatSecondsToMMSS(selected.endSec)
                            : '끝'
                        }`
                      : '00:00 ~ 전체 (구간 미지정)';
                  const checkedDate =
                    selected.verifiedAt ?? (playbackChecked ? sourceRef.verifiedAt : undefined);
                  return (
                    <details key={selected.videoId} className="evg-source-details">
                      <summary>출처와 확인한 내용</summary>
                      <dl className="evg-provenance-meta" data-testid="evg-provenance-meta">
                        <ExerciseVideoStudyMoments videoId={selected.videoId} startSec={selected.startSec} endSec={selected.endSec} />
                        <div>
                          <dt>확인한 내용</dt>
                          <dd data-testid="evg-verification-tier">{verificationTierLabel}</dd>
                        </div>
                        <div>
                          <dt>구간</dt>
                          <dd>{segmentLabel}</dd>
                        </div>
                        <div>
                          <dt>출처 · URL</dt>
                          <dd>
                            {selected.authorName} · <code>{selected.watchUrl}</code>
                          </dd>
                        </div>
                        {checkedDate && (
                          <div>
                            <dt>확인일</dt>
                            <dd>{checkedDate}</dd>
                          </div>
                        )}
                      </dl>
                    </details>
                  );
                })()}
              </div>
              {playing && (
                <div
                  ref={playerRef}
                  tabIndex={-1}
                  className="evg-player"
                  role="region"
                  aria-label={`${selected.title} 인베드 플레이어`}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      event.preventDefault();
                      event.stopPropagation();
                      close();
                    }
                  }}
                >
                  <div className="evg-player-bar">
                    <span>선택한 영상</span>
                    <button type="button" onClick={close} aria-label="인베드 플레이어 닫기">
                      <X size={16} aria-hidden="true" />
                      영상 닫기
                    </button>
                  </div>
                  <div className="evg-player-frame">
                    <iframe
                      key={`${selected.videoId}:${selected.startSec}:${selected.endSec ?? ''}`}
                      src={selected.embedUrl}
                      title={`${selected.title} - ${selected.authorName}`}
                      allow="encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  </div>
                </div>
              )}
              <div className="evg-actions">
                {!playing && (
                  <button
                    type="button"
                    className="evg-play"
                    ref={playButtonRef}
                    aria-label={`${selected.title} (${selected.authorName}) 인베드 영상 불러오기`}
                    onClick={() => {
                      if (!document.hidden) setPlayingId(selected.videoId);
                    }}
                  >
                    <Play size={16} aria-hidden="true" />
                    영상 열기
                  </button>
                )}
                <a href={selected.watchUrl} target="_blank" rel="noopener noreferrer">
                  YouTube 원본 <ExternalLink size={14} aria-hidden="true" />
                </a>
                {onUseForNoteDraft && (
                  <button type="button" onClick={() => onUseForNoteDraft(selected)}>
                    이 영상을 수업 메모에 담기
                  </button>
                )}
              </div>
              <p className="evg-review-note">
                제목과 기구를 보고 고른 영상이에요. 시작 자세와 동작 순서가 같은지 살펴보세요.
              </p>
            </div>
          )}
        </>
      )}
      {videos.length > 0 && (
        <details className="evg-original-sources evg-discovery-more">
          <summary>외부 영상 더 찾기</summary>
          <p className="evg-evidence-limit">검색 결과는 앱의 동작이나 세팅과 다를 수 있어요.</p>
          <VideoDiscoveryLinks links={discovery} />
        </details>
      )}
    </section>
  );
}

/** Hidden, changed or edited subjects discard playback. Selection never edits the saved clip. */
export function ExerciseVideoGallery({ active = true, ...props }: Readonly<ExerciseVideoGalleryProps>) {
  return active ? (
    <GalleryContent key={exerciseVideoGalleryKey(props.exercise)} {...props} />
  ) : null;
}
