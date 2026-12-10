# 과제 영상 · 2026-12-10

영상 프로젝트는 자체 의존성과 `tsconfig.json`을 사용합니다. 루트 앱 검사는 영상을 제외하고, GitHub Actions는 영상 의존성을 별도 설치한 뒤 `npx tsc --noEmit -p video/tsconfig.json`도 실행합니다.

## 5일차 검토 후 수정본 · 최신

- 최신 과정 영상: `output/review-final/process-final.mp4` · 2분 48초.
- 최신 트레일러: `output/review-final/trailer-final.mp4` · 45초.
- 코드 폼을 접은 편집 화면, 최신 완성 화면과 뒤표지, 실제 생성 PDF 표지를 반영했습니다. 검사 수는 35개로 갱신하고 기본 글꼴 10.4MB → 1.31MB와 PDF 재열기 검증을 설명합니다.
- 최신 대본은 `final/script.md`, 자막·장면 PNG·검증 보고서는 `output/review-final/`입니다. 아래 최종본 재현 명령은 현재 이 수정본을 생성합니다. 기존 `output/final/` 영상 2개를 포함해 이전 영상 6개는 보존합니다.

## 5일차 최초 최종본 · 보존

- 과정 영상: `output/final/process-final.mp4` · 2분 48초. 실제 요청문, 수정 전후 비교 3건, 12/9 디자인 개선, 학교 사용 후 12/10 수정, 확인한 검증 범위와 남은 실기 확인을 담습니다.
- 트레일러: `output/final/trailer-final.mp4` · 45초. 첫 7초에 초등 고학년 대상과 8쪽 회고 앨범의 장점을 소개합니다. 마지막에 실제 공개 앱 주소를 표시합니다.
- 사람이 읽을 대본: `final/script.md`. 원본 장면 정의는 `prepare_final.py`, 생성된 타임라인과 자막은 `final/scenes.json`, 외부 한국어 자막은 `output/final/*.ko.srt`입니다.
- Remotion React 영상 코드: `final/index.tsx`. 제목·전후 비교·스크린샷·자막·음악·음성·애니메이션을 코드로 구성합니다. 과거 영상 4개는 보존합니다.
- 한국어 내레이션은 현재 Windows에 설치된 Microsoft Heami 음성으로 로컬 합성합니다. 사람의 녹음이나 사용자의 실제 목소리가 아닙니다. `narrate-final.ps1`은 설치된 OneCore 토큰을 읽기만 하며 레지스트리나 시스템 설정을 바꾸지 않습니다.
- `mix_final.py`는 말소리를 -18 LUFS 목표로 정규화하고 장면 길이에 맞게 조정합니다. 자막은 조정 후 문장별 WAV 길이에 맞춰 표시합니다. 배경음은 기존 코드가 합성한 선율을 작은 볼륨으로 사용합니다.
- 새 12/10 캡처는 실제 로컬 앱과 예시 앨범입니다. 교사 화면의 15명·90장은 기존 6장 제출판의 가상 자료이며, 최종 자동 검사 15명·120장의 결과와 구분해 표시합니다. 실제 학교 사용은 사용자의 보고에 근거하며, 학교 수업을 촬영한 것처럼 연출하지 않습니다.
- 두 최종 MP4는 전체 디코딩, 1920×1080·24fps·AAC·길이, 자막 시간과 음량 검사에 통과했습니다. 인코딩 후 18장면의 추출 프레임을 시각 검토했습니다. 실제 플레이어에서 전 구간 시청·청취한 검수와는 구분하며, 재생하면서 합성음성의 말투와 속도는 사용자가 최종 확인할 수 있습니다. 기존 영상 4개의 바이트는 그대로 보존했습니다.

기존 Python 의존성과 `video/node_modules`를 준비한 뒤 저장소 루트에서 실행합니다. 한국어 Heami 음성이 설치된 Windows가 필요합니다.

```powershell
python video/prepare_final.py
pwsh -File video/narrate-final.ps1
python video/mix_final.py
node video/render-final.mjs --preview
node video/render-final.mjs --render-only
python video/verify_final.py
```

`--preview`는 모든 장면의 PNG만 생성합니다. `--render-only`는 MP4만 생성하고, 인자를 생략하면 둘 다 생성합니다. 마지막에 `process` 또는 `trailer`를 덧붙이면 한 편만 렌더링합니다. 말의 일부만 바꿨다면 `narrate-final.ps1 -Only process-10`처럼 해당 장면의 음성만 다시 생성할 수 있습니다. 최종 재생·시각 검수 범위는 WORKLOG.md와 `output/final/validation.json`에서 확인합니다.

## 4일차 Remotion 초안 · 보존

두 영상은 **4일차까지의 초안**입니다. 5일차 최종 검수·수정까지 끝낸 뒤 최신 디자인과 최종 결과를 반영하고 한국어 내레이션을 추가해 최종본을 확정할 예정입니다. 12/9에 추가한 기억 기록실 디자인의 전후 캡처는 `screenshots/2026-12-09-design-*.jpg`에 있으며 현재 MP4에는 아직 반영하지 않았습니다.

사용자의 추가 요청에 따라 기존 대본·캡처를 Remotion 4.0.549의 React 영상 코드로 구성했습니다. 기존 Python/FFmpeg 영상은 그대로 보존합니다.

