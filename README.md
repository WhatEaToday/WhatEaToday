<div align="center">

# WhatEatToday

**냉장고에 있는 재료로 오늘 뭐 먹을지 정해 주는 웹**

가진 재료를 입력하면 지금 바로 만들 수 있는 요리를 추천하고,<br/>
조금만 더 사면 만들 수 있는 요리와 부족한 재료까지 알려 줍니다.

**[지금 써 보기 → what-ea-today.vercel.app](https://what-ea-today.vercel.app)**

![Status](https://img.shields.io/badge/Status-Live-brightgreen)
![License](https://img.shields.io/badge/License-TBD-lightgrey)

</div>

---

## 목차

1. [한눈에 보기](#한눈에-보기)
2. [왜 만들었나](#왜-만들었나)
3. [주요 기능](#주요-기능)
4. [사용 시나리오](#사용-시나리오)
5. [화면 구성](#화면-구성)
6. [설계 원칙](#설계-원칙)
7. [기술 스택](#기술-스택)
8. [프로젝트 구조](#프로젝트-구조)
9. [시작하기](#시작하기)
10. [로드맵](#로드맵)
11. [개발 기록](#개발-기록)
12. [협업 규칙](#협업-규칙)
13. [팀](#팀)

---

## 한눈에 보기

| 항목 | 내용 |
| --- | --- |
| 앱 이름 | WhatEatToday (오늘 뭐 먹지) |
| 플랫폼 | 웹 (휴대폰 브라우저 우선, PC에서도 사용) |
| 핵심 기능 | 검색으로 재료 입력 · 재료 기반 요리 추천 · 부족한 재료 장보기에 담기 · 다 쓴 재료 빼기 |
| 주 사용자 | 자취생, 맞벌이 가정처럼 장 본 재료를 다 못 쓰고 버리는 사람 |
| 시연 | <https://what-ea-today.vercel.app> (가입 없이 게스트로 바로 사용. 서버가 쉬고 있었으면 첫 화면이 30~60초 걸립니다) |

---

## 왜 만들었나

**1. 메뉴 고민이 요리보다 오래 걸린다.**
냉장고를 열어 보고도 무엇을 만들지 떠오르지 않아 결국 배달 앱을 엽니다.

**2. 사 둔 재료가 버려진다.**
한 번 쓰고 남은 대파 반 단, 두부 반 모가 냉장고 안쪽에서 잊히다가 유통기한을 넘깁니다.

**3. 레시피 검색은 재료가 아니라 요리 이름에서 시작한다.**
대부분의 레시피 서비스는 "김치찌개"처럼 요리 이름으로 찾습니다. 지금 있는 재료로 무엇을 만들 수 있는지 거꾸로 찾기는 어렵습니다.

WhatEatToday는 **가진 재료에서 출발해** 만들 수 있는 요리를 찾아 주는 것을 목표로 합니다.

---

## 주요 기능

### 1. 냉장고 재료 관리
가진 재료를 추가하고 냉장·냉동·실온으로 나눠 봅니다. 수량과 유통기한을 함께 적을 수 있습니다.

- **검색으로 추가:** 재료 이름을 검색해 자동완성 목록에서 고릅니다. "달걀"로 검색해도 "계란"이 나오도록 표준 이름으로 맞춰 저장해서, 이름이 달라 추천에서 빠지는 일을 막습니다.
- **기본재료 따로 등록:** 소금·간장처럼 늘 두고 쓰는 재료는 한 화면에서 한 번에 고릅니다.
- **사진으로 추가 (아직 없음):** 2주 개발 범위에서 뺐고, 시간이 남으면 붙입니다([할 일](docs/tasks.md#시간이-남으면)).

### 2. 재료 기반 요리 추천
레시피 217개(식품안전나라 198개 + 흔한 집밥 19개)에서 찾아 두 묶음으로 보여 줍니다.

- **지금 만들 수 있어요:** 주재료가 다 있는 요리 (양념은 2개까지 없어도 됩니다)
- **조금만 더 있으면 돼요:** 부족한 재료가 5개 이하인 요리를 적은 순으로

### 3. 부족한 재료를 장보기에 담기
레시피마다 있는 재료와 없는 재료를 나눠 보여 주고, 없는 재료를 버튼 하나로 장보기 목록에 담습니다.

### 4. 유통기한 임박 재료 우선 추천
유통기한이 가까운 재료를 쓰는 요리에 더 높은 점수를 줘 재료가 버려지지 않게 합니다. 홈에서는 오늘·내일까지인 재료와 이미 지난 재료를 모아 봅니다.

### 5. 다 쓴 재료 빼기
요리한 뒤 "만들었어요"를 누르고 다 쓴 재료를 고르면 냉장고에서 빠집니다.

### 6. 게스트로 시작, 원하면 가입
가입하지 않아도 모든 기능을 씁니다. 나중에 이메일로 가입하면 게스트로 넣어 둔 재료가 그대로 이어집니다.

---

## 사용 시나리오

> 퇴근 후 저녁, 냉장고에 계란·대파·밥·김치가 있고 기본재료도 등록해 두었다

홈을 열면 내일까지인 대파가 "곧 상하는 재료"에 보입니다. 추천 탭에는 김치볶음밥·계란볶음밥·계란찜·계란국이 "지금 만들 수 있어요"에, 당근 하나가 없는 계란말이가 "조금만 더 있으면 돼요"에 뜹니다. 대파를 쓰는 김치볶음밥을 골라 레시피를 따라 만들고, "만들었어요"를 눌러 다 쓴 대파와 밥을 냉장고에서 뺍니다.

```mermaid
sequenceDiagram
    participant U as 사용자
    participant A as WhatEatToday 앱
    participant R as 추천 로직

    U->>A: 냉장고 재료 확인·추가
    U->>A: 추천 탭 열기
    A->>R: 재료 목록 + 유통기한
    R-->>A: 바로 가능 / 조금 부족한 요리 목록
    A-->>U: 추천 요리와 부족한 재료 표시
    U->>A: 요리 선택
    A-->>U: 레시피 표시 (있는 재료 / 없는 재료)
    U->>A: 부족한 재료 장보기에 담기
    U->>A: 만들었어요 → 다 쓴 재료 빼기
```

---

## 화면 구성

| 홈 | 내 냉장고 | 추천 |
| :---: | :---: | :---: |
| <img src="docs/images/home.jpg" width="240" alt="홈: 오늘의 추천과 곧 상하는 재료"> | <img src="docs/images/fridge.jpg" width="240" alt="내 냉장고: 보관 위치별 재료 목록"> | <img src="docs/images/recommend.jpg" width="240" alt="추천: 지금 만들 수 있는 요리와 조금 부족한 요리"> |

| 레시피 상세 | 다 쓴 재료 고르기 | 장보기 |
| :---: | :---: | :---: |
| <img src="docs/images/recipe.jpg" width="240" alt="레시피 상세: 재료와 조리 순서"> | <img src="docs/images/cooked.jpg" width="240" alt="다 쓴 재료를 골라 냉장고에서 빼는 창"> | <img src="docs/images/shopping.jpg" width="240" alt="장보기: 부족한 재료 목록"> |

> 개발용 예시 데이터로 찍은 화면입니다 (2026-12-12). 음식 사진 출처: 식품안전나라 조리식품 레시피 DB, 재료 사진: Wikimedia Commons(CC0)

| 화면 | 하는 일 | 언제 쓰나 |
| --- | --- | --- |
| 첫 화면 | 게스트로 시작, 회원가입, 로그인 중 고르기 | 처음 열었을 때 |
| 홈 | 오늘의 추천, 곧 상하는 재료 | 앱을 열었을 때 |
| 내 냉장고 | 재료 추가(검색)·수정·삭제, 유통기한 관리, 기본재료 | 장 본 뒤, 요리한 뒤 |
| 추천 | 바로 가능한 요리, 재료가 조금 부족한 요리 | 메뉴를 고를 때 |
| 레시피 상세 | 필요한 재료(있음/없음), 조리 순서, 장보기에 담기, 만들었어요 | 요리할 때 |
| 장보기 | 부족한 재료 모아 보기, 직접 추가, 산 것 체크 | 장 보러 갈 때 |
| 마이 페이지 | 내 정보 보기, 로그아웃 | 가입한 뒤 홈 오른쪽 위 |

---

## 설계 원칙

**입력은 최소로.**
재료를 하나하나 입력하는 수고가 크면 쓰지 않게 됩니다. 검색 자동완성·자주 쓰는 재료 목록처럼 입력을 줄이는 방법을 먼저 고민하고, 이후 사진 인식으로 넓힙니다.

**있는 재료가 먼저.**
추천 순서는 새로 사야 할 재료가 적은 요리, 유통기한이 가까운 재료를 쓰는 요리가 앞에 오도록 합니다.

**결과는 이유와 함께.**
왜 이 요리가 추천됐는지(어떤 재료를 쓰는지, 무엇이 모자란지) 바로 보이게 합니다.

---

## 기술 스택

| 분야 | 기술 |
| --- | --- |
| 언어 | TypeScript (웹·서버 공통) |
| 웹 (모바일 우선) | React + Vite, React Router, TanStack Query, CSS Modules |
| 백엔드 | NestJS |
| DB | PostgreSQL + Prisma |
| 레시피 데이터 | 식품안전나라 조리식품 레시피 DB (공공 API) 198개 + 직접 정리한 집밥 19개 |
| 배포 | 웹 Vercel, 서버 Render, DB Neon |
| 협업 | GitHub Issues·PR, Figma, Microsoft Teams |

선택 이유: [ADR-001 기술 스택](docs/decisions/001-tech-stack.md) · [ADR-003 모바일 웹 전환](docs/decisions/003-mobile-web.md) · 배포 방법: [docs/deploy.md](docs/deploy.md)

---

## 프로젝트 구조

```
WhatEaToday/
├── apps/
│   ├── web/                  # 웹 (React + Vite, 휴대폰 화면 기준)
│   │   └── src/
│   │       ├── pages/        # 화면 (홈·내 냉장고·추천·장보기·레시피 상세·로그인 등)
│   │       ├── router.tsx    # 화면 주소
│   │       ├── components/   # 공통 컴포넌트(ui/), 하단 탭·화면 틀(layout/)
│   │       ├── api/          # 서버 API 호출, 가짜 데이터, 데이터 훅
│   │       └── styles/       # 디자인 토큰 tokens.css (피그마 Variables와 맞춤)
│   └── server/               # 서버 (NestJS)
│       ├── prisma/           # DB 스키마·마이그레이션
│       └── src/              # 기능별 모듈
├── packages/
│   └── shared/               # 웹·서버가 함께 쓰는 API 타입
├── .github/
│   ├── workflows/ci.yml      # PR마다 타입 검사·린트·테스트
│   ├── ISSUE_TEMPLATE/       # 버그·기능 이슈 양식
│   └── pull_request_template.md
├── docs/
│   ├── roles.md              # 역할 분담·2주 일정
│   ├── tasks.md              # 역할별 개발 할 일
│   ├── setup.md              # 개발 환경 세팅 가이드 (프론트·백엔드)
│   ├── deploy.md             # 배포 (Vercel·Neon·Render)
│   ├── backend.md            # 백엔드 개발 계획 (데이터 모델, 재료 이름 정규화, 추천 규칙)
│   ├── images/               # README 스크린샷
│   ├── decisions/            # 기술 의사결정 기록 (ADR)
│   └── troubleshooting/      # 트러블슈팅 기록
├── docker-compose.yml        # 로컬 PostgreSQL (백엔드)
├── render.yaml               # 서버 배포 설정 (Render)
├── .env.example              # 필요한 환경변수 이름
├── CONTRIBUTING.md           # 협업 규칙
├── CLAUDE.md                 # Claude(AI 도우미)가 먼저 읽는 프로젝트 요약
└── README.md
```

---

## 시작하기

> **처음이면 [개발 환경 세팅 가이드](docs/setup.md)를 따라 하세요.** 프론트엔드는 Docker 없이 5~10분이면 됩니다. 웹·서버 배포는 [배포 가이드](docs/deploy.md)를 봅니다.

### 준비물
- Node.js 22 이상, **npm 11 이상** (`npm install -g npm@11`, npm 10은 설치 중 오류가 납니다)
- Docker Desktop (백엔드만, 로컬 DB용)
- 브라우저 (PC의 크롬이나 휴대폰 브라우저)

### 처음 한 번
```bash
git clone https://github.com/WhatEaToday/WhatEaToday.git
cd WhatEaToday
cp .env.example apps/server/.env    # 서버 환경변수 (npm install보다 먼저: 설치 중 DATABASE_URL을 읽음)
npm install                         # 웹·서버·공용 패키지를 한 번에 설치
npm run db:up                       # PostgreSQL 실행 (Docker)
npm run db:migrate                  # DB 테이블 만들기
npm run db:seed                     # 마스터 재료와 레시피 217개 넣기 (키 필요 없음), 여러 번 돌려도 같음
# (백엔드만) npm run recipes:import -w server  # 식품안전나라에서 레시피를 새로 받아 recipes.json 갱신, 키 필요
```

### 매일
```bash
npm run dev:server    # 서버 → http://localhost:3000/ingredient-masters?q=계란 에서 계란이 나오면 정상, API 목록은 /docs
npm run dev:web       # 웹 → http://localhost:5173 (폰은 같은 와이파이에서 http://<PC IP>:5173)
```

웹은 기본으로 가짜 데이터를 씁니다. 실제 서버에 붙이려면 `apps/web/.env`에 `VITE_USE_MOCK=false`, 폰에서는 `VITE_API_URL=http://<PC의 IP>:3000`을 적습니다.

### PR 올리기 전
```bash
npm run typecheck && npm run lint && npm test
```

API 키 같은 비밀값은 커밋하지 않고 `.env.example`에 이름만 적어 공유합니다.

---

## 로드맵

2주 개발. 날짜별 계획은 [docs/roles.md](docs/roles.md#2주-일정)에 있습니다.

| 단계 | 내용 | 기간 | 상태 |
| --- | --- | --- | :---: |
| 환경 구축 | 저장소, 개발 환경, CI | 0일차 | 완료 |
| 각자 만들기 | 재료·레시피·추천 API, 화면 5개(가짜 데이터) | 1주차 | 완료 |
| 연결·다듬기 | 실제 API 연결, 장보기, 로그인, 배포, 디자인 | 2주차 월~수 | 완료 |
| 마무리 | 통합 테스트, 시연 준비 | 2주차 목~ | 진행 중 |

남은 일은 [이슈](https://github.com/WhatEaToday/WhatEaToday/issues)에서 봅니다.

---

## 개발 기록

개발하면서 부딪힌 문제와 내린 결정을 남깁니다. 새 문서는 각 폴더의 `_template.md`를 복사해 `NNN-제목.md`로 저장하고 아래 표에 한 줄 추가합니다.

### 트러블슈팅 — [`docs/troubleshooting`](docs/troubleshooting)
| # | 제목 | 분류 | 날짜 |
| --- | --- | --- | --- |
| - | 아직 없음 | | |

### 기술 의사결정 (ADR) — [`docs/decisions`](docs/decisions)
| # | 제목 | 상태 | 날짜 |
| --- | --- | --- | --- |
| 001 | [기술 스택: TypeScript 풀스택](docs/decisions/001-tech-stack.md) | 일부 대체(ADR-003) | 2026-11-30 |
| 002 | [이메일·비밀번호 로그인 추가 (선택)](docs/decisions/002-email-login.md) | 채택 | 2026-12-02 |
| 003 | [앱에서 모바일 우선 웹으로 전환](docs/decisions/003-mobile-web.md) | 채택 | 2026-12-02 |

---

## 협업 규칙

> 기여 방법과 전체 규칙은 [CONTRIBUTING.md](CONTRIBUTING.md)를 따릅니다.

- **브랜치:** `main`(배포용)과 `develop`(통합)을 두고(지금 사이트는 `develop`에서 자동 배포), 작업은 `feat/12-ingredient-input`처럼 develop에서 딴 브랜치에서 하고 PR로 develop에 합칩니다.
- **커밋:** `feat(recipe): 재료 기반 추천 추가`처럼 타입은 영어, 내용은 한국어 개조식으로 씁니다.
- **PR:** 리뷰 1명 승인 후 squash 머지, 하루 작업이 끝나면 꼭 push합니다.

---

## 팀

| 역할 | 담당 | GitHub |
| --- | --- | --- |
| 백엔드 | 서버 API, DB, 레시피 데이터, 추천 로직, 배포 | [@GongsBB](https://github.com/GongsBB) |
| 팀장 · 프론트 A | 홈, 내 냉장고, 로그인·회원가입, 공통 컴포넌트·디자인 토큰 | [@kimjh2567](https://github.com/kimjh2567) |
| 프론트 B | 추천, 레시피 상세, 장보기, API 연결 | [@Kimminseok509](https://github.com/Kimminseok509) |

자세한 분담과 주차별 계획: [docs/roles.md](docs/roles.md) · 역할별 개발 할 일: [docs/tasks.md](docs/tasks.md)
