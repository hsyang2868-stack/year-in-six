# 배포와 제출 준비

## 현재

- 웹은 정적 파일만 사용하며 dist/가 배포 대상입니다.
- 공개 웹: https://year-in-six-2026-memories.bronze-basil-7835.chatgpt.site
- Sites 프로젝트: appgprj_6b14e7b37e5c81919c6f2f2a0f57966f. 커밋 df3e6be 배포 성공 후 공개 화면의 예시 앨범 동작 확인.
- Public GitHub 저장소 생성 완료: https://github.com/hsyang2868-stack/year-in-six
- 브라우저 GitHub 로그인은 완료됐습니다. 원본 커밋 이력을 푸시하기 위한 이 컴퓨터의 Git Credential Manager 인증이 남아 있습니다.
- Sites의 소스 보관은 과제의 Public GitHub 저장소 조건을 대신하지 않습니다.

## GitHub 연결 후

1. 이미 생성한 빈 Public 저장소 `year-in-six`에 현재 전체 Git 이력을 그대로 푸시합니다. origin은 설정되어 있습니다.
2. 저장소 Settings → Pages에서 Source를 GitHub Actions로 선택합니다.
3. 포함된 `.github/workflows/pages.yml`을 실행합니다. 정적 dist/를 검사 후 배포합니다.
4. 저장소 주소와 실제 배포 주소를 CHECKLIST.md에 기록합니다. 공개 상태와 로그인하지 않은 창에서 열리는지 확인합니다.

오늘 커밋 수가 여러 개여도 커밋 날짜는 1일입니다. 12월 7·8·9·10일에도 실제 변경을 커밋·푸시해야 5일이 됩니다. 과거 날짜로 커밋하지 않고 force push와 squash를 사용하지 않습니다.

공식 워크플로 참고: https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages
