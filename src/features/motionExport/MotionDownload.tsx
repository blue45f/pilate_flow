import { Download } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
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
  const { active, loading } = useSyncExternalStore(
    studioInstructorStore.subscribe, studioInstructorStore.state, studioInstructorStore.state,
  );
  const source = studioInstructorStore.current();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const request = useRef(0);

  useEffect(() => {
    setBusy(false);
    setNotice('');
    return () => { ++request.current; };
  }, [exercise.id, active, source]);

  if (!hasDedicated3DExerciseRig(exercise) || !matchesRegisteredInstructions(exercise)) return null;

  const ready = !loading && !!source?.hasGuideBindPose && !!source.guideSourceGlb?.byteLength;
  async function startDownload() {
    if (!ready || busy || !source || !active) return;
    const run = ++request.current;
    const current = () => request.current === run && source === studioInstructorStore.current();
    setNotice('');
    setBusy(true);
    try {
      const [tools, apparatus] = await Promise.all([
        import('./index'),
        getCachedApparatusDynamicAsset() ?? preloadApparatusDynamicGlb(),
      ]);
      if (!current()) return;
      if (!apparatus) {
        setNotice('기구를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
        return;
      }
      const bytes = await tools.exportStudioMotionGlb(exercise, source, { apparatus });
      if (!current()) return;
      saveLocally(bytes, `pilates-${exercise.id}-${active}.glb`);
      setNotice('다운로드를 시작했어요. Blender에서 파일을 가져온 뒤 재생해 보세요.');
    } catch {
      if (current()) setNotice('동작 파일을 만들지 못했어요. 강사를 다시 선택해 보세요.');
    } finally {
      if (current()) setBusy(false);
    }
  }

  return (
    <details className="studio-motion-file">
      <summary><Download size={16} aria-hidden /> 3D 동작 저장</summary>
      <div>
        <p>선택한 강사의 시범 한 번을 기본 방향과 속도로 저장해요. 기구 본체는 들어가고, 줄·스프링·점프보드·소도구와 카메라 기록은 빠져요.</p>
        <button type="button" onClick={startDownload} disabled={!ready || busy}>
          {busy ? '파일 만드는 중…' : loading ? '강사 불러오는 중…' : '동작 파일 받기 (.glb)'}
        </button>
        <span role="status">{!loading && !ready ? '먼저 강사 한 명을 선택해 주세요.' : notice}</span>
      </div>
    </details>
  );
}
