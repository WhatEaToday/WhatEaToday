# 배포

웹과 서버를 인터넷 주소로 올려서, **폰이나 다른 PC에서 링크 하나로** 열 수 있게 한다.
같은 와이파이, 방화벽, 터널 같은 문제 없이 폰 테스트·PR 리뷰·시연을 할 수 있다.

| 대상 | 서비스 (무료) | 설정 파일 | 담당 | 언제 |
|---|---|---|---|---|
| 웹 | **Vercel** | `apps/web/vercel.json` | 팀장 | 1주차 (지금) |
| DB | **Neon** (PostgreSQL) | — | 백엔드 | 1주차 안 |
| 서버 | **Render** | `render.yaml` | 백엔드 | 1주차 안 (재료 API가 나온 뒤) |

비밀값(DB 주소, API 키)은 코드에 넣지 않고 각 서비스 화면의 환경변수에 넣는다.

---

## 1. 웹: Vercel (팀장)

1. https://vercel.com 에 **GitHub 계정으로** 가입한다.
2. **Add New → Project** → `WhatEaToday/WhatEaToday` 저장소를 고른다.
   - 목록에 없으면 **Adjust GitHub App Permissions**에서 `WhatEaToday` 조직 저장소를 허용한다. 조직 Owner 권한이 필요하다.
3. 설정 화면에서
   - **Root Directory: `apps/web`** (Edit를 눌러 고른다)
   - Framework, 설치·빌드 명령은 `apps/web/vercel.json`에 적혀 있어서 건드리지 않는다.
   - **Environment Variables**에 `DATABASE_URL` = `postgresql://whateatoday:whateatoday@localhost:5432/whateatoday`를 넣는다 (Production, Preview).
     설치할 때 서버의 `postinstall`(`prisma generate`)이 이 값을 읽는다. DB에 접속하지 않고 웹도 쓰지 않는 가짜 값이다(`.env.example`과 같음). 없으면 설치가 `Failed to load config file`로 실패한다.
4. **Deploy**. 1~2분 뒤 `https://<프로젝트>.vercel.app` 주소가 나온다.
5. **Settings → Git → Production Branch**를 `develop`으로 바꾼다. develop에 머지될 때마다 이 주소가 새로 배포된다.

### PR 미리보기
Vercel을 연결하면 **PR마다 미리보기 주소**가 자동으로 생기고 PR에 댓글로 달린다. 리뷰어는 코드를 받지 않고 링크로 화면을 확인한다. 폰으로도 그대로 열린다.

### 처음엔 가짜 데이터
환경변수를 넣지 않으면 웹은 **가짜 데이터**로 뜬다. 서버가 배포되면 아래 4단계에서 실제 서버로 바꾼다.

---

## 2. DB: Neon (백엔드)

1. https://neon.tech 에 가입하고 **New Project** → 지역은 **Asia Pacific (Singapore)**, PostgreSQL 17.
2. **Connection string**을 복사한다. `postgresql://...neon.tech/...?sslmode=require` 모양이다.
3. 이 주소는 비밀값이다. 팀즈·코드에 붙이지 않고 Render 환경변수에만 넣는다.
4. 주소는 두 가지다. `npx neon@latest env pull`로 받으면 `.env.local`(커밋 안 됨)에 둘 다 들어온다.
   - `DATABASE_URL`: 주소에 `-pooler`가 있는 풀링 주소. 서버가 평소 쿼리에 쓴다.
   - `DATABASE_URL_UNPOOLED`: `-pooler` 없는 직결 주소. 마이그레이션이 쓴다(`apps/server/prisma.config.ts`). 풀링 주소로 마이그레이션하면 잠금이 안 걸리거나 `prepared statement already exists` 같은 오류가 날 수 있다.