- 과정 영상: `output/remotion/process-remotion.mp4` · 150초, 11장면.
- 트레일러: `output/remotion/trailer-remotion.mp4` · 45초, 6장면. 첫 7초에 초등 고학년이라는 대상과 사진·회고를 8쪽 PDF로 남기는 장점을 표시합니다.
- 핵심 코드: `remotion/index.tsx`의 Composition·Sequence·spring·Img·Audio. 배치·자막·애니메이션을 React로 작성하며 기존 완성 MP4나 슬라이드 이미지를 통째로 재인코딩하는 방식이 아닙니다.
- `prepare_remotion.py`: 기존 대본을 읽고 실제 캡처에서 필요한 영역만 자른 자산, 자체 호스팅 글꼴, 합성 음악을 준비합니다. `remotion/scenes.json`에는 장면별 시간·대본·캡처 출처가 기록됩니다.
- `render-remotion.mjs`: Remotion bundler/renderer로 미리보기 PNG와 H.264/AAC MP4를 생성합니다.
- `verify_remotion.py`: 새 영상의 전체 디코딩·규격·모든 장면 프레임을 확인하고, 기존 MP4가 최초 커밋 내용과 바이트 단위로 같은지 검사합니다.

저장소 루트에서 재현:

```powershell
python -m pip install --target video/.deps -r video/requirements.txt
npm --prefix video ci
python video/prepare_remotion.py
node video/render-remotion.mjs
python video/verify_remotion.py
```

Remotion Studio에서 편집하려면 `video` 폴더에서 `npm run studio`를 실행합니다. 미리보기만 출력하려면 `node video/render-remotion.mjs --preview`, 이미 검토한 장면의 MP4만 만들려면 `node video/render-remotion.mjs --render-only`를 사용합니다. `process` 또는 `trailer`를 인자로 덧붙이면 한 편만 만듭니다. 새 환경에서는 공식 Chrome Headless Shell이 처음에 다운로드됩니다.

현재 컴퓨터에는 npm 실행 명령이 없어 공식 npm 패키지를 `video/.tools/npm`에만 준비했습니다. 이 환경에서는 `npm` 대신 `node video/.tools/npm/package/bin/npm-cli.js`로 실행할 수 있습니다. `.tools`·`node_modules`·생성 자산·번들은 Git에서 제외하며, `package-lock.json`과 준비 코드로 재현합니다.

## 기존 Python/FFmpeg 버전 · 보존

Codex가 작성한 Python 코드로 실제 프로젝트 캡처를 편집하고 FFmpeg로 MP4를 렌더링합니다. 한글 자막, 장면 전환, 미세한 확대 효과, 코드로 합성한 작은 배경음을 사용합니다. 음성 해설은 없습니다.

| 파일 | 길이 | 구성 |
| --- | --- | --- |
| `output/process.mp4` | 2분 30초 | 대상·목표, 실제 요청문, 수정 전후 3건과 이유, 교사 자료함, 검증 기록 |
| `output/trailer.mp4` | 45초 | 사진 구도 → 감정·글 → 회고·편지 → PDF·교사 제출 |

두 영상은 1920×1080, 24fps, H.264 영상과 AAC 오디오입니다. 장면별 자막·시각 자료·시작과 끝 시간은 `output/*-timeline.json`에서 확인할 수 있습니다.

## 재현

Python 3.12 이상에서 저장소 루트를 기준으로 실행합니다.

```powershell
python -m pip install --target video/.deps -r video/requirements.txt
python video/render.py
python video/verify.py
```

한 편만 다시 만들려면 `python video/render.py process` 또는 `python video/render.py trailer`를 실행합니다. 설치 패키지와 중간 장면 파일은 Git에서 제외합니다. 완성 MP4와 타임라인·검수 자료는 저장소에 보관합니다.

## 실제 자료와 표현 범위

- 수정 전 화면: 커밋 `60d073c`를 12/7에 실행해 촬영한 실제 캡처. 12/6에 촬영한 것처럼 설명하지 않습니다.
- 수정 후 화면: 12/7 개선판의 실제 캡처. 사진 위치 안내, 복수 감정, 글쓰기 도움 영역을 확대해 전후 3건을 비교합니다.
- 정지 화면을 편집한 소개 영상입니다. 사진 드래그의 연속 조작 화면이나 사용자가 실제로 올린 사진처럼 꾸미지 않습니다. 조작 검수는 WORKLOG.md·VALIDATION.md를 참조합니다.
- 교사 화면의 15명·90장은 로컬 검수용 가상 학생과 예시 그림입니다. 실제 학생의 이름·개인 코드·사진은 포함하지 않습니다.
- 완성 PDF 이미지는 첫 버전의 실제 PDF 렌더 결과입니다. 12/8 첫 화면·기억 카드 개선은 글로 소개하며 첫 버전 PDF를 최신 UI로 표시하지 않습니다.
- 12/8의 검사 28개·타입 검사·빌드 기록을 인용합니다. 오늘 새로 같은 검사를 실행했다고 표현하지 않습니다.
- 실제 기기 터치·학교망 동시 제출은 미검증 범위로 남깁니다.
- 배경음은 `render.py`가 사인파로 합성한 짧은 선율이며 외부 음원을 사용하지 않습니다. 한글 글꼴은 프로젝트의 Noto Sans KR(OFL), 그림은 프로젝트에서 직접 제작한 예시 자료입니다.

## 검수

`verify.py`는 두 MP4의 전체 디코딩, 길이·해상도·프레임률·오디오 확인과 모든 장면의 중간 프레임 추출을 수행합니다. 결과는 `output/validation.json`, 장면 모음은 `output/*-contact-sheet.jpg`에 기록합니다. 시각 검수와 수행 결과는 WORKLOG.md에 따로 남깁니다.

12/10에는 최종 링크·영상 재생·제출 항목을 검토하고 실제 작업을 커밋해 5일차 기록을 남겨야 합니다. 영상 제작만으로 과제 제출이 완료된 것은 아닙니다.
