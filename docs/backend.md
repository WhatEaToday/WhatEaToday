# 백엔드 개발 계획

[역할 분담](roles.md)의 백엔드 몫을 어떻게 만들지 적는다. 일정과 범위는 roles.md가 기준이다. 외부 참고 자료(백엔드 초기 개발 로드맵)와 roles.md가 다르면 **roles.md를 따른다**.

- 코드: `apps/server/` (NestJS 12, Prisma 7, PostgreSQL), API 타입: `packages/shared/`
- API 목록: 서버를 띄우고 http://localhost:3000/docs (Swagger). 요청·응답 모양의 기준은 `packages/shared/src/index.ts`다.

## 참고 자료와 다른 점

| 항목 | 참고 자료 | 이 프로젝트 (roles.md 기준) |
|---|---|---|
| 서버 | Spring Boot / FastAPI / NestJS 중 선택 | NestJS ([ADR-001](decisions/001-tech-stack.md)) |
| 로그인 | 회원가입·소셜 로그인, `Users`에 이메일 | 게스트로 시작, 원하면 이메일·비밀번호 가입 (B10, [ADR-002](decisions/002-email-login.md)). 소셜 로그인은 뺌 |
| 재료 입력 | 텍스트·바코드·영수증 OCR | MVP는 직접 입력 + 자동완성. 바코드·영수증·사진은 시간 남으면 |
| 레시피 | 공공 API / 자체 DB / LLM 생성 | 식품안전나라 API에서 100~200개 수집. LLM 생성은 하지 않음 |
| API 경로 | `/api/fridge/ingredients`, `/api/recipes/recommend` | `/ingredients`, `/recommendations` |
| 사용자 냉장고 | `User_Fridge` 테이블 | `Ingredient` 테이블 (같은 역할) |

참고 자료에서 가져온 것: **마스터 재료 테이블로 이름 정규화**, Swagger API 문서, 규칙 기반 1차 추천(아래).

## 데이터 모델

`apps/server/prisma/schema.prisma`

| 테이블 | 하는 일 |
|---|---|
| `User` | 기기당 임시 사용자 |
| `Ingredient` | 내 냉장고 재료 (이름, 수량, 보관 위치, 유통기한) |
| `Recipe` | 수집한 레시피. 재료는 `ingredients` 칸에 원문 순서 JSON 배열 `[{ name, amount, raw }]`로 (`raw`는 공공 API 원문 조각) |
| `IngredientMaster` | 표준 재료 이름 (계란, 대파 …). `aliases` 칸에 다른 이름 목록 (달걀 → 계란) |
| `ShoppingItem` | 장보기 목록 |

- id는 `User`만 UUID(X-User-Id로 쓰여 짐작되면 안 됨), 나머지는 순번. API에서는 모두 문자열로 준다 (2026-12-08)
- 레시피 재료 표와 별칭 표는 2026-12-08에 위 두 칸으로 합쳤다. 레시피 재료는 늘 레시피 단위로 읽고, 별칭은 93개 규모라 따로 표를 둘 이유가 없었다

## 재료 이름 정규화

추천은 사용자 재료 이름과 레시피 재료 이름이 같아야 맞는다. "달걀"과 "계란"이 다르면 추천이 빠진다.

**규칙: 저장할 때 표준 이름으로 바꿔 저장한다.**

1. 앞뒤 공백을 지운다(`trim`).
2. `IngredientMaster.name`이나 `IngredientMaster.aliases`에 있으면 표준 이름으로 바꾼다.
3. 둘 다 없으면 입력한 이름 그대로 저장한다(마스터에 없는 재료도 등록·매칭된다).

