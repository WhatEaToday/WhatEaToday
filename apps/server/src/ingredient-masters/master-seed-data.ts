/** 마스터 재료 시드 한 줄. shelfDays는 냉장 기준 보통 보관 일수(유통기한 기본값용), 모르면 null */
export interface MasterSeed {
  name: string;
  category: string;
  shelfDays: number | null;
  aliases: string[];
  /** 자모 비교로 못 잡는 오타 (영문 자판으로 친 것 등). 없으면 생략 */
  typos?: string[];
}

// shortcut: 집에서 흔한 재료 위주로 손으로 고른 목록, 레시피 수집(B5) 로그에서 빠진 이름을 보고 채운다
export const MASTER_SEED: MasterSeed[] = [
  // 알·유제품
  {
    name: '계란',
    category: '알·유제품',
    shelfDays: 21,
    aliases: ['달걀', '계란 노른자', '계란 흰자', '달걀노른자', '달걀흰자'],
    typos: ['rPfks', 'ekfrif'],
  },
  {
    name: '우유',
    category: '알·유제품',
    shelfDays: 7,
    aliases: [],
    typos: ['dndb'],
  },
  { name: '버터', category: '알·유제품', shelfDays: 60, aliases: [] },
  {
    name: '치즈',
    category: '알·유제품',
    shelfDays: 30,
    aliases: ['슬라이스치즈', '모짜렐라치즈'],
  },
  {
    name: '요구르트',
    category: '알·유제품',
    shelfDays: 14,
    aliases: ['요거트', '플레인요구르트'],
  },
  // 채소
  { name: '대파', category: '채소', shelfDays: 7, aliases: ['파'] },
  // 쪽파는 대파와 다른 재료다: 별칭으로 묶으면 대파만 있어도 쪽파 레시피가 "다 있어요"가 된다 (PR #27 리뷰)
  { name: '쪽파', category: '채소', shelfDays: 5, aliases: ['실파'] },
  { name: '양파', category: '채소', shelfDays: 30, aliases: [] },
  {
    name: '마늘',
    category: '채소',
    shelfDays: 14,
    aliases: ['깐마늘'],
  },
  // 다진마늘은 마늘과 따로 산다(병·냉동 제품). 기본재료 화면에서 양념으로 등록한다 (#81). 레시피에서도 마늘과 다른 재료 (2026-12-13)
  {
    name: '다진마늘',
    category: '양념',
    shelfDays: 14,
    aliases: ['다진 마늘', '마늘다진것', '간마늘'],
  },
  { name: '생강', category: '채소', shelfDays: 21, aliases: ['다진생강'] },
  { name: '감자', category: '채소', shelfDays: 30, aliases: [] },
  { name: '고구마', category: '채소', shelfDays: 30, aliases: [] },
  { name: '당근', category: '채소', shelfDays: 14, aliases: [] },
  { name: '애호박', category: '채소', shelfDays: 7, aliases: ['호박'] },
  { name: '오이', category: '채소', shelfDays: 7, aliases: [] },
  {
    name: '배추',
    category: '채소',
    shelfDays: 14,
    aliases: ['알배기배추', '알배추'],
  },
  { name: '양배추', category: '채소', shelfDays: 14, aliases: [] },
  { name: '무', category: '채소', shelfDays: 14, aliases: [] },
  { name: '시금치', category: '채소', shelfDays: 5, aliases: [] },
  { name: '콩나물', category: '채소', shelfDays: 4, aliases: [] },
  { name: '숙주', category: '채소', shelfDays: 3, aliases: ['숙주나물'] },
  { name: '부추', category: '채소', shelfDays: 5, aliases: ['조선부추'] },
  { name: '깻잎', category: '채소', shelfDays: 7, aliases: [] },
  { name: '상추', category: '채소', shelfDays: 5, aliases: [] },
  { name: '청양고추', category: '채소', shelfDays: 14, aliases: [] },
  {
    name: '풋고추',
    category: '채소',
    shelfDays: 14,
    aliases: ['고추', '청고추'],
  },
  { name: '파프리카', category: '채소', shelfDays: 10, aliases: [] },
  { name: '피망', category: '채소', shelfDays: 10, aliases: [] },
  { name: '토마토', category: '채소', shelfDays: 7, aliases: ['방울토마토'] },
  { name: '브로콜리', category: '채소', shelfDays: 7, aliases: [] },
  // 버섯은 종류마다 다른 재료다 (2026-12-13): 팽이버섯만 있는데 표고버섯 레시피가 "있음"이 되면 안 된다.
  // '버섯'은 종류를 안 적고 넣는 사람을 위해 남긴다 (웹 재료 사진도 이 이름)
  { name: '버섯', category: '채소', shelfDays: 7, aliases: [] },
  {
    name: '표고버섯',
    category: '채소',
    shelfDays: 7,
    aliases: ['생 표고버섯', '생표고버섯'],
  },
  { name: '새송이버섯', category: '채소', shelfDays: 7, aliases: ['새송이'] },
  {
    name: '느타리버섯',
    category: '채소',
    shelfDays: 5,
    aliases: ['애느타리버섯', '느타리'],
  },
  { name: '팽이버섯', category: '채소', shelfDays: 5, aliases: ['팽이'] },
  {
    name: '양송이버섯',
    category: '채소',
    shelfDays: 5,
    aliases: ['양송이 버섯', '양송이'],
  },
  // 육류·해산물
  {
    name: '돼지고기',
    category: '육류',
    shelfDays: 3,
    aliases: ['삼겹살', '돼지 앞다리살', '앞다리살', '목살', '다진 돼지고기'],
  },
  {
    name: '소고기',
    category: '육류',
    shelfDays: 3,
    aliases: ['쇠고기', '다진 소고기', '소고기 우둔살'],
  },
  {
    name: '닭고기',
    category: '육류',
    shelfDays: 2,
    aliases: ['닭', '닭가슴살', '닭다리살'],
  },
  {
    name: '햄',
    category: '육류',
    shelfDays: 14,
    aliases: ['스팸', '통조림햄'],
  },
  { name: '베이컨', category: '육류', shelfDays: 7, aliases: [] },
  {
    name: '소시지',
    category: '육류',
    shelfDays: 14,
    aliases: ['비엔나소시지'],
  },
  {
    name: '참치',
    category: '해산물',
    shelfDays: null,
    aliases: ['참치캔', '참치통조림'],
  },
  { name: '오징어', category: '해산물', shelfDays: 2, aliases: [] },
  {
    name: '새우',
    category: '해산물',
    shelfDays: 2,
    aliases: ['칵테일새우', '건새우'],
  },
  { name: '어묵', category: '해산물', shelfDays: 7, aliases: ['오뎅'] },
  {
    name: '멸치',
    category: '해산물',
    shelfDays: 60,
    aliases: ['국물용멸치', '국멸치', '잔멸치'],
  },
  // 미역은 보통 말린 것을 사서 불려 쓴다: 마른 미역·건미역도 같은 재료로 본다 (2026-12-12)
  {
    name: '미역',
    category: '해산물',
    shelfDays: null,
    aliases: ['마른 미역', '마른미역', '건미역', '자른미역', '자른 미역'],
  },
  // 콩·두부, 곡류·면
  { name: '두부', category: '콩·두부', shelfDays: 5, aliases: [] },
  {
    name: '밥',
    category: '곡류',
    shelfDays: 2,
    aliases: ['쌀밥', '공기밥', '찬밥'],
  },
  { name: '쌀', category: '곡류', shelfDays: null, aliases: ['멥쌀'] },
  {
    name: '밀가루',
    category: '곡류',
    shelfDays: null,
    aliases: ['부침가루', '중력분'],
  },
  { name: '라면', category: '곡류', shelfDays: null, aliases: [] },
  {
    name: '국수',
    category: '곡류',
    shelfDays: null,
    aliases: ['소면', '중면'],
  },
  {
    name: '떡',
    category: '곡류',
    shelfDays: 3,
    aliases: ['떡볶이떡', '가래떡', '떡국떡'],
  },
  // 김치·반찬
  {
    name: '김치',
    category: '김치·반찬',
    shelfDays: 30,
    aliases: ['배추김치', '신김치', '묵은지'],
  },
  {
    name: '김',
    category: '김치·반찬',
    shelfDays: null,
    aliases: ['김가루', '조미김'],
  },
  // 양념
  {
    name: '소금',
    category: '양념',
    shelfDays: null,
    aliases: ['꽃소금', '천일염'],
  },
  { name: '설탕', category: '양념', shelfDays: null, aliases: ['백설탕'] },
  {
    name: '간장',
    category: '양념',
    shelfDays: null,
    aliases: ['진간장', '양조간장', '국간장', '저염간장', '저염국간장'],
  },
  { name: '고추장', category: '양념', shelfDays: null, aliases: [] },
  { name: '된장', category: '양념', shelfDays: null, aliases: ['저염된장'] },
  { name: '고춧가루', category: '양념', shelfDays: null, aliases: [] },
  { name: '참기름', category: '양념', shelfDays: null, aliases: [] },
  { name: '들기름', category: '양념', shelfDays: null, aliases: [] },
  {
    name: '식용유',
    category: '양념',
    shelfDays: null,
    aliases: ['식물성기름', '포도씨유', '카놀라유'],
  },
  { name: '식초', category: '양념', shelfDays: null, aliases: [] },
  {
    name: '후추',
    category: '양념',
    shelfDays: null,
    aliases: ['후춧가루', '흑후추', '흰후추'],
  },
  {
    name: '참깨',
    category: '양념',
    shelfDays: null,
    aliases: ['깨', '통깨', '깨소금'],
  },
  {
    name: '물엿',
    category: '양념',
    shelfDays: null,
    aliases: ['올리고당', '조청'],
  },
  {
    name: '맛술',
    category: '양념',
    shelfDays: null,
    aliases: ['미림', '청주'],
  },
  { name: '굴소스', category: '양념', shelfDays: null, aliases: [] },
  {
    name: '케첩',
    category: '양념',
    shelfDays: null,
    aliases: ['토마토케첩', '케찹'],
  },
  { name: '마요네즈', category: '양념', shelfDays: null, aliases: [] },
  // 레시피 200개 수집 로그에서 자주 나온 이름 (2026-12-04)
  { name: '물', category: '양념', shelfDays: null, aliases: ['생수'] },
  {
    name: '전분',
    category: '양념',
    shelfDays: null,
    aliases: ['전분가루', '녹말가루', '감자전분'],
  },
  {
    name: '올리브유',
    category: '양념',
    shelfDays: null,
    aliases: ['올리브오일'],
  },
  { name: '꿀', category: '양념', shelfDays: null, aliases: [] },
  {
    name: '매실청',
    category: '양념',
    shelfDays: null,
    aliases: ['매실액', '매실원액'],
  },
  { name: '카레가루', category: '양념', shelfDays: null, aliases: ['카레'] },
  {
    name: '들깨가루',
    category: '양념',
    shelfDays: null,
    aliases: ['들깻가루'],
  },
  {
    name: '육수',
    category: '양념',
    shelfDays: 3,
    aliases: ['닭육수', '멸치육수', '해물육수', '채수'],
  },
  { name: '빵가루', category: '곡류', shelfDays: null, aliases: [] },
  { name: '찹쌀가루', category: '곡류', shelfDays: null, aliases: [] },
  { name: '당면', category: '곡류', shelfDays: null, aliases: [] },
  {
    name: '다시마',
    category: '해산물',
    shelfDays: null,
    aliases: ['건다시마'],
  },
  {
    name: '홍고추',
    category: '채소',
    shelfDays: 14,
    aliases: ['붉은 고추', '붉은고추'],
  },
  { name: '단호박', category: '채소', shelfDays: 30, aliases: ['미니단호박'] },
  { name: '가지', category: '채소', shelfDays: 7, aliases: [] },
  { name: '미나리', category: '채소', shelfDays: 5, aliases: [] },
  { name: '쑥갓', category: '채소', shelfDays: 5, aliases: [] },
  { name: '고사리', category: '채소', shelfDays: 5, aliases: [] },
  { name: '아스파라거스', category: '채소', shelfDays: 5, aliases: [] },
  { name: '생크림', category: '알·유제품', shelfDays: 7, aliases: [] },
  { name: '레몬', category: '과일', shelfDays: 21, aliases: [] },
  { name: '사과', category: '과일', shelfDays: 30, aliases: [] },
  { name: '배', category: '과일', shelfDays: 30, aliases: [] },
  { name: '파인애플', category: '과일', shelfDays: 5, aliases: [] },
  { name: '대추', category: '과일', shelfDays: null, aliases: ['건대추'] },
];
