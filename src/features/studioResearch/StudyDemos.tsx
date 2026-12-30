import { ArrowUpRight } from 'lucide-react';
import {
  PUBLIC_VIDEO_ACCESS_LABELS,
  PUBLIC_VIDEO_PAGES,
  VIDEO_APPARATUS,
  type PublicVideoPage,
} from '../publicVideos/catalog';

function DemoLink({ video }: { video: PublicVideoPage }) {
  const apparatus = VIDEO_APPARATUS[video.apparatus[0]];
  const title = video.title.includes(apparatus) ? video.title : apparatus + ' · ' + video.title;
  const access = PUBLIC_VIDEO_ACCESS_LABELS[video.access];
  return (
    <a
      href={video.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={[title, video.provider, access, '새 창'].join(' · ')}
    >
      <span>
        <strong>{title}</strong>
        <small>
          {video.provider} · {access}
        </small>
      </span>
      <ArrowUpRight size={16} aria-hidden />
    </a>
  );
}

export default function StudyDemos({ pageIds }: { pageIds: ReadonlySet<string> }) {
  const videos = PUBLIC_VIDEO_PAGES.filter(
    ({ id, kind }) => kind === 'exercise' && pageIds.has(id),
  );
  if (!videos.length) return null;
  const remaining = videos.slice(2);
  return (
    <>
      <dt>동작 시범</dt>
      <dd className="research-study-demos">
        <p>실험 때와 기구 설정이나 동작 범위가 다를 수 있어요.</p>
        {videos.slice(0, 2).map((video) => (
          <DemoLink video={video} key={video.id} />
        ))}
        {!!remaining.length && (
          <details>
            <summary>시범 {remaining.length}개 더 보기</summary>
            {remaining.map((video) => (
              <DemoLink video={video} key={video.id} />
            ))}
          </details>
        )}
      </dd>
    </>
  );
}
