import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { STUDIO_INSTRUCTORS } from '../../data/blenderStudioGlbManifest';
import { parseSkinnedHumanoidGlb } from '../../utils/skinnedHumanoidRetargeter';
import { createInstructorStore, instructorUrl, readInstructorPreference } from './instructorStore';

const asset = (v: number) => new Response(new Uint8Array([v]));
const failed = () => new Response(null, { status: 503 });
const decode = (bytes: ArrayBuffer) => {
  const id = new Uint8Array(bytes)[0];
  if (!id) throw new Error('Broken model');
  return { id };
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.removeItem('pilates-flow.studio.instructor.v1');
});

describe('시범 강사 선택', () => {
  it('여러 화면이 같은 모델을 한 번만 불러오고 바뀐 선택을 재시작 후에도 기억한다', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(asset(1)).mockResolvedValueOnce(asset(2))
      .mockResolvedValueOnce(asset(3));
    vi.stubGlobal('fetch', fetch);
    const store = createInstructorStore(decode);
    const first = store.load();
    expect(first).toBe(store.load());
    expect(first).toBe(store.select('rose'));
    await first;
    expect(fetch).toHaveBeenCalledTimes(1);
    await store.select('mint');
    expect(store.state().active).toBe('mint');
    expect(store.current()?.id).toBe(2);
    expect(readInstructorPreference()).toBe('mint');
    const reopened = createInstructorStore(decode);
    await reopened.load();
    expect(reopened.state().active).toBe('mint');
    expect(fetch).toHaveBeenLastCalledWith(instructorUrl('mint'));
  });

  it('늦게 도착한 이전 응답으로 현재 강사를 바꾸지 않는다', async () => {
    let release!: (r: Response) => void;
    const slow = new Promise<Response>((resolve) => { release = resolve; });
    vi.stubGlobal('fetch', vi.fn().mockReturnValueOnce(slow).mockResolvedValueOnce(asset(3)));
    const store = createInstructorStore(decode);
    const earlier = store.select('mint');
    await store.select('oat');
    release(asset(2));
    await earlier;
    expect(store.state()).toMatchObject({ active: 'oat', loading: null, notice: '' });
    expect(store.current()?.id).toBe(3);
    expect(readInstructorPreference()).toBe('oat');
  });

  it('깨진 파일이나 오프라인에서는 현재 시범을 유지한다', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(asset(1))
      .mockResolvedValueOnce(asset(0)).mockRejectedValueOnce(new Error('offline')));
    const store = createInstructorStore(decode);
    await store.load();
    for (const id of ['mint', 'oat'] as const) {
      await store.select(id);
      expect(store.state()).toMatchObject({ active: 'rose', loading: null });
      expect(store.state().notice).toMatch(/다시/);
      expect(store.current()?.id).toBe(1);
    }
  });

  it('선호 강사를 읽지 못하면 기본 모델과 이전 버전을 순서대로 시도한다', async () => {
    localStorage.setItem('pilates-flow.studio.instructor.v1', 'mint');
    const fetch = vi.fn().mockResolvedValueOnce(failed()).mockResolvedValueOnce(failed())
      .mockResolvedValueOnce(asset(4));
    vi.stubGlobal('fetch', fetch);
    const store = createInstructorStore(decode);
    await store.load();
    expect(fetch.mock.calls.map((args) => args[0])).toEqual([
      instructorUrl('mint'), instructorUrl('rose'), instructorUrl('legacy'),
    ]);
    expect(store.state().active).toBe('legacy');
    expect(store.state().notice).toMatch(/다른 강사/);
    expect(readInstructorPreference()).toBe('mint');
  });

  it('초기 모델 실패는 기본 모형 안내를 표시하고 선호 강사는 건드리지 않는다', async () => {
    localStorage.setItem('pilates-flow.studio.instructor.v1', 'mint');
    const fetch = vi.fn().mockImplementation(async () => failed());
    vi.stubGlobal('fetch', fetch);
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const store = createInstructorStore(decode);
    expect(await store.load()).toBeNull();
    expect(store.state()).toMatchObject({ active: null, loading: null });
    expect(store.state().notice).toContain('기본 모형');
    expect(setItem).not.toHaveBeenCalled();
    expect(readInstructorPreference()).toBe('mint');
  });

  it('저장 공간을 쓸 수 없어도 강사 선택과 해제가 동작한다', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(asset(2)));
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    const store = createInstructorStore(decode);
    const update = vi.fn();
    const unsubscribe = store.subscribe(update);
    await store.select('mint');
    expect(store.state().active).toBe('mint');
    expect(store.state().notice).toMatch(/이 탭/);
    expect(update).toHaveBeenCalledTimes(2);
    unsubscribe();
    store.reset(null);
    expect(update).toHaveBeenCalledTimes(2);
    expect(store.current()).toBeNull();
  });

  it.each(Object.values(STUDIO_INSTRUCTORS))('$fileName 머리 장식과 옷의 관절 연결이 섞이지 않는다', (meta) => {
    const buffer = readFileSync(resolve(import.meta.dirname, '../../../public', meta.url.slice(1)));
    const model = parseSkinnedHumanoidGlb(Uint8Array.from(buffer).buffer);
    expect(model.hasGuideBindPose).toBe(true);
    expect(model.vertexCount).toBe(meta.vertices);
    const head = model.jointIndexByName.get('Head')!;
    const stray: number[] = [];
    let maxError = 0;
    let headVertices = 0;
    for (let i = 0; i < model.vertexCount; i++) {
      let sum = 0;
      for (let j = i * 4; j < i * 4 + 4; j++) {
        sum += model.weights[j];
        if (model.joints[j] !== head || model.weights[j] < .95) continue;
        headVertices++;
        if (model.positions[3 * i + 1] < 1.25) stray.push(i);
      }
      maxError = Math.max(maxError, Math.abs(1 - sum));
    }
    expect(headVertices).toBeGreaterThan(1000);
    expect(maxError).toBeLessThan(.001);
    expect(stray).toEqual([]);
  });
});
