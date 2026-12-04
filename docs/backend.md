# 백엔드 개발 계획

[역할 분담](roles.md)의 백엔드 몫을 어떻게 만들지 적는다. 일정과 범위는 roles.md가 기준이다. 외부 참고 자료(백엔드 초기 개발 로드맵)와 roles.md가 다르면 **roles.md를 따른다**.

- 코드: `apps/server/` (NestJS 12, Prisma 7, PostgreSQL), API 타입: `packages/shared/`
- API 목록: 서버를 띄우고 http://localhost:3000/docs (Swagger). 요청·응답 모양의 기준은 `packages/shared/src/index.ts`다.

## 참고 자료와 다른 점

| 항목 | 참고 자료 | 이 프로젝트 (roles.md 기준) |
|---|---|---|
| 서버 | Spring Boot / FastAPI / NestJS 중 선택 | NestJS ([ADR-001](decisions/001-tech-stack.md)) |
| 로그인 | 회원가입·소셜 로그인, `Users`에 이메일 | 2주 범위에서 뺌. 기기당 임시 사용자 1명 |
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
| `Recipe`, `RecipeIngredient` | 수집한 레시피와 재료. `raw`에 공공 API 원문 조각을 남긴다 |
| `IngredientMaster` | 표준 재료 이름 (계란, 대파 …) |
| `IngredientAlias` | 다른 이름 → 표준 이름 (달걀 → 계란). `alias`는 유일 |
| `ShoppingItem` | 장보기 목록 |

## 재료 이름 정규화

추천은 사용자 재료 이름과 레시피 재료 이름이 같아야 맞는다. "달걀"과 "계란"이 다르면 추천이 빠진다.

**규칙: 저장할 때 표준 이름으로 바꿔 저장한다.**

1. 앞뒤 공백을 지운다(`trim`).
2. `IngredientMaster.name`이나 `IngredientAlias.alias`에 맞으면 표준 이름으로 바꾼다.
3. 둘 다 없으면 입력한 이름 그대로 저장한다(마스터에 없는 재료도 등록·매칭된다).

- `Ingredient`, `RecipeIngredient`에는 마스터 FK를 걸지 않는다. 매칭은 지금처럼 이름 문자열 비교다. FK를 걸면 마스터에 없는 재료마다 분기가 생기는데, 레시피 200개 규모에서는 얻는 게 없다.
- 시드에서 표준 이름 자신도 별칭 표에 넣는다. 그래야 표준 이름과 다른 재료의 별칭이 겹치는 것을 DB가 막는다. API 응답(`IngredientMaster.aliases`)에서는 표준 이름 자신을 뺀다.
- 마스터를 나중에 고치면 이미 저장된 이름은 그대로다. 그래서 `RecipeIngredient.raw`(원문)를 남기고, 마스터를 고친 뒤 원문에서 다시 정규화하는 스크립트를 레시피 수집과 함께 만든다.
- 앱은 재료를 등록할 때 `GET /ingredient-masters?q=`(자동완성)에서 고르게 해서 처음부터 표준 이름이 들어오게 한다.

### 식품안전나라 원문 모양 (2026-11-30 샘플 조회)

`COOKRCP01` API의 `RCP_PARTS_DTLS`는 재료가 한 덩어리 글로 온다.

```
[1인분]조선부추 50g, 날콩가루 7g(1⅓작은술)
·양념장 : 저염간장 3g(2/3작은술), 다진 대파 5g(1작은술), 참깨 약간
```

- 줄바꿈과 쉼표로 나누고, `[1인분]`·`고명`·`·양념장 :` 같은 소제목을 지운다.
- 이름 뒤의 분량(`50g(1⅓작은술)`, `약간`)은 `amount`로, 앞의 손질법(`다진`)은 떼고 이름만 남긴다.
- 나누는 데 실패한 조각과 마스터에 없는 이름은 로그로 모아 마스터 시드를 채운다.
- 이미지 주소가 `http://`다. 같은 주소가 `https://`로도 열려서(2026-12-02 확인) 수집할 때 `https://`로 바꿔 저장한다. 모바일 웹을 https로 띄울 때 http 이미지가 막히는(mixed content) 것을 막는다. 시연 날 외부 서버가 느릴까 걱정되면 수집할 때 이미지를 서버에 내려받아 직접 서빙하는 방법도 있다.

## 모바일 웹에서 쓰기 (2026-12-02 앱 → 모바일 웹 전환)

- 서버 API·DB·`packages/shared`는 그대로다. 게스트 `X-User-Id`, 로그인 `Authorization: Bearer` 모두 헤더로 보내므로 쿠키·CSRF 설정이 필요 없다.
- 브라우저는 이 헤더가 붙으면 요청 전에 사전 확인(OPTIONS)을 보낸다. `main.ts`의 CORS가 세 헤더(`Content-Type`, `Authorization`, `X-User-Id`)를 허용하고 결과를 하루 캐시한다.
- 폰 브라우저에서 `http://<PC IP>:3000`으로 붙는다(서버는 모든 네트워크 주소에서 받음).

## 추천 규칙 (1차)

`GET /recommendations` → `RecommendResponse`

- 점수 = 레시피 재료 중 내가 가진 비율(가진 재료 수 ÷ 전체 재료 수)
- 유통기한 3일 이내 재료를 쓰면 가산점
- 모자란 재료 0개 → `readyNow`, 1~2개 → `almost`, 3개 이상은 빼고 점수 순으로 정렬
- 소금·물처럼 거의 모든 집에 있는 재료를 모자란 재료로 셀지는 추천 API 만들 때 정한다.

## 할 일 (roles.md 일정)

| 날 | 할 일 | 상태 |
|---|---|---|
| 1 (월) | 스키마·공용 타입 확정: 마스터 재료·별칭 테이블, `RecipeIngredient.raw`, `ShoppingItemInput`·`IngredientMaster` 타입, Swagger | 완료 |
| 2 (화) | 재료 API `GET/POST/PATCH/DELETE /ingredients` (저장할 때 정규화), 게스트 발급 `POST /users/guest`와 가드(`X-User-Id`), 에러 `{ message }` 통일, 기능 모듈 뼈대 (B2·B3·B4) | 완료 |
| 3 (수) | 레시피 수집 스크립트 (원문 파싱, `raw` 저장) | 예정 |
| 4 (목) | 마스터 재료 시드(`npm run db:seed`, 보관 일수 `shelfDays` 포함), 자동완성 API (B6) | 완료 |
| 4 (목) | 수집 마무리, 재정규화 스크립트 (B5와 함께) | 예정 |
| 5 (금) | 추천 API | 예정 |
| 6 (월) | 장보기 API, 레시피 상세 API | 예정 |
| 7 (화) | 추천 점수 조정 (임박 재료 가산점) | 예정 |

## 로컬 실행 주의

- `npm install`보다 **먼저** `cp .env.example apps/server/.env`를 해야 한다. 설치 중 `prisma generate`가 `DATABASE_URL`을 읽어서, `.env`가 없으면 `PrismaConfigEnvError`로 설치가 실패한다.
- DB 없이 서버를 띄우면 `/docs`는 열리지만 `/health`는 500이 난다. `npm run db:up`(Docker)으로 DB를 먼저 띄운다.
