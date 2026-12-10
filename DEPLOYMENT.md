# 배포와 제출 준비

- 기본 웹: https://year-in-six-2026-memories.bronze-basil-7835.chatgpt.site
- 교사 자료함: https://year-in-six-2026-memories.bronze-basil-7835.chatgpt.site/teacher
- Public 코드 저장소: https://github.com/hsyang2868-stack/year-in-six
- 기존 Sites 프로젝트 ID를 유지합니다. 공개 화면은 공개하되 학생 제출물과 교사 자료함 데이터는 서버에서 권한을 검사합니다.

## 서버와 저장소

12/7 학급 제출 기능부터 Vinext 기반 서버를 사용합니다. 편집기 소스는 public/, 서버 API는 lib/classroom.mjs와 app/api/[...path]/route.ts입니다. .openai/hosting.json은 D1 DB, R2 BUCKET 바인딩을 선언하며 static 설정은 사용하지 않습니다. Sites 배포는 dist/server/index.js와 dist/client를 사용하고, 생성된 drizzle 마이그레이션을 운영 DB에 적용합니다.

운영 환경의 TEACHER_EMAILS는 허용된 교사 이메일 목록이며 Sites의 비밀 환경 설정으로 관리합니다. 소스와 클라이언트 번들에 관리자 비밀번호·키를 넣지 않습니다. 교사 신원은 Sites의 Sign in with ChatGPT를 사용하고 학급 소유권은 신원 ID로 검사합니다. 학생은 별도 계정 없이 무작위 개인 코드로 접속합니다. 로그인 확인에는 SHA-256 해시를 사용하고, 교사의 코드 재조회를 위해 AES-GCM 암호문을 보관합니다. STUDENT_CODE_KEY는 32바이트 키의 64자리 hex이며 Sites 비밀 환경 설정에 저장합니다. 기존 키를 변경하면 기존 암호문을 읽을 수 없으므로 보존해야 합니다. 기존 해시 전용 학생은 재발급 전까지 코드 재조회만 지원되지 않습니다.

## 로컬 개발

1. Node.js 24 이상에서 npm ci.
2. .dev.vars에 로컬 모의 교사 TEACHER_EMAILS="seedy@sites.test" 설정. 이 파일은 Git에서 제외합니다.
3. npm run build 후, 생성된 dist/server/wrangler.json으로 로컬 DB에 마이그레이션을 적용합니다:

```
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_dizzy_the_enforcers.sql
```

추가 마이그레이션 drizzle/0001_student_code_display.sql도 같은 명령으로 적용합니다. .dev.vars에 로컬 전용 STUDENT_CODE_KEY를 설정합니다.

4. npm run dev. 기본 주소 http://127.0.0.1:5173 에서 ‘교사 자료함’ 링크를 눌러 개발용 로그인을 사용합니다. 모의 로그인은 배포에 포함하지 않습니다.

## 검증과 공개

node --test tests/*.test.mjs, npx tsc --noEmit, npm run build를 확인합니다. Sites 스킬의 source helper로 소스 커밋·푸시·아카이브를 만들고 같은 프로젝트에 저장·배포합니다. 성공 버전은 WORKLOG.md에 기록합니다.

GitHub Actions는 소스 문법·테스트·타입·서버 빌드를 검증합니다. GitHub Pages는 서버 API와 비공개 DB를 지원하지 않아 새 학급 제출판을 배포하지 않습니다. 제출용 주소는 위 Sites 주소를 사용하세요. 기존 커밋 이력은 재작성하지 않고 매일 실제 변경을 기록합니다.

학생 자료, 개인 코드 CSV, .dev.vars, DB와 R2의 로컬 상태, 다운로드한 검수 파일은 Git에 올리지 않습니다. snapshots/가 아닌 screenshots/에는 직접 만든 예시 그림과 가상 학생 화면만 보관합니다.