5. 마스터 재료·레시피 넣기(백엔드, 처음 한 번과 시드가 바뀔 때): `apps/server`에서 `DATABASE_URL=<직결 주소> npx tsx prisma/seed.ts` (PowerShell: `$env:DATABASE_URL="<직결 주소>"; npx tsx prisma/seed.ts`). 레시피는 저장소의 `prisma/recipes.json`에서 읽어서 식품안전나라 키가 필요 없다.
   - ⚠️ 시드는 레시피를 `recipes.json` + 집밥(`src/recipes/home-recipes.ts`)과 **똑같이 맞춘다: 목록에 없는 레시피는 지운다**(그 레시피에서 담은 장보기 줄은 연결만 끊김). 배포 DB에 돌리기 전에 지워질 레시피가 있는지 확인한다: 배포 DB의 `Recipe.sourceId` 중 파일·집밥에 없는 것이 지워진다 (2026-12-12 #93에서 중복 2개를 이렇게 지움). 레시피 데이터가 바뀌는 PR은 머지 뒤 시드를 한 번 돌려야 배포에 반영된다
   - 재료 이름을 바꾼 뒤 이미 저장된 이름을 맞추려면 `npm run recipes:renormalize -w server`(미리보기) → 바뀔 목록을 보고 `-- --apply`

---

## 3. 서버: Render (백엔드)

1. https://render.com 에 GitHub 계정으로 가입한다.
2. **New → Blueprint** → `WhatEaToday/WhatEaToday` 저장소를 고른다. 저장소 맨 위의 `render.yaml`을 읽어서 `whateatoday-server`를 만든다.
3. 환경변수를 넣으라고 나오면
   - `DATABASE_URL`: 2단계의 Neon 풀링 주소
   - `DATABASE_URL_UNPOOLED`: 2단계의 Neon 직결 주소
   - `FOOD_SAFETY_API_KEY`: 식품안전나라 API 키 (아직 없으면 비워 둔다)
4. **Apply**. 배포가 끝나면 `https://whateatoday-server.onrender.com/ingredient-masters?q=계란`에 계란이 나온다(서버·DB 정상). 상태 확인용 `/health`는 2026-12-06에 없앴고, Render는 포트가 열리는지로만 확인한다.
   - 시작할 때마다 DB 마이그레이션(`prisma migrate deploy`)이 자동으로 돈다.
   - develop에 머지될 때마다 다시 배포된다. 단, Render GitHub 앱이 `WhatEaToday` 조직에 설치돼 있어야 한다(조직 Owner가 Render **Account Settings → Git Providers**에서 설치). 앱이 없으면 자동 배포가 안 되고 Render 화면의 **Manual Deploy → Deploy latest commit**으로 올린다.

**무료 플랜 주의:** 15분 동안 요청이 없으면 서버가 잠든다. 잠든 뒤 첫 요청은 **30~60초** 걸린다. 시연 직전에는 위 자동완성 주소를 한 번 열어서 깨워 둔다.

---

## 4. 웹을 실제 서버에 연결 (2주차, 팀장)

서버 API가 준비되면 Vercel **Settings → Environment Variables**에 넣고 **Redeploy**한다.

| 이름 | 값 | 환경 |
|---|---|---|
| `VITE_API_URL` | `https://whateatoday-server.onrender.com` | Production, Preview |
| `VITE_USE_MOCK` | `false` | Production, Preview |

- `VITE_`로 시작하는 값은 빌드할 때 웹 코드에 들어가서 누구나 볼 수 있다. 비밀값은 넣지 않는다.
- 미리보기(Preview)에서 가짜 데이터를 계속 쓰고 싶으면 Preview에는 넣지 않는다.

**바꾸기 전에 필요한 것**
- 웹이 `POST /users/guest`로 받은 ID를 `X-User-Id`로 보내야 한다(F6). 지금 웹은 `demo-user` 고정값을 보내서 서버가 401을 준다.
- 서버의 추천(B7)·레시피 상세(B8)·장보기(B9) API가 있어야 그 화면이 404 없이 뜬다.

### 내 컴퓨터에서 실제 서버로 미리 써 보기 (누구나)

Vercel을 바꾸지 않고, 내 컴퓨터의 웹만 실제 서버(공용 Neon DB)에 붙인다. 서버·DB를 내 컴퓨터에 띄울 필요가 없다.

1. `apps/web/.env.local` 파일을 만들고 두 줄을 넣는다 (커밋되지 않는 파일).
   ```
   VITE_API_URL=https://whateatoday-server.onrender.com
   VITE_USE_MOCK=false
   ```
2. `npm run dev:web` → http://localhost:5173
3. 가짜 데이터로 돌아가려면 `.env.local`을 지우고 다시 켠다.

- 서버가 잠들어 있으면 첫 화면이 30~60초 걸린다. 먼저 https://whateatoday-server.onrender.com/ingredient-masters?q=계란 을 열어 깨운다.
- 위 "바꾸기 전에 필요한 것"이 끝나기 전에는 일부 화면이 오류로 보이는 게 맞다.
- API만 확인할 때는 브라우저나 `curl`로 바로 부른다. 예: https://whateatoday-server.onrender.com/ingredient-masters?q=계란

---

## 확인한 것과 아직 안 한 것

- 서버 배포 명령(`npm run build -w server` → `prisma migrate deploy` → `node dist/main.js`)과 웹 빌드(`npm run build`)는 로컬에서 그대로 돌려 서버 응답과 화면이 뜨는 것까지 확인했다.
- **Vercel 연결 완료 (2026-12-04)**: https://what-ea-today.vercel.app (develop 자동 배포). `/`, `/fridge`를 주소로 바로 열어도 화면이 뜨는 것까지 확인했다.
  - 처음 배포는 `DATABASE_URL`이 없어 설치 중 실패했다. 위 1단계의 가짜 값을 넣고 다시 배포해 해결했다.
- **Neon·Render 연결 완료 (2026-12-04)**: 서버 https://whateatoday-server.onrender.com (서버 정상, 게스트 발급·재료 추가·조회·삭제 확인). Neon production 브랜치에 마이그레이션 3개(B6 `master_shelf_days` 포함)와 시드(마스터 재료·레시피 200개)를 넣었다.
  - Render 서비스는 Blueprint가 아니라 Render API로 만들었다. `render.yaml`을 고쳐도 자동으로 반영되지 않으니 환경변수는 Render 화면에서 고친다.
  - **자동 배포 동작 (2026-12-05)**: 조직에 Render GitHub 앱을 설치한 뒤 develop 머지마다 자동 배포된다 (#34).
  - **DB 주소 전환 완료 (2026-12-05)**: Render `DATABASE_URL`은 풀링 주소(`-pooler`), `DATABASE_URL_UNPOOLED`는 직결 주소다. 배포 때 마이그레이션은 직결로 돈다(`prisma.config.ts`).
  - 서버 로그에 `sslmode=require` 관련 pg 경고가 나온다. 다음 pg 버전에서 뜻이 바뀐다는 안내이고 지금 접속은 정상이다.

## 나중에 할 일
- 서버 CORS를 Vercel 주소만 허용하게 좁히기 (지금은 모두 허용)
- B10(로그인) 머지 전에 Render 환경변수에 `JWT_SECRET`(32자 이상 무작위)을 넣는다. 없으면 서버가 시작하지 않는다
- 실제 서버 연결(F6) 때 Vercel 환경변수에 `VITE_USE_MOCK=false`, `VITE_API_URL`(Render 주소) 넣고 Redeploy (위 4단계). 그 전까지 배포 사이트는 가짜 데이터로 보이는 게 맞다
