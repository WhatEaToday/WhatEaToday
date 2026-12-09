# CLAUDE.md

Claude(AI 도우미)가 이 저장소에서 일할 때 먼저 읽는 파일이다. 팀이 정한 내용과 지금 상태를 짧게 적는다. 결정이 바뀌면 이 파일도 같이 고친다.

## 프로젝트
- **WhatEatToday (오늘 뭐 먹지)**: 냉장고 재료로 만들 수 있는 요리를 추천하는 **모바일 우선 웹**
- 핵심 흐름(시연): 재료 등록(검색·자동완성) → 추천(바로 가능 / 1~2개 부족) → 레시피 상세 → 부족한 재료를 장보기에 담기
- 기간: 2주 (2026-11-30 시작). 2주차 목요일 기능 동결, 금요일 시연
- 2주 범위에서 뺀 것: 사진으로 재료 추가, 바코드·영수증, 푸시 알림, 비밀번호 찾기·소셜 로그인 (`docs/tasks.md` "시간이 남으면")

## 팀
| 역할 | GitHub | 맡은 것 |
|---|---|---|
| 팀장 + 프론트 A | kimjh2567 (정현) | 홈, 내 냉장고, 재료 추가, 로그인·회원가입, 공통 컴포넌트, 디자인 토큰 |
| 프론트 B | Kimminseok509 | 추천, 레시피 상세, 장보기, API 연결 |
| 백엔드 | GongsBB | 서버 API, DB, 레시피 수집, 추천 로직, 배포(Neon·Render) |

- 할 일 번호: **A = 프론트 A, F = 프론트 B, B = 백엔드** (`docs/tasks.md`, Notion 기능명세서도 같은 표기)
- 다른 사람 영역(특히 `apps/server`)은 고치지 말고 이슈나 리뷰 코멘트로 알린다. 디자인은 피그마가 기준이다

## 기술 스택과 구조
- TypeScript 모노레포 (npm workspaces). **npm 11 이상 필수** (npm 10은 설치 중 `edgesOut` 오류)
- `apps/web`: React 19 + Vite + React Router + TanStack Query + CSS Modules. 휴대폰 폭 기준, PC에선 가운데 480px
  - 화면 `src/pages/`, 주소 `src/router.tsx`, 공통 컴포넌트 `src/components/ui/`, 하단 탭·화면 틀 `src/components/layout/`
  - API `src/api/` (client, mock, hooks). **기본은 가짜 데이터**, `VITE_USE_MOCK=false`일 때만 서버 사용
  - 디자인 토큰 `src/styles/tokens.css` (CSS 변수). 색·간격 값을 직접 쓰지 않는다
  - 아이폰 홈 바·노치는 `env(safe-area-inset-*)`. 아래 여백을 숫자로 고정하지 않는다
  - 공통 컴포넌트 미리보기 `/dev/components` (개발 서버에서만)
- `apps/server`: NestJS 12 + Prisma 7 + PostgreSQL. 재료 이름은 저장할 때 표준 이름으로 정규화(`IngredientMaster`의 `name`·`aliases`, `docs/backend.md`). 표 5개: User·Ingredient·Recipe·IngredientMaster·ShoppingItem
- `packages/shared`: 앱·서버 공용 API 타입. 바꿀 땐 프론트·백엔드 모두 리뷰
- 결정 기록: `docs/decisions/` — ADR-001 TypeScript 풀스택, ADR-002 선택 로그인(처음이면 첫 화면에서 게스트·가입·로그인 고름 — 12-09 개정, 가입하면 게스트 데이터 유지), ADR-003 앱(Expo) → 모바일 웹(React + Vite)

## 명령
```bash
npm install                 # 처음·pull 후 (apps/server/.env가 먼저 있어야 함: cp .env.example apps/server/.env)
npm run dev:web             # 웹 http://localhost:5173 (프론트는 이것만, Docker 불필요)
npm run dev:server          # 서버 http://localhost:3000 (백엔드, DB 필요: npm run db:up)
npm run typecheck && npm run lint && npm test   # PR 올리기 전
```

## 협업 규칙 (`CONTRIBUTING.md`)
- 브랜치: `develop`에서 `<타입>/<이슈번호>-<내용>`으로 따고, PR 대상은 `develop`. main·develop 직접 push 금지
- 커밋·PR 제목: `타입(영역): 한국어 개조식` (예: `feat(fridge): 재료 목록 추가`). 리뷰 1명 승인 후 **Squash and merge**
- PR 본문은 `.github/pull_request_template.md` 형식. 확인한 것과 안 한 것을 나눠 적는다
- 비밀값은 커밋하지 않는다(`.env`는 gitignore, 이름만 `.env.example`)

## 디자인 (피그마)
- 프레임 393 × 852. 상태바 59, 홈 바 34는 내용 없이 비우고 배경만 이어 칠한다. 하단 탭 64, 좌우 여백 16
- 메인 버튼 높이 52·모서리 14, 입력창 48·모서리 12, 카드 모서리 16. 메인 색 #22A06B, 경고 #E5484D
- 유통기한 배지: 남은 날과 상관없이 회색 하나 (2026-12-08 변경, 글자만 D-1·2일 지남·기한 없음)
- 글씨체: **Pretendard** (2026-12-08 Noto Sans KR에서 변경, 굵기 400·500·700)

## 배포 (`docs/deploy.md`)
- 웹 Vercel(`apps/web/vercel.json`, Root Directory `apps/web`, Production Branch `develop`, PR 미리보기), DB Neon, 서버 Render(`render.yaml`)
- 웹 주소: https://what-ea-today.vercel.app (2026-12-04 연결, Vercel 환경변수에 가짜 `DATABASE_URL` 필요)

## Claude에게
- 팀원 대부분이 개발 입문자다. **한국어로, 짧고 쉽게**, 명령은 복사해서 바로 쓸 수 있게 한 줄씩 준다
- 정현의 PC는 **Windows**(PowerShell, VS Code). 명령은 PowerShell 기준으로도 준다
- 큰 방향(범위·스택·디자인)은 바꾸기 전에 먼저 묻는다. 다른 사람 PR은 닫거나 머지하지 않는다
- 확인한 것과 못 한 것을 구분해서 말한다

## 지금 상태 (2026-12-04 기준, 바뀌면 고친다)
- 완료: 웹 전환(#14), 공통 컴포넌트 A2(웹), 추천 화면 F3(가짜 데이터), API 클라이언트·훅 F1·F2, 백엔드 스키마 B1(#5)
- 완료(12-04): Vercel 연결(팀장)
- 다음: 디자인 토큰·글씨체 A1, 탭 아이콘 A3, 내 냉장고 A4, 재료 추가 A5
- Notion 기능명세서는 팀 워크스페이스에 있다 (A·F·B 표기)