- `Ingredient`, 레시피 재료에는 마스터 FK를 걸지 않는다. 매칭은 지금처럼 이름 문자열 비교다. FK를 걸면 마스터에 없는 재료마다 분기가 생기는데, 레시피 200개 규모에서는 얻는 게 없다.
- 이름·별칭이 재료끼리 겹치면 안 된다(한 이름은 한 재료로만 바뀐다). DB 제약 대신 `master-seed-data.spec.ts`가 시드 목록을 검사한다. `aliases`에는 표준 이름 자신을 넣지 않는다.
- 마스터를 나중에 고치면 이미 저장된 이름은 그대로다. 그래서 레시피 재료의 `raw`(원문)를 남기고, 마스터를 고친 뒤 원문에서 다시 정규화하는 스크립트를 레시피 수집과 함께 만든다.
- 앱은 재료를 등록할 때 `GET /ingredient-masters?q=`(자동완성)에서 고르게 해서 처음부터 표준 이름이 들어오게 한다.
- 자동완성 오타: 글자가 그대로 맞는 재료가 없을 때만 한글을 자모로 나눠(우유 → ㅇㅜㅇㅠ) 1~2개 다른 재료를 가까운 순 5개까지 준다(우ㅠ → 우유, ㄷ라걀 → 계란). 자모 3개 미만은 보지 않는다. 자모로 못 잡는 오타(영문 자판 dndb → 우유)는 `IngredientMaster.typos`에 적고, 저장할 때도 별칭처럼 표준 이름으로 바꾼다 (`src/ingredient-masters/jamo.ts`, 2026-12-08) `&typo=false`면 오타 찾기를 끄고 글자가 맞는 재료만 준다(기본 켜짐, true·false 말고는 400, #64).

### 식품안전나라 원문 모양 (2026-11-30 샘플 조회)

`COOKRCP01` API의 `RCP_PARTS_DTLS`는 재료가 한 덩어리 글로 온다.

```
[1인분]조선부추 50g, 날콩가루 7g(1⅓작은술)
·양념장 : 저염간장 3g(2/3작은술), 다진 대파 5g(1작은술), 참깨 약간
```

- 줄바꿈과 쉼표로 나누고, `[1인분]`·`고명`·`·양념장 :` 같은 소제목을 지운다.
- 이름 뒤의 분량(`50g(1⅓작은술)`, `약간`)은 `amount`로, 앞의 손질법(`다진`)은 떼고 이름만 남긴다.
- 나누는 데 실패한 조각과 마스터에 없는 이름은 로그로 모아 마스터 시드를 채운다.
- 쉼표는 괄호 밖에서만 나눈다(`양념(간장 1큰술, 설탕 1작은술)`은 한 조각). 분량이 없는 재료(`고수`, `김가루`)도 살리고 분량은 빈 글자로 둔다.

### 수집할 레시피 고르기 (2026-12-04, 전체 1156건 중 200개)

- 요리 종류별 개수: 밥 40, 국&찌개 40, 일품 50, 반찬 50, 후식 20. 재료가 적은 반찬만 잔뜩 뽑히지 않게 나눈다.
- 빼는 것: 사진·조리 순서가 없음, 못 읽은 조각이 있음, 이름에 괄호·숫자가 남음, 재료가 2~15개가 아님.
- 순서: 기본 양념(마스터 분류 `양념`과 물)을 뺀 주재료 중 마스터에 있는 비율이 높은 순. 소금·물이 많은 레시피가 점수를 부풀리지 않게 한다.
- 다시 돌리면 이번 목록과 DB를 똑같이 맞춘다(고르지 않은 예전 레시피는 지움).
- 한 레시피에 같은 재료가 두 줄일 수 있다(육수용 대파, 고명용 대파). 상세 화면에는 그대로 보여 주고, **추천(B7)은 재료 이름을 중복 없이 센다.**
- 이미지 주소가 `http://`다. 같은 주소가 `https://`로도 열려서(2026-12-02 확인) 수집할 때 `https://`로 바꿔 저장한다. 모바일 웹을 https로 띄울 때 http 이미지가 막히는(mixed content) 것을 막는다. 시연 날 외부 서버가 느릴까 걱정되면 수집할 때 이미지를 서버에 내려받아 직접 서빙하는 방법도 있다.

## 모바일 웹에서 쓰기 (2026-12-02 앱 → 모바일 웹 전환)

- 서버 API·DB·`packages/shared`는 그대로다. 게스트 `X-User-Id`, 로그인 `Authorization: Bearer` 모두 헤더로 보내므로 쿠키·CSRF 설정이 필요 없다.
- 브라우저는 이 헤더가 붙으면 요청 전에 사전 확인(OPTIONS)을 보낸다. `main.ts`의 CORS가 세 헤더(`Content-Type`, `Authorization`, `X-User-Id`)를 허용하고 결과를 하루 캐시한다.
- 폰 브라우저에서 `http://<PC IP>:3000`으로 붙는다(서버는 모든 네트워크 주소에서 받음).

## 추천 규칙 (1차)

`GET /recommendations` → `RecommendResponse`

- 코드: `apps/server/src/recommendations/recommend.ts` (규칙은 순수 함수, 단위 테스트 `recommend.spec.ts`)
- 재료 이름은 레시피마다 중복 없이 센다 (대파 두 줄 → 한 번)
- **기본 재료**: 물·소금·후추·설탕·식용유·간장·참기름·참깨·식초·고춧가루·된장 11가지 (`BASIC_INGREDIENTS`, 된장은 B11에서 추가). 새 게스트를 만들 때 냉장고에 처음부터 넣는다(#70, 이미 있던 사용자는 migration으로 한 번 채움). `have`·점수·"하나는 가져야 함"에서는 빼고, 냉장고에서 지웠으면 `missing`에 넣는다. 고추장·카레가루처럼 없을 수 있는 양념은 센다
  - 이유: 레시피 평균 재료 10.4개 중 2.6개가 양념·물이라, 다 세면 재료 7개 냉장고에서 추천이 1개뿐이었다(기본 목록 제외 시 11개, 양념 분류 전체 제외 시 14개지만 카레가루 없는 카레가 "바로 가능"으로 뜸)
- 점수 = 가진 재료 수 ÷ 센 재료 수 × 100, 유통기한이 **오늘·내일**인 재료를 쓰면 +20 (웹 "임박"과 같은 기준) (이미 지난 재료는 가산점 없음). 날짜는 한국 시간 기준
- 모자란 재료 0개 → `readyNow`, 1~2개 → `almost`, 3개 이상은 뺀다. 가진 재료가 0개인 요리와 기본 재료뿐인 요리도 뺀다
- 점수 높은 순, 같으면 제목 순

## 레시피 상세 (B8)

`GET /recipes/:id` → `Recipe`. 재료 줄마다 `have`(냉장고에 있으면 true, 기본 재료도 마찬가지 #70, 같은 재료 두 줄은 같은 값)를 붙인다. 재료는 원문 순서(`Recipe.ingredients` 배열 순서)대로 준다.


## 장보기 (B9)

`GET/POST /shopping-items`, `PATCH/DELETE /shopping-items/:id`, `POST /shopping-items/from-recipe/:recipeId`

- 이름은 저장할 때 표준 이름으로 (달걀 → 계란). 한 사람이 같은 재료를 두 줄 담지 못하게 `(userId, name)` 유일 제약
- 이미 있는 재료를 다시 담으면 새 줄 대신 체크를 푼다 (산 것을 또 사야 할 때)
- 부족한 재료 담기: 같은 재료 두 줄은 한 번만, 냉장고에 있는 것(지운 기본 재료는 담는다 #70)·이미 목록에 있는(안 산) 것은 뺀다. 산 것으로 체크된 채 남은 재료는 체크를 풀어 다시 살 것으로 돌린다. 이번에 담긴 것만 원문 순서로 돌려준다. 두 번 빨리 눌러도 DB 제약으로 한 번만 담긴다
- 레시피가 지워지면 장보기 줄은 남기고 `fromRecipeId`만 null (`onDelete: SetNull`)
- 남의 항목은 체크·삭제할 수 없다 (404)

## 로그인 (B10)

`POST /auth/signup`, `POST /auth/login`, `GET /auth/me` → `AuthResponse`·`AuthUser` ([ADR-002](decisions/002-email-login.md))

- 가입은 지금 게스트(`X-User-Id`)에 이메일·비밀번호·닉네임을 붙인다. 새 사용자를 만들지 않아 재료·장보기가 이어진다. 가입 응답에도 토큰을 준다
- 가드: `Authorization: Bearer <토큰>`이 있으면 그 사용자, 틀린 토큰은 401(게스트로 넘기지 않음). 없으면 `X-User-Id`. **가입한 계정은 `X-User-Id`만으로 401**
- 토큰: HS256 JWT를 Node 내장 crypto로 만든다(라이브러리 없음, `src/auth/token.ts`). 액세스 토큰 30분(`ACCESS_TOKEN_MINUTES`). 리프레시 토큰 14일(`REFRESH_TOKEN_DAYS`)은 무작위 값이고 DB에는 해시만 저장, `POST /auth/refresh` 때마다 교체한다(ADR-002 개정). 비밀키 `JWT_SECRET`(32자 이상), 운영에서 없으면 서버가 시작하지 않는다
- 비밀번호: scrypt + 사용자별 salt (`src/auth/password.ts`). 8~72자
- 이메일은 앞뒤 공백을 빼고 소문자로 저장·비교한다 (휴대폰 자동 대문자)
- 로그인 실패는 "IP|이메일"당 10분에 5번, IP 하나당 100번, 이메일 하나당 20번까지(넘으면 429, 단 그 이메일로 이미 틀린 IP에만 걸어 본인은 잠기지 않음). IP는 Cloudflare가 넣는 `CF-Connecting-IP`로 읽는다(Render 앞에 Cloudflare가 있어 `req.ip`는 요청마다 바뀜). IPv6는 /64로 묶는다. 확인 전에 먼저 세고 성공하면 되돌린다(동시 요청으로 못 빠져나가게). 없는 이메일도 같은 scrypt 계산을 해 응답 시간이 같다. 서버 메모리에 둔다(서버 1대). 틀린 이유(이메일 없음·비밀번호 틀림)는 구분해 알려 주지 않는다
- 가입 `POST /auth/signup`은 성공·실패와 상관없이 IP당 10분에 20번, 게스트 발급 `POST /users/guest`는 IP당 10분에 60번(넘으면 429). 이미 가입한 계정의 가입 요청은 scrypt 계산 전에 409로 거른다
- 클라이언트가 `CF-Connecting-IP`를 직접 넣어 보내면 Cloudflare가 서버에 닿기 전에 403(error code 1000)으로 막는다(2026-12-07 실서버 확인). 그래서 헤더를 속여 제한을 피할 수 없다

## 할 일 (roles.md 일정)

| 날 | 할 일 | 상태 |
|---|---|---|
| 1 (월) | 스키마·공용 타입 확정: 마스터 재료·별칭 테이블, `RecipeIngredient.raw`, `ShoppingItemInput`·`IngredientMaster` 타입, Swagger | 완료 |
| 2 (화) | 재료 API `GET/POST/PATCH/DELETE /ingredients` (저장할 때 정규화), 게스트 발급 `POST /users/guest`와 가드(`X-User-Id`), 에러 `{ message }` 통일, 기능 모듈 뼈대 (B2·B3·B4) | 완료 |
| 3 (수) | 레시피 수집 스크립트 `npm run recipes:import -w server` (원문 파싱, `raw` 저장, 200개) (B5) | 완료 |
| 4 (목) | 마스터 재료 시드(`npm run db:seed`, 보관 일수 `shelfDays` 포함), 자동완성 API (B6) | 완료 |
| 4 (목) | 재정규화 스크립트 `npm run recipes:renormalize -w server` (기본은 미리보기, `-- --apply`로 적용) (B5) | 완료 |
| 5 (금) | 추천 API `GET /recommendations` (B7) | 완료 |
| 6 (월) | 레시피 상세 API `GET /recipes/:id` (B8, 재료마다 `have`, 원문 순서 `position`) | 완료 |
| 6 (월) | 장보기 API `/shopping-items` (B9) | 완료 |
| 7 (화) | 로그인 API (B10) | 완료 |
| 8 (수) | 추천 점수 조정 (임박 재료 가산점) | 완료 |

## 로컬 실행 주의

- `npm install`보다 **먼저** `cp .env.example apps/server/.env`를 해야 한다. 설치 중 `prisma generate`가 `DATABASE_URL`을 읽어서, `.env`가 없으면 `PrismaConfigEnvError`로 설치가 실패한다.
- DB 없이 서버를 띄우면 `/docs`는 열리지만 DB를 쓰는 API(예: `/ingredient-masters?q=계란`)는 500이 난다. `npm run db:up`(Docker)으로 DB를 먼저 띄운다.
