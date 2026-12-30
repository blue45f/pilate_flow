import { useState } from 'react';
import { ArrowUpRight, ChevronDown, ExternalLink } from 'lucide-react';
import { STUDIO_INSTRUCTORS, type StudioInstructorId } from '../../data/blenderStudioGlbManifest';
import rose from '../../assets/atelier/instructor-guide.webp';
import mint from '../../assets/atelier/instructor-mint.webp';
import oat from '../../assets/atelier/instructor-oat.webp';
import './tools.css';

const guides = {
  rose: { portrait: rose, file: 'guide' },
  mint: { portrait: mint, file: 'mint' },
  oat: { portrait: oat, file: 'oat' },
} as const;

const tools = [
  {
    label: 'Google GNM Body', repository: 'google/GNM', status: '모델 제작',
    use: '몸의 비율과 관절을 잡을 때',
    note: '세 강사의 몸을 만드는 데 썼어요. 필라테스 시범에 쓸 관절 21개를 따로 구성하고, 얼굴과 머리카락, 옷은 블렌더에서 만들었습니다.',
  },
  {
    label: 'Anime Character Studio', repository: 'ycwdjb599-hub/anime-character-studio', status: '모델 검사',
    use: '돌려 보며 머리와 옷의 윤곽을 확인할 때',
    note: '완성한 파일을 다시 열어 강사마다 18개 각도에서 확인했어요. 위 회전 영상에서 옆모습과 뒷모습도 볼 수 있어요.',
  },
  {
    label: 'Mazat', repository: 'maravillalabs/mazat', status: '색상 시험',
    use: '머리카락의 그늘과 윤기를 비교할 때',
    note: '같은 갈색도 빛을 받는 정도에 따라 어떻게 달라지는지 색을 뽑아 비교했어요. 머리 모양은 직접 만든 모델을 사용합니다.',
  },
  {
    label: 'ThreadFit', repository: 'ycwdjb599-hub/ThreadFit', status: '표면 검사',
    use: '옷이나 신체 일부가 겹치는지 살펴볼 때',
    note: '620개 시범의 시작과 중간, 끝에서 양손과 팔이 머리나 몸통, 다리와 겹치는 곳을 찾았어요. 머리를 받치는 손처럼 의도한 접촉도 있어요. 옷은 몸에 맞춰 함께 움직입니다.',
  },
  {
    label: 'reverse-animate-anything', repository: 'GameFXAI/reverse-animate-anything', status: '관절 검사',
    use: '같은 동작을 여러 강사에게 적용할 때',
    note: '세 모델의 어깨와 손목 등 관절이 어떤 순서로 연결됐는지 검사했어요. 화면의 동작은 앱에서 직접 계산합니다.',
  },
  {
    label: '3D Character MoCap Pipeline', repository: 'henney1000/3d-character-mocap-pipeline', status: '파일 검사',
    use: '동작을 저장한 파일에 재생 구간이 들어 있는지 볼 때',
    note: '관절과 애니메이션을 확인하는 검사기를 실행했어요. 앱이 쓰는 강사 원본에는 재생 구간이 없어요. 동작을 선택하면 앱이 매 순간의 자세를 계산해요.',
  },
  {
    label: 'Charpipe', repository: 'bakboem/ai-3d-character-pipeline', status: '파일 검사',
    use: '휴대폰에서 불러올 모델의 크기와 구조를 살펴볼 때',
    note: '세 모델의 표면을 이루는 삼각형 수와 파일 구조를 검사했어요. 이 앱은 자체 관절 이름을 쓰므로 Mixamo와 호환되는지는 별도 확인이 필요해요.',
  },
  {
    label: 'RGB MoCap', repository: 'toyxyz/toyxyz_RGBMocap', status: '기능 비교',
    use: '영상 속 움직임을 3D 작업으로 옮길 때',
    note: '영상에서 움직임을 얻어 블렌더로 옮기는 과정을 공개 문서로 비교했어요. Windows용 프로그램은 실행하지 않았어요.',
  },
  {
    label: 'FlowHMR Windows', repository: 'xiaoerofficial021-collab/FlowHMR-Windows', status: '기능 비교',
    use: '여러 사람이 등장하는 영상에서 한 사람을 따라갈 때',
    note: '공개된 추적 방식과 실행 조건을 확인했어요. 이 앱의 카메라는 한 사람의 움직임을 기기에서 살펴보는 용도예요. Windows용 추적기는 연결하지 않았어요.',
  },
] as const;

export default function ToolsPanel() {
  const [id, setId] = useState<StudioInstructorId>('rose');
  const { file } = guides[id];
  const label = STUDIO_INSTRUCTORS[id].labelKo;

  return (
    <section className="guides-lab" aria-labelledby="tools-heading">
      <aside>
        <h1 id="tools-heading">시범 강사를 만든 과정</h1>
        <video key={file} playsInline muted controls preload="none" poster={`${import.meta.env.BASE_URL}media/atelier/${file}-cover.webp`}
          width={512} height={512} src={`${import.meta.env.BASE_URL}media/atelier/${file}-turn.mp4`}
          aria-label={`${label} 회전 영상`} />
        <div role="group" aria-label="회전 영상 선택">
          {(Object.keys(guides) as StudioInstructorId[]).map(key => (
            <button key={key} type="button" onClick={() => setId(key)} aria-pressed={key === id}>
              <img loading="lazy" src={guides[key].portrait} width="40" height="40" alt="" />
              {STUDIO_INSTRUCTORS[key].labelKo.split(' · ')[0]}
            </button>
          ))}
        </div>
        <p>{label} · 6초</p>
        <a href="https://blueowl.co.kr/editorial/ai-3d-character-free-tools-10" target="_blank" rel="noopener noreferrer">
          블루오울의 도구 9개 소개 <ArrowUpRight size={17} aria-hidden />
        </a>
      </aside>
      <div className="guides-lab__list">
        {tools.map(tool => (
          <details name="guide-source" key={tool.repository}>
            <summary>
              <span><strong>{tool.label}</strong> <small>{tool.status}</small></span>
              <span>{tool.use}</span>
              <ChevronDown aria-hidden size={17} />
            </summary>
            <p>{tool.note}</p>
            <a href={`https://github.com/${tool.repository}`} target="_blank" rel="noopener noreferrer">
              {tool.label} 원문 <ExternalLink size={15} aria-hidden />
            </a>
          </details>
        ))}
      </div>
    </section>
  );
}
