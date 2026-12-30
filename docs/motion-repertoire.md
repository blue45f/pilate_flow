# 카탈로그 3D 시범 범위

기존 카탈로그의 기본 동작 중 대표 자세로 표시되던 194개에 손목·발목·골반·흉곽의 개별 궤적을 추가했다. 기존 218개와 합치면 전용 시범은 412개다. 운동 이름과 수업 순서, 스프링 설정, 강도와 주의사항은 기존 카탈로그를 따른다. 아래 수치는 애플리케이션의 시범 지원 범위다. 인체를 촬영하거나 실제 기구에서 힘을 측정한 데이터는 없다.

| 기구 | 추가한 전용 시범 | 동작에 따라 달라지는 부분 |
| --- | ---: | --- |
| 매트 | 45 | 링으로 눌렀다 풀기, 한 손과 발 지지, 대각선 교차, 옆으로 누운 다리 원, 한 발 브리지, 네발기기, 폼롤러 위 균형 |
| 리포머 | 51 | 선 자세에서 캐리지와 플랫폼을 구분하는 두 발, 발볼·아치·뒤꿈치 지점, 캐리지 이동, 점프보드 이륙과 착지, 끈의 길이, 박스 지지 |
| 캐딜락 | 35 | 발바닥과 한 손 지지, 롤다운 바와 푸시스루 바, 한쪽 다리와 양다리 스프링 구분, 선 자세와 무릎 선 자세 |
| 체어 | 28 | 옆으로 누웠을 때 위쪽 발의 지지, 한 팔과 두 팔로 페달 누르기, 발목 중심 누르기, 엎드린 팔 지지, 분리 페달의 교대 움직임, 누운 자세에서 바뀌는 좌우 |
| 바렐 | 35 | 서서 바렐을 짚거나 다리를 올리는 위치, 사다리 봉의 높이, 아크와 홈의 지지 위치, 손잡이를 잡은 채 이어지는 가위·자전거·반원 동작 |

## 검색과 시범 연결

- [목록과 판별 함수](../src/data/atelierMotionTracks.ts)의 `ATELIER_MOTION_TRACK_IDS`는 새 전용 시범 194개다. 화면에서는 `hasAtelierMotionTrack(exercise)`에 카탈로그 항목 전체를 넘긴다. 저장해 둔 동작의 기구, 자세, 박스, 소도구, 풋바나 헤드레스트가 바뀌면 원래 시범을 붙이지 않는다.
- [전체 3D 시범](../src/data/universal3dExerciseRigs.ts)의 `ALL_DEDICATED_3D_EXERCISE_IDS`는 412개다. `DEDICATED_3D_EXERCISE_IDS`는 기존 영상·아트워크와 함께 검증하는 218개 목록을 유지한다. 수정한 수업에서는 `hasDedicated3DExerciseRig`로 현재 조건을 확인한다.
- `getAtelierMotionVariation(exercise)`는 기존 카탈로그의 변형 중 시범을 연결할 수 있는 항목에만 원동작 ID와 적용 방식을 반환한다. 이 278개는 전용 시범 수에서 뺐다. 실제 3D 결과에도 `procedural-3d-synthesis`로 표시한다. 스페셜티 항목의 넓은 운동 분류와 구체적인 시범 원본이 다를 때는 같은 스페셜티 ID에서 파생된 시범을 쓴다.
- [시범 생성 코드](../src/features/motionEvidenceReview/kinematics/samples.ts)는 전용 시범 ID마다 한 가지 동작 함수를 요구한다. 명단에 없는 소도구·회전·한 팔 변형은 기존 대표 동작으로 처리한다.

