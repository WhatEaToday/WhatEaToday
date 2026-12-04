/** 마스터 재료 시드 한 줄. shelfDays는 냉장 기준 보통 보관 일수(유통기한 기본값용), 모르면 null */
export interface MasterSeed {
  name: string;
  category: string;
  shelfDays: number | null;
  aliases: string[];
}

// shortcut: 집에서 흔한 재료 위주로 손으로 고른 목록, 레시피 수집(B5) 로그에서 빠진 이름을 보고 채운다
export const MASTER_SEED: MasterSeed[] = [
  // 알·유제품
  {
    name: '계란',
    category: '알·유제품',
    shelfDays: 21,
    aliases: ['달걀', '계란 노른자', '계란 흰자', '달걀노른자', '달걀흰자'],
  },
  { name: '우유', category: '알·유제품', shelfDays: 7, aliases: [] },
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
    aliases: ['다진마늘', '다진 마늘', '깐마늘'],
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
  { name: '풋고추', category: '채소', shelfDays: 14, aliases: ['고추'] },
  { name: '파프리카', category: '채소', shelfDays: 10, aliases: [] },
  { name: '피망', category: '채소', shelfDays: 10, aliases: [] },
  { name: '토마토', category: '채소', shelfDays: 7, aliases: ['방울토마토'] },
  { name: '브로콜리', category: '채소', shelfDays: 7, aliases: [] },
  {
    name: '버섯',
    category: '채소',
    shelfDays: 7,
    aliases: ['느타리버섯', '새송이버섯', '팽이버섯', '양송이버섯', '표고버섯'],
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
    aliases: ['국물용멸치', '잔멸치'],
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
    aliases: ['진간장', '양조간장', '국간장', '저염간장'],
  },
  { name: '고추장', category: '양념', shelfDays: null, aliases: [] },
  { name: '된장', category: '양념', shelfDays: null, aliases: [] },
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
    aliases: ['후춧가루', '흑후추'],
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
];
