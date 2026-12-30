import { Copy, PenTool, Trash2 } from 'lucide-react';
import type { useAnnotations } from './annotations';

export function AnnotationTools({
  marks,
  stamp,
  sample = false,
}: {
  marks: ReturnType<typeof useAnnotations>;
  stamp?: () => void;
  sample?: boolean;
}) {
  return (
    <div className="pose-marks" data-testid="ai-coach-telestration-toolbar">
      <div className="pose-row" role="group" aria-label="영상에 표시할 도구">
        {(
          [
            ['plumb-line', '기준선'],
            ['angle-arc', '세 점 각도'],
            ['focus-circle', '동그라미'],
          ] as const
        ).map(([tool, label]) => (
          <button
            key={tool}
            type="button"
            aria-pressed={marks.tool === tool}
            data-testid={'ai-coach-tele-tool-' + tool}
            onClick={() => marks.choose(tool)}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          data-testid="ai-coach-tele-auto-stamp"
          disabled={!stamp}
          onClick={stamp}
        >
          <PenTool size={16} aria-hidden />
          {sample ? '예시 선' : '각도 표시'}
        </button>
        {marks.shapes.length > 0 && (
          <>
            <button type="button" data-testid="ai-coach-tele-clear" onClick={marks.clear}>
              <Trash2 size={16} aria-hidden />
              모두 지우기
            </button>
            <button
              type="button"
              data-testid="ai-coach-tele-copy-kakao"
              onClick={() => void marks.copy()}
            >
              <Copy size={16} aria-hidden />
              표시 복사
            </button>
          </>
        )}
      </div>
      <p role="status">{marks.notice || '재생을 멈춘 뒤 영상 위에 점을 찍으세요.'}</p>
    </div>
  );
}