| 변형 | 적용 수 | 실제 적용 |
| --- | ---: | --- |
| 시간표 | 266 | 월드 카탈로그 250개와 스페셜티 16개가 원동작의 궤적을 공유한다. 시작부터 정점까지의 진행률, 이동 시간, 멈춤, 펄스 중 해당 조건을 바꾼다. |
| 한 발 | 9 | 리포머 풋워크 5개와 체어 4개는 반대 발을 바나 페달에서 분리한다. |
| 링 | 1 | 바렐 레이아웃 익스텐션에서 양발을 같은 봉에 두고 허벅지 사이에 링을 고정한다. |
| 롤러 | 2 | 매트 토 탭스는 등 아래에 롤러를 세로로 놓고 손바닥을 짚는다. 브레스트 스트로크는 양쪽 정강이를 가로로 놓은 롤러 위에 대고 팔을 원으로 쓸어낸다. |

[재생 시간표](../src/utils/studioMotionPlayback.ts)의 프렙은 편도 3초 동안 원래 경로의 65%까지 이동한다. 이 비율은 시범 진행률이다. 관절 각도나 개인 가동 범위를 측정하지 않는다. 가벼운 스프링 변형은 이동 시간만 바꾼다. 스페셜티의 편심성 홀드는 2초 정지 후 4초 동안 복귀한다. 마이크로 펄스는 정점 부근에서 경로 진행률을 8%씩 세 번 되돌린다. 끝점 거리가 정확히 2cm가 되도록 보정한 기능은 없다. 수업 타이머와 운동 처방은 바뀌지 않는다.

## 제작 기준

동작의 출발 자세와 지지점, 손발의 움직이는 순서는 [월드 기본 동작](../src/data/worldPilatesAtomicSeeds.ts), [퓨전 동작](../src/data/worldPilatesFusionAndAdvancedSeeds.ts), [스페셜티 레퍼토리](../src/data/completePilatesSpecialtyRepertoire.ts)의 이름·호흡·수업 큐에 맞췄다. 아래 수업과 교육 자료는 동작군과 접점을 대조하는 데 사용했다. 외부 영상의 프레임이나 음원, 동작 좌표는 포함하지 않았다.

