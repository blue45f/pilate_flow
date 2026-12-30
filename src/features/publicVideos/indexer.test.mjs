import { describe, expect, it } from 'vitest';
import { identify, compile } from '../../../scripts/index-public-videos.mjs';

const pa = 'https://www.pilatesanytime.com/exercise-view/123/video/Pilates-Example-by-Teacher';
const bb = 'https://video.pilates.com/programs/training-demo';
const exercise = {
  code: '200',
  same: true,
  hasVideo: false,
  title: 'Example with Teacher - Exercise 123 | Pilates Anytime',
};
const demo = { code: '200', same: true, hasVideo: true, title: 'Equipment demo' };
const columns = 'source\tcheck\tkind\tapparatus\tprops\tlabel\n';

describe('원본 페이지를 복사하지 않는 오프라인 인덱스', () => {
  it('정상 응답과 제자리 주소, 허용한 사이트의 공개 경로를 모두 확인한다', () => {
    expect(identify(pa, exercise)).toMatchObject({
      id: 'pa-123',
      kind: 'exercise',
      instructor: 'Teacher',
    });
    expect(identify(bb, demo)).toMatchObject({ id: 'bb-training-demo' });
    for (const row of [
      { code: '404' },
      { code: '401' },
      { code: '429' },
      { same: false },
      { title: '' },
      { title: 'Login' },
    ])
      expect(identify(pa, { ...exercise, ...row })).toBeUndefined();
    for (const url of [
      pa.replace('https', 'http'),
      pa.replace('/exercise-view/', '/class-view/'),
      pa.replace('123', '999'),
      pa + '?ref=demo',
      pa.replace('.com/', '.com.test/'),
      pa.replace('/video/', '/download/'),
    ])
      expect(identify(url, exercise)).toBeUndefined();
    expect(identify(bb, { ...demo, hasVideo: false })).toBeUndefined();
    expect(identify(bb, { ...demo, title: 'working-file.mp4' })).toBeUndefined();
  });

  it('제목과 경로를 다시 확인하고, 승인한 표제에 없는 원문 설명은 내보내지 않는다', () => {
    const source = identify(pa, exercise);
    const catalogue = new Map([[source.id, source]]);
    const row = [source.id, source.sourceTag, 'exercise', 'mat', '', '매트 연습'].join('\t');
    expect(compile(columns + row, catalogue)).toEqual([
      [pa, '매트 연습', 'exercise', ['mat'], [], 'Teacher'],
    ]);
    const changed = identify(pa, {
      ...exercise,
      title: exercise.title.replace('Example', 'Revised'),
    });
    expect(() => compile(columns + row, new Map([[source.id, changed]]))).toThrow(/changed/);
    const moved = identify(pa.replace('Example', 'Moved'), exercise);
    expect(() => compile(columns + row, new Map([[source.id, moved]]))).toThrow(/changed/);
    expect(() => compile(columns + row + '\n' + row, catalogue)).toThrow(/duplicate/);
    expect(() => compile(columns + row.replace('\tmat\t', '\tunknown\t'), catalogue)).toThrow(
      /apparatus/,
    );
    expect(() => compile(columns + row.replace('\texercise\t', '\tworkshop\t'), catalogue)).toThrow(
      /category/,
    );
    expect(() => compile(columns + row.replace('매트 연습', 'Test'), catalogue)).toThrow(/label/);
  });
});
