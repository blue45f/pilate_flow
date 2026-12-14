# Google Flow · Nano Banana 3 무과금(`₩0`) 모바일 미디어 제작 가이드

- **문서 상태**: `current` (2026-12-14 기준)
- **목적**: Pilates Flow Atelier 모바일 카드용 세로 `4:5`(`640×800` WebP) 5대 기구 화보와 4초 무음 호흡·리포머 루프 클립을 유료 추가 과금 없이(`₩0`) 제작·교체하는 정본 절차를 기록한다.

## 1. 무과금 안전 원칙 (`₩0` 가드레일)

1. Google Flow 웹(`labs.google/fx/tools/flow`)에서 모델·작업 시작 전 반드시 **0-credit(무료 생성)** 표시를 확인한다.
2. 유료 크레딧 추가 차감(`useG1Credits: false`, `requestedMaxOverageUsd: 0`)은 기본 차단 상태를 유지한다.
3. 서버 혼잡으로 Nano Banana 3 이미지 생성이 일시 지연되면, 저장소 로컬 파이프라인(`scripts/generate-mobile-atelier-media.mjs` — `sharp` + Blender 5.3 + `ffmpeg`)으로 즉시 동일 규격(`640×800` WebP, `480×600` VP9 WebM)을 재생성한다.

## 2. 정본 에셋 경로 및 용량 예산

| 구분 | 정본 파일 경로 | 규격 | 목표 용량 |
| --- | --- | --- | --- |
| 리포머 모바일 카드 | `public/images/atelier-mobile-cards/reformer-portrait.webp` | `640×800` (`4:5`) | `<= 75 KB` |
| 캐딜락 모바일 카드 | `public/images/atelier-mobile-cards/cadillac-portrait.webp` | `640×800` (`4:5`) | `<= 75 KB` |
| 체어 모바일 카드 | `public/images/atelier-mobile-cards/chair-portrait.webp` | `640×800` (`4:5`) | `<= 75 KB` |
| 바렐 모바일 카드 | `public/images/atelier-mobile-cards/barrel-portrait.webp` | `640×800` (`4:5`) | `<= 75 KB` |
| 매트 모바일 카드 | `public/images/atelier-mobile-cards/mat-portrait.webp` | `640×800` (`4:5`) | `<= 75 KB` |
| 리포머 4초 무음 호흡 루프 | `public/media/atelier-ambient/reformer-breath-loop.webm` | `480×600` (`4:5`, 24fps, 4.0초, 무음) | `<= 260 KB` |

## 3. Google Flow / Nano Banana 3 정본 프롬프트

- 공통 톤: `Calm Atelier` 따뜻한 알라바스터 벽면(`#FAF8F4`), 옅은 화이트 오크 원목, 보태니컬 포레스트·세이지 가죽/린넨, 아침 자연광 그림자, 텍스트·로고·워터마크 배제.
- **리포머**: `Vertical sunlit architectural editorial photograph of a bespoke light-oak Pilates Reformer with warm linen carriage upholstery and subtle brushed brass springs inside a serene minimalist alabaster plaster studio, morning window shadow, zero text, zero watermark`
- **캐딜락**: `Vertical sunlit architectural editorial photograph of a bespoke light-oak Pilates Cadillac Trapeze Table with warm botanical-green upholstery, slim brushed steel overhead canopy poles, alabaster plaster walls, zero text, zero watermark`
- **운다 체어**: `Vertical sunlit architectural editorial photograph of a bespoke light-oak Pilates Wunda Stability Chair with warm sage-forest upholstered seat and split pedal inside a minimalist alabaster plaster studio, morning window light, zero text`
- **래더 바렐**: `Vertical sunlit architectural editorial photograph of a sculpted light-oak Pilates Ladder Barrel with curved forest-sage leather cushion and maple ladder rungs inside a serene alabaster studio, zero text`
- **매트 · 소도구**: `Vertical sunlit architectural editorial photograph of a thick matte botanical-sage Pilates Studio Mat unrolled on pale oak flooring beside a cork block and linen bolster, alabaster plaster wall, morning light, zero text`
- **4초 호흡·리포머 루프 (Google Flow 또는 Blender 5.3)**: `4-second seamless silent loop, warm sunlit oak Pilates Reformer carriage gently gliding forward and returning in calm inhale-exhale cadence, subtle brass spring stretch, steady architectural 50mm lens, zero text`

## 4. 로컬 재생성 및 드롭인 교체 명령

```bash
# 1) Nano Banana 3 / Google Flow에서 받은 세로 원본을 4:5 WebP 5종 + 4초 호흡 루프로 통합 변환
node scripts/generate-mobile-atelier-media.mjs \
  --nano-reformer /path/to/reformer.jpg \
  --nano-cadillac /path/to/cadillac.jpg \
  --nano-chair /path/to/chair.jpg \
  --nano-barrel /path/to/barrel.jpg \
  --nano-mat /path/to/mat.jpg

# 2) 카드 5종만 빠르게 갱신할 때 (기존 4초 호흡 루프 유지)
node scripts/generate-mobile-atelier-media.mjs --skip-loop
```

## 5. 접근성 및 폴백 규칙

- `prefers-reduced-motion: reduce` 환경 또는 영상 디코드 오류 시 `TodayStudioHomeCard`는 자동으로 무음 루프 영상을 숨기고 `reformer-portrait.webp` 정적 포스터를 표시한다.
- `<picture>` 마크업은 `(max-width: 640px)` 모바일 화면에서만 `4:5` 세로형 WebP를 요청하고, 데스크톱에서는 기존 가로형 화보를 유지한다.
