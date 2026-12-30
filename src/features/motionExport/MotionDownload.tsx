import { Download } from 'lucide-react';
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { hasDedicated3DExerciseRig } from '../../data/universal3dExerciseRigs';
import type { PilatesExercise } from '../../types/pilates';
import {
  getCachedApparatusDynamicAsset,
  preloadApparatusDynamicGlb,
} from '../../utils/apparatusDynamicGlbLoader';
import { studioInstructorStore } from '../../utils/skinnedHumanoidRetargeter';
import { matchesRegisteredInstructions } from '../exerciseTheory/demonstration';
import './motion-download.css';

function saveLocally(bytes: Uint8Array<ArrayBuffer>, filename: string) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'model/gltf-binary' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    // Safari may not consume the object URL synchronously.
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
}

export function MotionDownload({ exercise }: { exercise: PilatesExercise }) {
  if (!hasDedicated3DExerciseRig(exercise) || !matchesRegisteredInstructions(exercise)) return null;

  return (
    <details className="studio-motion-file">
      <summary>
        <Download size={16} aria-hidden /> 3D 동작 저장
      </summary>
      <div>
        <p>
          선택한 강사의 시범 한 번을 기본 방향과 속도로 저장해요. 기구 본체는 들어가고,
          줄·스프링·점프보드·소도구와 카메라 기록은 빠져요.
        </p>
        <DownloadAction key={exercise.id} exercise={exercise} />
      </div>
    </details>
  );
}

function DownloadAction({ exercise }: { exercise: PilatesExercise }) {
  const selection = useSyncExternalStore(
    studioInstructorStore.subscribe,
    studioInstructorStore.state,
    studioInstructorStore.state,
  );
  const { active, loading } = selection;
  const source = studioInstructorStore.current();
  const [job, setJob] = useState<{
    selection: typeof selection;
    busy: boolean;
    notice: string;
  } | null>(null);
  const mounted = useRef(false);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Each instructor selection publishes a new snapshot, even when reloading the same model.
  const { busy, notice } = job?.selection === selection ? job : { busy: false, notice: '' };
  const ready =
    !!active && !loading && !!source?.hasGuideBindPose && !!source.guideSourceGlb?.byteLength;
  async function startDownload() {
    if (!ready || busy || !source || !active) return;
    const current = () => mounted.current && selection === studioInstructorStore.state();
    const finish = (message: string) => {
      if (current()) setJob({ selection, busy: false, notice: message });
    };
    setJob({ selection, busy: true, notice: '' });
    try {
      const [tools, apparatus] = await Promise.all([
        import('./index'),
        getCachedApparatusDynamicAsset() ?? preloadApparatusDynamicGlb(),
      ]);
      if (!current()) return;
      if (!apparatus) {
        finish('기구를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
        return;
      }
      const bytes = await tools.exportStudioMotionGlb(exercise, source, { apparatus });
      if (!current()) return;
      saveLocally(bytes, `pilates-${exercise.id}-${active}.glb`);
      finish('다운로드를 시작했어요. Blender에서 파일을 가져온 뒤 재생해 보세요.');
    } catch {
      finish('동작 파일을 만들지 못했어요. 강사를 다시 선택해 보세요.');
    }
  }

  return (
    <>
      <button type="button" onClick={startDownload} disabled={!ready || busy}>
        {busy ? '파일 만드는 중…' : loading ? '강사 불러오는 중…' : '동작 파일 받기 (.glb)'}
      </button>
      <span role="status">{!loading && !ready ? '먼저 강사 한 명을 선택해 주세요.' : notice}</span>
    </>
  );
}