- 매트의 기본 자세는 [Pilates Anytime 매트 레퍼토리](https://www.pilatesanytime.com/blog/mat/the-34-pilates-mat-exercises-)와 [옆으로 누운 다리 시리즈](https://www.pilatesanytime.com/class-view/4571/video/Pilates-Inner-Thigh-Flow-by-Melissa-Connolly)를 참고했다. 네발기기의 지지점과 굽힌 무릎의 이동은 [ACE 동작 자료](https://www.acefitness.org/resources/everyone/exercise-library/270/quadruped-bent-knee-hip-extensions/), 롤러 자세는 [Cathleen Murakami의 수업](https://www.pilatesanytime.com/class-view/4222/video/Pilates-Fantastic-Foam-Roller-by-Cathleen-Murakami)과 대조했다.
- 리포머에서는 [숏박스 시리즈](https://www.pilatesanytime.com/exercise-view/6274/video/Pilates-Short-Box-Series-by-Meredith-Rogers), [점프보드 수업](https://www.pilatesanytime.com/class-view/2442/video/Pilates-Dynamic-Jump-Board-by-Sara-Colquhoun), [리포머와 타워 수업](https://www.pilatesanytime.com/class-view/3766/video/Pilates-ReformerTower-Flow-by-Meredith-Rogers)의 지지와 동작 전환을 확인했다.
- 체어는 [Amy Havens의 풋워크](https://www.pilatesanytime.com/exercise-view/6214/video/Pilates-Footwork-by-Amy-Havens)와 [Niedra Gabriel의 분리 페달 수업](https://www.pilatesanytime.com/class-view/3042/video/Pilates-Split-Pedal-Wunda-Chair-by-Niedra-Gabriel)을 참고했다.
- 캐딜락은 [척추 분절 수업](https://www.pilatesanytime.com/class-view/545/video/Pilates-Spinal-Articulation-Cadillac-by-Amy-Havens)과 [레그 스프링 해설](https://www.pilatesanytime.com/workshop-view/3406/video/Pilates-Leg-Springs-by-Benjamin-Degenhardt)을 대조했다. 푸시스루 동작에는 기존 안전 스트랩 안내를 유지했다. [Balanced Body의 안전 체인 설명](https://contrology.pilates.com/products/cadillac-safety-chain-push-through-bar)은 해당 모델에서 스프링을 아래에 연결하는 경우를 다룬다. 화면의 바와 줄은 실제 장비의 결속 상태를 판단하지 않는다.
- 바렐은 [래더 바렐 수업](https://www.pilatesanytime.com/class-view/1141/video/Pilates-Quick-Ladder-Barrel-Flow-by-Amy-Havens)과 [Pilatesology 스파인 코렉터 다리 시리즈](https://pilatesology.com/pilatesology-encyclopedia-spine-corrector-leg-series/)를 참고했다. 아크 바렐 흉추 신전과 헌드레드는 스파인 코렉터 곡면을 공유한다.

이번 추가분의 링과 무릎 지지는 [Gia Calhoun의 매직 서클 수업](https://www.pilatesanytime.com/class-view/4748/video/Pilates-Magic-Circle-Burn-by-Gia-Calhoun)과 [Sarah Bertucelli의 니 스트레치 시리즈](https://www.pilatesanytime.com/exercise-view/6237/video/Pilates-Knee-Stretch-Series-by-Sarah-Bertucelli)를 참고했다. 바와 페달을 누를 때 손을 바꾸는 방식은 [캐딜락 수업](https://www.pilatesanytime.com/class-view/1169/video/Pilates-Body-Opening-Cadillac-by-Meredith-Rogers)과 [체어 시퀀스](https://www.pilatesanytime.com/class-view/2735/video/Pilates-Wunda-Chair-Sequencing-by-Benjamin-Degenhardt)를, 바렐에 닿는 손발의 위치는 [래더 바렐 스트레칭](https://www.pilatesanytime.com/class-view/2490/video/Pilates-Ladder-Barrel-Stretches-by-Adrianne-Crawford)과 대조했다. 패러킷은 [Balanced Body의 캐딜락 설명서 17쪽](https://s3.amazonaws.com/s3.pilates.com/resources/17443_CenterLine_Cadillac_Complete_CE%20Manual%206-24-21.pdf#page=17)의 발 지지 방식 중 발바닥 아치로 바를 감싼 구간을 보여 준다. 실제 스프링 연결과 보조자의 위치를 대신 판단하지 않는다.

## 좌표와 한계

스튜디오 내부 좌표의 단위는 미터이며 위쪽은 Z축이다. 손·발 끝점은 손목과 발목이다. 방향 벡터 `lHandForward`와 `rHandForward`는 중지 방향, `lFootForward`와 `rFootForward`는 발가락 방향이다. [엔진의 역기구학](../src/utils/realtimeStudio3dEngine.ts)과 같은 팔·다리 길이, [기구 제작 스크립트](../scripts/blender/build_apparatus_dynamic_parts_glb.py)의 축과 표면에 맞췄다. 끈을 쥔 손이나 발과 도르래 사이의 거리 변화에 맞춰 캐리지 위치를 계산한다.

[실시간 재생](../src/utils/studio3dMotionTrack.ts)은 등록한 194개 시범과 여기에서 파생된 278개 변형의 손발과 기구를 같은 시점에서 계산한다. 페달이 움직이는 도중에도 손목과 발볼이 따라가며, 링을 세 번 누르는 짧은 동작도 그대로 이어진다. 기존 218개 시범과 나머지 대표 동작은 이전의 관절 보간을 유지한다. 시작·정점·복귀 정지 화면의 기준 시점은 바뀌지 않는다.

시범은 동작의 핵심 구간을 한 번 왕복한다. 반복 횟수, 정밀한 손가락 감김, 독립적인 고개 회전, 실제 스프링 하중, 개인의 관절 각도나 부상 위험은 재현하거나 판정하지 않는다. 한쪽을 보여 주는 시범은 화면의 좌우 전환을 활용한다. 미리보기 3장의 값은 시작 0, 정점 1, 돌아오는 도중 0.42다. 연속 재생이 완전히 끝나면 0으로 돌아간다.

## 재현 가능한 검증

[시범 회귀 검사](../src/data/atelierMotionTracks.test.ts)는 전용 동작마다 251시점, 총 48,694개 자세에서 양쪽 무릎·발목·팔꿈치·손목의 위치와 뼈 길이, 목표점 오차, 손목 방향, 팔과 몸통·허벅지 사이의 간격, 좌우 간격과 시간 연속성을 확인한다. [접촉 검사](../src/features/motionEvidenceReview/kinematics/contacts.test.ts)와 함께 풋바·점프보드·분리 페달·스프링·바·손잡이 접점과 기구별 SVG 투영을 검사한다. 이 결과는 내부 좌표와 렌더링에 관한 것으로, 실제 사용자 웹캠이나 임상 측정치와의 일치율을 뜻하지 않는다.

[Blender 내보내기 검사](../scripts/blender/audit_and_fix_all_poses.py)는 발목에서 발가락을 향한 단위 벡터가 있는 새 발볼 지지 동작에 한해 발볼의 3차원 위치를 구한다. 체어는 발목에서 139mm 떨어진 발볼과 지정 페달 사이의 오차를 5mm 이내로, 푸시스루는 151mm 지점과 지정된 바 접점의 오차를 8mm 이내로 제한한다. 이 길이는 시범용 인체 모형 기준이다. 한 손 롤백에서는 두 손이 바를 잡고 출발한다. 오른손은 5mm 이내에서 바를 유지하고, 정점의 왼손은 바에서 150mm 이상 떨어져야 한다. 기존 양손 동작과 뒤꿈치 동작의 판정 기준은 유지한다.

패러킷에서는 발목에서 발가락 쪽으로 91mm, 발바닥 쪽으로 37mm 옮긴 지점이 바에서 5mm 안에 있어야 한다. 캐딜락 스완 다이브에서는 시작할 때 양손, 정점에서 오른손, 복귀 중에는 왼손이 바를 잡는다. 래더 바렐의 가로 폭은 560mm다. 바렐 앞면을 향해 옆에서 접근할 때는 기구 옆판에서 골반까지의 가로 간격도 확인한다. 앞뒤 좌표만 겹친 상태와 쿠션에 잠긴 상태를 구분하고, 양손은 각자 짚은 곡면에서 5mm 이내에 있는지 검사한다.

분리 페달에 발을 대고 누운 브리지는 몸이 반대로 향한다. 양쪽 발목이 각각 반대편 기구 좌표의 페달 위에 있는지 5mm 단위로 확인한다. 검사에는 발 방향을 지우거나, 발을 다른 페달로 옮기거나, 한 손과 양손 시범의 손목을 각각 바에서 벗어나게 하는 실패 사례도 포함했다. 정본 JSON을 덮어쓰지 않고 620개 또는 월드 전체를 재검사할 때는 아래처럼 임시 경로를 사용한다.

```sh
pnpm exec vitest run --maxWorkers=1 src/data/atelierMotionTracks.test.ts src/features/motionEvidenceReview/kinematics/contacts.test.ts src/utils/studio3dMotionTrack.test.ts
pnpm run check:motion-study
pnpm run check:motion-artwork
pnpm run test:motion-artwork
audit_dir="$(mktemp -d)"
python3 scripts/blender/audit_and_fix_all_poses.py --all-620 --poses "$audit_dir/core.json" --poses-524 "$audit_dir/atomic.json" --poses-620 "$audit_dir/all.json" --report "$audit_dir/all-report.json"
python3 scripts/blender/audit_and_fix_all_poses.py --world-poses "$audit_dir/world.json" --poses "$audit_dir/core.json" --report "$audit_dir/world-report.json"
```
