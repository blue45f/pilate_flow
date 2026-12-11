# 경쟁사 앱 기능 내재화 · 실시간 AI 코치 · 2,130 전 동작 통합 아키텍처 (2026-12-11)

## 1. 분석 개요 및 클린룸 원칙 (`REA_ANALYSIS_PROVIDER=ghidra`)
- **적용 스킬**: `@generate-fresh-ideas`, `@auto-skill-router`, `@get-more-perspectives`, `@rea`, `@reverse-engineer-anything`, `@humanize-korean`, `@unslop`, `@hallmark-taste-anti-slop`, `@ui-ux-simplifier`, `@korean-typography`, `pilates-flow-domain-suite`, `canvas-webgpu-3d-guard`, `react-ts-architecture`, `service-completeness-gate`, `impeccable-ui-critique`, `playwright-ux-verification`, `korean-grammar-checker`.
- **클린룸 증거 규율**: 외부 경쟁 앱의 코드·에셋·독점 미디어는 일절 복제하지 않고, 공개 기능 명세와 스튜디오 현장 워크플로 관찰만을 기반으로 자체 상태 머신과 3D 포즈 매핑을 설계했습니다. 모든 번들 노출 점검은 `REA_ANALYSIS_PROVIDER=ghidra` 환경에서 수행합니다.

## 2. 글로벌·국내 경쟁사 벤치마크 및 내재화 매트릭스

| 카테고리 | 벤치마크 대상 | 핵심 강점 관찰 | Pilates Flow Atelier 내재화 구현 |
| --- | --- | --- | --- |
| 필라테스 시퀀스 빌더 | Forme, ReformerFlow, Pilavio, The Class Plan, Flowcraft, Rō Instruct | 스프링 전환 흐름, 편측(L/R) 누락 방지, 근육·자세 분포 막대, 1페이지 인쇄용 큐시트 | `competitorIntelligenceSuite.ts` + `StudioStrategyAndAnalyticsPanel.tsx` (6영역 부위 비중, 스프링·자세 흐름 리본, 편측 좌우 1탭 자동 페어링, `.md` 큐시트·`.srt` 자막 내보내기) |
| 동작 대백과·해부 도감 | Tummee, Sequence Wiz, Pilates Anytime, Pilatesology, Merrithew Connect | 고전 매트 34종 완결, 스파인 코렉터·스플릿 페달 체어·점프보드, 산전·골밀도·관절 배려 필터 | `completePilatesSpecialtyRepertoire.ts` (9개 전문 도메인 423종 신규 설계 → 기존 1,752종과 결합해 **총 2,175종 통합 내재화**, 100% 3단계 Blender 3D WebP 도해 매핑) |
| 실시간 AI 모션·보이스 코치 | Kemtai, Kinetic AI Coach, Zing Coach, Tempo | 실시간 카메라 관절 추적, 히스테리시스 횟수 카운트, 복귀 속도(편심성) 감속 피드백, 실시간 음성 큐 | `realtimeAiCoachEngine.ts` + `RealTimeAiCoachStudio.tsx` (100% 온디바이스 WebRTC 카메라 HUD + 무카메라 3D 시뮬레이터 듀얼 모드, `ko-KR` 실시간 음성 코칭, 완화/표준/심화 자동 제안) |
| 국내 센터 예약·홈케어 | 바디코디, 스튜디오플랜 | 수업 직후 회원 맞춤 홈케어 복습 안내 및 자가 연습 연결 | `MemberBookingView.tsx` 커버 및 수업 완료 홈케어 카드에 회원 전용(`audienceMode="member"`) 실시간 AI 홈케어 코치 직결 |

## 3. 다각도 기획 및 의사결정 검증

### 3.1 `@generate-fresh-ideas` 5각도 리믹스 엔진 내재화
하나의 시퀀스를 요약하는 대신 서로 직교하는 5가지 수업 각도로 즉시 재구성할 수 있도록 제품 기능 자체로 내재화했습니다.
1. **초심자·관절 안심 트랙**: 손목·목·허리 부담이 큰 동작을 지지면이 넓은 완화 레이어와 배려 동작으로 재편합니다.
2. **편심성 슬로우 템포 트랙**: 스프링 복귀 구간을 3~4초로 통제해 반동 없이 심부 안정화 근육을 깨웁니다.
3. **기구 무전환 미니멀 트랙**: 스프링·박스·자세 변경 횟수를 줄여 50분 수업의 실제 움직임 밀도를 높입니다.
4. **코어·둔근 파워 트랙**: 브릿징과 하지 스트랩·점프보드 연결로 후반부 에너지 곡선을 끌어올립니다.
5. **15분 홈케어·쇼츠 캡슐**: 수업 핵심 동작 4가지를 추출해 회원 복습 루틴과 `.srt` 자막 패키지로 변환합니다.

### 3.2 `@get-more-perspectives` 5인 자문단 시퀀스 스트레스 테스트
- **참여 렌즈**: 수석 강사(Operator), 안전·인체공학 감사관(Skeptic), 움직임 아키텍트(Specialist), 수강 회원(Customer), 센터 운영 디렉터(Finance).
- **핵심 단층선(Fault Line)**: 실시간 카메라 비전 기능의 시각적 풍부함 vs. 스튜디오 현장의 사생활 보호 및 저사양 태블릿 프레임 유지.
- **결정 반전 임계치(Decision-Flip Threshold)**: 카메라 권한이 없거나 역광인 환경에서도 0초 지연으로 동일하게 작동해야 하므로, **무카메라 3D 시뮬레이터 모드**를 기본 첫 화면으로 두고 **온디바이스 WebRTC 카메라 모드(외부 서버 전송 0바이트)**를 1탭 전환으로 제공하도록 확정했습니다.

## 4. Calm Wellness Atelier UI/UX 고도화 원칙
- **색상·표면 위계 (`unslop` + `hallmark-taste-anti-slop`)**: `#FAF8F4` 웜 리넨 배경, `#FFFFFF` 카드 표면, `#F3F5EE` 세이지 보조 틴트, `#355441` 딥 세이지 액센트, `#9C4A32` 테라코타 주의 강조만 사용하며 보라색·네온 AI 그라디언트와 중첩 테두리 박스를 배제했습니다.
- **정보 밀도 제어 (`ui-ux-simplifier`)**: 작업실과 동작 라이브러리의 기본 첫 화면은 깔끔하게 유지하고, 2,130종 통합 범위 스위치·9영역 전문 도감·전략 인텔리전스 패널은 점진적 공개(Progressive Disclosure) 서랍과 모달로 배치했습니다.
- **한국어 타이포그래피·윤문 (`korean-typography` + `humanize-korean`)**: `Pretendard Variable`, `word-break: keep-all`, 수치·타이머 전체 `font-variant-numeric: tabular-nums`, 최소 `44×44px` 터치 영역을 적용하고 모든 안내문을 비의료 웰니스 표현으로 다듬었습니다.
