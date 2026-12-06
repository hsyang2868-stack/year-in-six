# 배포와 제출 준비

## 현재

- 웹은 정적 파일만 사용하며 dist/가 배포 대상입니다.
- 공개 웹: https://year-in-six-2026-memories.bronze-basil-7835.chatgpt.site
- Sites 프로젝트: appgprj_6b14e7b37e5c81919c6f2f2a0f57966f. 커밋 df3e6be 배포 성공 후 공개 화면의 예시 앨범 동작 확인.
- Public GitHub 저장소 생성 완료: https://github.com/hsyang2868-stack/year-in-six
- Git Credential Manager 인증 완료. 기존 4개 커밋을 그대로 업로드하고 로컬 HEAD와 origin/main SHA 일치를 확인했습니다.
- Sites의 소스 보관은 과제의 Public GitHub 저장소 조건을 대신하지 않습니다.

## GitHub 자동 배포

1. 현재 전체 Git 이력을 origin/main에 업로드했습니다. 앞으로 실제 수정 후 커밋하고 `git push`하면 됩니다.
2. 저장소 Settings → Pages의 Source를 GitHub Actions로 설정했습니다. 초기 실행은 Pages 미설정 때문에 실패했지만 JavaScript 검사는 통과했습니다.
3. 포함된 `.github/workflows/pages.yml`이 main 푸시마다 정적 dist/를 검사 후 배포합니다.
4. 과제 제출용 기본 주소는 위의 검증한 Sites 공개 웹입니다. GitHub Pages의 추가 배포 결과는 Actions에서 확인할 수 있습니다.

오늘 커밋 수가 여러 개여도 커밋 날짜는 1일입니다. 12월 7·8·9·10일에도 실제 변경을 커밋·푸시해야 5일이 됩니다. 과거 날짜로 커밋하지 않고 force push와 squash를 사용하지 않습니다.

공식 워크플로 참고: https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages
