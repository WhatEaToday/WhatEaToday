/**
 * 앱(apps/mobile)과 서버(apps/server)가 함께 쓰는 API 타입.
 *
 * 규칙
 * - 서버가 주고받는 데이터 모양이 바뀌면 이 파일부터 고친다.
 * - 타입만 둔다. 런타임 코드(함수, 상수)는 넣지 않는다. 서버는 `import type`으로만 가져온다.
 * - 날짜는 JSON으로 오가므로 ISO 문자열('2026-12-05')로 둔다.
 */

/** 재료를 보관하는 곳 */
export type StorageType = 'FRIDGE' | 'FREEZER' | 'ROOM';

/** 내 냉장고에 등록한 재료 하나 */
export interface Ingredient {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  storage: StorageType;
  /** 유통기한. 모르면 null */
  expiryDate: string | null;
  createdAt: string;
}

/** 재료 등록·수정 요청 */
export interface IngredientInput {
  name: string;
  quantity: number;
  unit: string;
  storage: StorageType;
  expiryDate: string | null;
}

/** 레시피에 들어가는 재료 한 줄 */
export interface RecipeIngredient {
  name: string;
  /** "1/2개", "약간"처럼 사람이 읽는 분량 */
  amount: string;
  /**
   * 내가 가졌는지. `GET /recipes/:id` 응답에만 있다.
   * 냉장고에 있으면 true (기본 재료도 냉장고에 있어야 true, #70). 같은 재료가 두 줄이면 둘 다 같은 값
   */
  have?: boolean;
  /**
   * 이 재료 자리를 채우는 내 냉장고 줄 (`Ingredient`의 id·name). `GET /recipes/:id` 응답에만 있다 (#84 다 쓴 재료 고르기).
   * 같은 이름이 냉장고에 두 줄이면 둘 다. 다진마늘과 마늘은 다른 재료라 서로 채우지 않는다.
   * 기본 재료도 냉장고 줄이면 준다: 기본재료 화면에서 넣은 줄(1개·기한 없음)을 뺄지는 웹이 정한다(isBasicItem). 물은 냉장고에 없으면 빈 배열.
   * 레시피에 같은 재료가 두 줄(국물용·고명용 대파)이면 같은 냉장고 줄이 두 번 온다: 지울 땐 id로 중복을 뺀다
   */
  fromFridge?: { id: string; name: string }[];
}

export interface Recipe {
  id: string;
  title: string;
  imageUrl: string | null;
  /**
   * 사진 출처. CC BY·CC BY-SA 사진이라 화면에 꼭 보여 줘야 할 때만 있다 ("사진: 찍은 사람 / CC BY 2.0 (Wikimedia Commons)", url은 원본 페이지).
   * `GET /recipes/:id` 응답에만 있다. 없거나 null이면 보여 줄 필요 없음
   */
  imageCredit?: { text: string; url: string } | null;
  ingredients: RecipeIngredient[];
  steps: string[];
}

/**
 * 기본 재료 (B7 추천 규칙). 사용자가 기본재료 화면에서 등록한다(#81, 가입 때 미리 넣지 않음). 냉장고에 있으면 점수에 넣지 않고, 없으면 부족으로 세고 장보기에 담는다 (#70).
 * 이 파일은 타입만 두므로 값 목록은 웹·서버가 각자 `{ 물: true, ... } satisfies Record<BasicIngredient, true>`로 적는다.
 * 여기서 하나를 더하거나 빼면 양쪽 모두 타입 검사가 실패해서 같이 고치게 된다.
 */
export type BasicIngredient = '물' | '소금' | '후추' | '설탕' | '식용유' | '간장' | '참기름' | '참깨' | '식초' | '고춧가루' | '된장';

/** 추천 결과 한 건: 왜 추천됐는지(가진 재료, 모자란 재료)를 함께 준다 */
export interface Recommendation {
  recipe: Pick<Recipe, 'id' | 'title' | 'imageUrl'>;
  /** 이미 가진 재료 이름 */
  have: string[];
  /** 더 사야 하는 재료 이름 */
  missing: string[];
  /** 유통기한이 오늘·내일인 재료를 쓰는지 */
  usesExpiringSoon: boolean;
  /** 정렬용 점수. 높을수록 위 */
  score: number;
}

export interface RecommendResponse {
  /** 지금 있는 재료로 바로 만들 수 있는 요리 (양념 같은 부재료는 2개까지 없어도 된다, missing에 보임) */
  readyNow: Recommendation[];
  /** 그 밖에 냉장고 재료가 하나라도 들어가고 부족한 재료가 5개 이하인 요리. 부족한 재료(missing)가 적은 순, 최대 50개 */
  almost: Recommendation[];
}

/** 장보기 목록 한 줄 */
export interface ShoppingItem {
  id: string;
  name: string;
  checked: boolean;
  /** 어느 레시피 때문에 담았는지. 직접 담았으면 null */
  fromRecipeId: string | null;
  /** 살 개수 (1~99 정수, 담을 때 1). 서버가 준다(#109). 없으면(옛 서버) 웹은 개수 버튼을 숨긴다 */
  quantity?: number;
}

/** 장보기 직접 추가 요청 (`POST /shopping-items`) */
export interface ShoppingItemInput {
  name: string;
}

/**
 * 게스트 발급 응답 (`POST /users/guest`).
 * 웹이 처음 열릴 때 한 번 받아 브라우저에 저장하고, 모든 요청에 `X-User-Id: <id>` 헤더로 보낸다.
 * 서버가 401을 주면(게스트가 없어짐) 다시 발급받는다.
 */
export interface GuestResponse {
  id: string;
}

/**
 * 회원가입 요청 (`POST /auth/signup`). 지금 게스트(X-User-Id)에 붙여서 재료·장보기가 그대로 이어진다 (ADR-002).
 * 이메일은 서버가 소문자로 바꿔 저장한다. 비밀번호 8~72자, 닉네임 1~20자
 */
export interface SignupInput {
  email: string;
  password: string;
  nickname: string;
}

/** 로그인 요청 (`POST /auth/login`) */
export interface LoginInput {
  email: string;
  password: string;
}

/** 현재 사용자 (`GET /auth/me`). 게스트면 email이 null */
export interface AuthUser {
  id: string;
  email: string | null;
  nickname: string;
}

/**
 * 가입·로그인 응답.
 * - token: 액세스 토큰 (30분 유효). 요청마다 `Authorization: Bearer <token>`으로 보낸다.
 * - refreshToken: 리프레시 토큰 (14일 유효). 액세스 토큰이 만료(401)되면 `POST /auth/refresh`로 새 토큰 쌍을 받는다.
 * 토큰이 있으면 X-User-Id는 보내지 않아도 된다. 가입한 계정은 X-User-Id만으로는 401이다 (id를 알아도 남이 못 들어오게)
 */
export interface AuthResponse {
  token: string;
  refreshToken: string;
  user: AuthUser;
}

/** 토큰 재발급 응답 (`POST /auth/refresh`). 기존 리프레시 토큰은 폐기되고 새 쌍을 돌려준다 */
export interface RefreshResponse {
  token: string;
  refreshToken: string;
}

/**
 * 재료 자동완성 결과 한 건 (`GET /ingredient-masters?q=대`).
 * 재료를 등록할 때 이 name을 고르게 하면 레시피 재료와 이름이 맞아 추천이 정확해진다.
 * 목록에 없는 이름도 등록할 수 있다.
 */
export interface IngredientMaster {
  id: string;
  /** 표준 이름 (예: 계란) */
  name: string;
  /** 채소, 육류 등. 없으면 null */
  category: string | null;
  /** 냉장 기준 보통 보관 일수. 재료 추가 때 유통기한 기본값(오늘 + shelfDays)으로 쓴다. 모르면 null */
  shelfDays: number | null;
  /** 같은 재료의 다른 이름 (예: 달걀). name 자신은 넣지 않는다. 검색어가 별칭에 맞아도 결과에 나온다 */
  aliases: string[];
}
