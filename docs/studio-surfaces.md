# 3D 스튜디오의 기구 표면과 강사 명암

오크 프레임과 가죽 쿠션은 회전해도 같은 자리에 결이 남는다. 캐리지와 박스가 움직이거나 좌우 페달이 다른 각도로 열려도 각 부품을 따라간다. 조명에 따라 밝기와 반사만 달라진다.

## 원본과 이용 조건

| 표면 | 사용한 원본 | 이용 조건 |
| --- | --- | --- |
| 목재 | Dimitrios Savva의 [Oak Wood Planks](https://polyhaven.com/a/oak_wood_planks), 1K 색상 JPEG | [Poly Haven CC0](https://polyhaven.com/license) |
| 쿠션과 매트 | [ambientCG Leather 010](https://ambientcg.com/view?id=Leather010), 1K 색상·거칠기 JPEG | [ambientCG CC0](https://docs.ambientcg.com/license/) |

두 제작처 모두 해당 재질 원본의 상업적 사용과 가공·재배포를 허용한다. [CC0 1.0 원문](https://creativecommons.org/publicdomain/zero/1.0/)에서 적용 범위를 확인할 수 있다. 배포물에는 두 재질에서 추출한 값만 넣었다. 외부 사이트의 로고나 미리보기 이미지는 쓰지 않았다.

## 용량과 처리

- 세 JPEG 원본은 합계 2,257,616바이트다. 한 판의 나뭇결과 가죽 단추 사이의 미세한 요철을 각각 4비트로 줄여 한 픽셀에 담았다. 원본 색은 선형 휘도로 변환하고 거칠기 값은 선형으로 읽었다. 가죽에 반복되는 굵은 주름을 줄여 원래 기구의 세이지색을 살렸다.
- 256×64 텍셀을 담은 이진 데이터는 16,384바이트다. 앱에 포함한 Base64 파일은 21,849바이트이며 Node의 gzip 레벨 9로 단독 압축하면 15,417바이트다. 전체 앱의 전송량 증가는 빌드와 전송 방식에 따라 달라진다.
- 첫 GPU 초기화 때 두 채널을 RG8로 풀고 1×1까지 9단계로 축소한다. 한 묶음의 총 픽셀 데이터는 43,694바이트다. 이 값은 GPU 드라이버의 정렬·객체 비용을 제외한다. CPU 데이터는 모듈에서 공유하고 각 GPU 컨텍스트에 한 번씩 올린다. 별도 이미지 요청, 보조 캔버스, 픽셀 읽기가 필요 없다.
- 실제 기구 폭에 맞춰 세 방향으로 투영하고 표면 방향에 따라 섞는다. 축에 평행한 평면은 한 번만 샘플링한다. [WebGL2 RG8](https://developer.mozilla.org/en-US/docs/Web/API/WebGLRenderingContext/texImage2D)과 [WebGPU writeTexture](https://developer.mozilla.org/en-US/docs/Web/API/GPUQueue/writeTexture)는 같은 픽셀과 축소 단계를 사용한다.

## 동작 중 위치 고정

GLB의 이동 부품에서는 X축 이동과 Y축 회전을 되돌려 원래 X·Z 좌표를 얻는다. Y는 변하지 않는다. 기존 정점 크기 64바이트와 와이어 모드의 모서리 정보를 유지하려고 이동 부품의 두 UV 값에만 부호로 모서리를, 절댓값으로 원래 좌표에 8m를 더한 값을 기록한다. 이 방식은 각 축 ±6m 안에 들어오는 현재 기구를 대상으로 한다. 정적 부품과 기존 UV는 그대로 읽는다.

- 일반 시범은 각 면의 역변환을 사용한다. 좌우 페달이 분리되면 각각의 회전축과 각도를 쓴다.
- 고화질 기구 뷰어의 CPU·워커 경로는 같은 부품에 속한 면을 구간으로 묶어 전달한다. 두 경로가 같은 함수로 정점을 기록한다. 워커에는 재질 파일을 넣지 않는다.
- WebGPU 연산 경로는 변형 전 좌표를 보관하고 모서리와 중앙을 세분화할 때도 그 좌표를 이어 쓴다.
- 재질 업로드나 전용 셰이더 검증에 실패하면 같은 GPU에서 질감 없이 다시 그린다. 두 프로그램이 모두 실패하면 기존 렌더러 선택 순서를 따른다. WebGL 컨텍스트가 복구되면 셰이더, 버퍼, 텍스처를 다시 만든다.
- 엑스레이·와이어·무광 조각 모드는 기존 단색 표현을 유지한다. 외부에서 주입한 Three.js와 Canvas 2D에는 이 재질을 적용하지 않는다. 변환값이 없는 임시 도형은 월드 좌표를 쓴다.

## 강사 시범의 명암

기본 스튜디오 모드(`studio-pbr`)에서 강사의 피부·머리카락·옷, 눈과 입술을 빛의 방향에 따라 세 단계로 표현한다. 명암의 경계는 화면에서 보이는 크기에 따라 부드럽게 잇는다. 피부에는 번들거리는 반사를 넣지 않고 빛을 향한 윤곽 안쪽에만 가는 반사광을 남긴다. 어두운 옷에는 밝은 옷보다 반사광을 더해 다리와 팔의 방향이 보이게 한다. 눈과 입술은 그려 놓은 하이라이트가 가려지지 않게 반사광을 더하지 않는다.

강사 모델을 그릴 때만 `characterSurface`를 켠다. 근육 강조나 관절 안내를 표시할 때는 끈다. 같은 천 재질을 쓰는 기구의 스트랩과 강사의 운동복을 구별하려고 기존 정점의 반사 강도에 부호를 붙인다. 음수는 강사, 절댓값은 원래의 반사 강도다. 원래 값이 0인 강사는 구분이 되도록 0.000001을 쓴다. 재질 번호와 정점 크기는 그대로다. WebGL2와 WebGPU가 하나의 명암 계산식을 공유한다.

## 재현

저장소 밖에 오크 JPEG와 Leather010의 1K JPEG 압축 파일을 준비한다. 스크립트는 세 원본의 SHA-256을 확인한 뒤 기존 프로젝트의 sharp로 변환한다.

```sh
material_dir=/path/to/materials
unzip -p "$material_dir/leather.zip" Leather010_1K-JPG_Color.jpg > "$material_dir/leather-color.jpg"
unzip -p "$material_dir/leather.zip" Leather010_1K-JPG_Roughness.jpg > "$material_dir/leather-roughness.jpg"
node src/features/studioSurfaces/packStudioSurfaces.mjs \
  "$material_dir/oak_wood_planks.jpg" "$material_dir/leather-color.jpg" "$material_dir/leather-roughness.jpg"
shasum -a 256 src/assets/surfaces/oak-leather.rg4.b64
pnpm exec vitest run src/features/studioSurfaces src/utils/studio3dWebgl2Renderer.test.ts \
  src/utils/studio3dWebgpuRenderer.test.ts src/utils/apparatusDynamicGlbLoader.test.ts
```

산출물 SHA-256은 `28e83ca99999a0744d72824acb321faa693a5a9aadeabdca6f30f2ff77da603c`이다.

## 브라우저 검증 기록

Mac의 Apple M2 Max와 Chrome 159에서 WebGL2와 WebGPU를 각각 확인했다. 테스트용 페이지에서 HTTP 캐시와 보조 캔버스 생성·읽기를 막고 처음 그렸을 때 양쪽 모두 재질이 보였다. 이미지·외부 호스트 요청은 없었다. 업로드를 강제로 실패시켜도 각각의 GPU에서 기본 재질로 그렸다. WebGL 컨텍스트를 잃었다가 복구한 뒤 재질이 다시 보였고 드라이버 오류 코드는 0이었다.

캐리지와 카메라를 함께 0.42m 옮겨 1,000×720 화면의 같은 부품을 두 번 찍었다. 배경을 제외한 픽셀의 채널별 절대 차이 평균은 0~255 범위에서 일반·워커·직접 전송·WebGPU 연산 경로 모두 0.001 미만이었다. 같은 장면에서 위치 보정만 뺀 대조군은 양쪽 GPU에서 약 4.02였다. 워커의 실제 실행 단계는 자바스크립트 타입 배열이었다. 이 수치는 해당 장면의 질감 위치를 검증한 결과다. 실기기 모바일 성능과 모든 드라이버에서의 동작은 별도로 확인해야 한다.

리포머의 무릎 선 머메이드 동작을 같은 위치·시점에서 두 번 그려 강사 명암만 켜고 끈 상태를 비교했다. 검증용 강사 GLB는 SHA-256이 `57068db8`로 시작하는 샘플이다. 기본 모드에서는 두 GPU 모두 표정과 옷의 명암이 달라졌다. 같은 GPU 안에서 근육 강조·관절 안내·와이어·무광 조각·엑스레이·아레나·울트라를 각각 비교한 14쌍의 캡처는 바뀐 픽셀이 0개였다. 이 검증은 통합 전의 독립 페이지에서 진행했다.
