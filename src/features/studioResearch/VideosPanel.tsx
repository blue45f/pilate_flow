import { ArrowUpRight } from 'lucide-react';
import {
  filterPublicVideoPages,
  PUBLIC_VIDEO_KIND_LABELS,
  PUBLIC_VIDEO_ACCESS_LABELS,
  PUBLIC_VIDEO_PROVIDERS,
  VIDEO_APPARATUS,
  type PublicVideoPage,
} from '../publicVideos/catalog';
import { paginate, type PanelProps } from './navigation';
import { Empty, Intro, Pagination, ResultCount, SearchBar } from './parts';

const accessTypes = Object.keys(PUBLIC_VIDEO_ACCESS_LABELS) as PublicVideoPage['access'][];
const accessOptions = {
  ...PUBLIC_VIDEO_ACCESS_LABELS,
  subscription: '유료 구독',
  plan: '구독 제공처',
};
const devices = Object.keys(VIDEO_APPARATUS) as (keyof typeof VIDEO_APPARATUS)[];
const kinds = Object.keys(PUBLIC_VIDEO_KIND_LABELS) as PublicVideoPage['kind'][];

function VideoLink({ video }: { video: PublicVideoPage }) {
  const gear = video.apparatus.map((device) => VIDEO_APPARATUS[device]);
  const setup = [...gear, ...video.props].join(' · ');
  return (
    <a
      className="research-row"
      target="_blank"
      rel="noopener noreferrer"
      href={video.url}
      aria-label={[
        video.title,
        setup,
        video.instructor,
        video.provider,
        PUBLIC_VIDEO_KIND_LABELS[video.kind],
        PUBLIC_VIDEO_ACCESS_LABELS[video.access],
        '안내 페이지 열기 · 새 창',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className="research-kind">
        {PUBLIC_VIDEO_KIND_LABELS[video.kind]}
        {setup && <span>{setup}</span>}
      </span>
      <span className="research-title">{video.title}</span>
      <span className="research-meta">
        {[video.provider, video.instructor].filter(Boolean).join(' · ')}
        <span className="research-access">{PUBLIC_VIDEO_ACCESS_LABELS[video.access]}</span>
      </span>
      <ArrowUpRight size={18} aria-hidden />
    </a>
  );
}

export default function VideosPanel(route: PanelProps) {
  const { params, change } = route;
  const access = accessTypes.find((value) => value === params.get('access'));
  const kind = kinds.find((value) => value === params.get('kind'));
  const provider = PUBLIC_VIDEO_PROVIDERS.find((value) => value === params.get('provider'));
  const apparatus = devices.find((value) => value === params.get('apparatus'));
  const filtered = filterPublicVideoPages({
    query: params.get('q') ?? '',
    kind,
    provider,
    access,
    apparatus,
  });
  const results = paginate(filtered, params, 16);
  return (
    <section className="research-videos">
      <Intro
        title="영상 자료"
        guide="동작 시범부터 수업, 기구 관리까지 찾아보세요."
        image="/images/atelier-editorial/atelier-reformer-sunlit.webp"
      />
      <SearchBar {...route} label="동작, 소도구, 강사 검색">
        <select
          aria-label="영상 종류"
          value={kind ?? ''}
          onChange={(event) => change({ kind: event.target.value })}
        >
          <option value="">모든 종류</option>
          {kinds.map((key) => (
            <option key={key} value={key}>
              {PUBLIC_VIDEO_KIND_LABELS[key]}
            </option>
          ))}
        </select>
        <select
          aria-label="기구"
          value={apparatus ?? ''}
          onChange={(event) => change({ apparatus: event.target.value })}
        >
          <option value="">모든 기구</option>
          {devices.map((key) => (
            <option key={key} value={key}>
              {VIDEO_APPARATUS[key]}
            </option>
          ))}
        </select>
        <select
          aria-label="영상 제공처"
          value={provider ?? ''}
          onChange={(event) => change({ provider: event.target.value })}
        >
          <option value="">모든 제공처</option>
          {PUBLIC_VIDEO_PROVIDERS.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select
          aria-label="시청 조건"
          value={access ?? ''}
          onChange={(event) => change({ access: event.target.value })}
        >
          <option value="">시청 조건</option>
          {accessTypes.map((key) => (
            <option key={key} value={key}>
              {accessOptions[key]}
            </option>
          ))}
        </select>
      </SearchBar>
      <ResultCount
        count={filtered.length}
        unit="개"
        note={
          access === 'free'
            ? '제공처가 무료로 안내한 시범이에요. 시청 조건은 바뀔 수 있어요.'
            : '제공처에 따라 로그인이나 구독이 필요해요. 시청 조건은 바뀔 수 있어요.'
        }
      />
      {!filtered.length && <Empty change={change} />}
      <div className="research-list">
        {results.items.map((video) => (
          <article className="research-entry" key={video.id}>
            <VideoLink video={video} />
          </article>
        ))}
      </div>
      <Pagination {...results} change={change} />
    </section>
  );
}
