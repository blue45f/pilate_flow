// iOS Safari는 키보드가 올라와도 레이아웃 뷰포트가 줄지 않아 하단 고정 바가
// 입력 필드를 가린다. visualViewport 차이만큼 CSS 변수로 넘겨 고정 요소가
// 키보드 위로 비켜나게 한다.
export function initVisualViewportInsets(): () => void {
  const viewport = window.visualViewport;
  if (!viewport) return () => undefined;
  const root = document.documentElement;
  const update = () => {
    const keyboardInset = Math.max(
      0,
      window.innerHeight - viewport.height - viewport.offsetTop,
    );
    root.style.setProperty('--pf-keyboard-inset', `${Math.round(keyboardInset)}px`);
    root.style.setProperty('--pf-visual-height', `${Math.round(viewport.height)}px`);
  };
  update();
  viewport.addEventListener('resize', update);
  viewport.addEventListener('scroll', update);
  return () => {
    viewport.removeEventListener('resize', update);
    viewport.removeEventListener('scroll', update);
  };
}
