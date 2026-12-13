import type { AliasMap } from '../ingredient-masters/alias-map.js';
import { buildRecipe, type RecipeSnapshot } from './import-recipes.js';

/**
 * 팀이 직접 쓴 흔한 집밥 레시피. 식품안전나라(COOKRCP01)에는 김치볶음밥·계란찜·된장찌개 같은
 * 기본형이 없고 저염·변형 요리만 있어서, 냉장고 재료로 "지금 만들 수 있는" 요리가 너무 적다.
 * 재료는 식품안전나라 원문과 같은 글 모양으로 적어 같은 해석(buildRecipe)을 거친다: "다진 마늘"은 마늘이 된다.
 * 사진은 PHOTOS(저작권 걱정 없는 CC0·퍼블릭 도메인만)에 있는 것만, 나머지는 없다(웹은 기본 그림). sourceId는 'home-'으로 시작해 식품안전나라 번호와 겹치지 않는다
 */
const HOME: { id: string; title: string; parts: string; steps: string[] }[] = [
  {
    id: 'home-1',
    title: '김치볶음밥',
    parts:
      '밥 1공기(200g), 김치 100g, 대파 10g, 계란 1개, 식용유 1큰술, 고춧가루 1작은술, 설탕 2g, 참기름 1작은술',
    steps: [
      '김치는 잘게 썰고 대파는 송송 썬다.',
      '팬에 식용유를 두르고 대파를 볶아 파기름을 낸다.',
      '김치, 설탕, 고춧가루를 넣고 2~3분 볶는다.',
      '밥을 넣고 고루 볶은 뒤 참기름을 두른다.',
      '계란 프라이를 만들어 위에 올린다.',
    ],
  },
  {
    id: 'home-2',
    title: '계란찜',
    parts: '계란 3개, 물 150ml, 대파 10g, 소금 2g, 참기름 약간',
    steps: [
      '계란에 물과 소금을 넣고 잘 푼다.',
      '뚝배기에 계란물을 붓고 중불에 올려 바닥이 눌지 않게 저어 준다.',
      '몽글몽글해지면 송송 썬 대파를 올리고 뚜껑을 덮어 약불에서 3분 익힌다.',
      '불을 끄고 참기름을 조금 두른다.',
    ],
  },
  {
    id: 'home-3',
    title: '된장찌개',
    parts:
      '된장 2큰술, 두부 150g, 애호박 80g, 감자 70g, 양파 50g, 대파 10g, 청양고추 1개, 다진 마늘 1작은술, 물 400ml',
    steps: [
      '감자, 애호박, 양파, 두부는 한입 크기로 썰고 대파와 청양고추는 어슷 썬다.',
      '냄비에 물을 붓고 된장을 풀어 끓인다.',
      '감자와 양파를 먼저 넣고 5분 끓인다.',
      '애호박, 두부, 다진 마늘을 넣고 5분 더 끓인다.',
      '대파와 청양고추를 넣고 한 번 더 끓인다.',
    ],
  },
  {
    id: 'home-4',
    title: '김치찌개',
    parts:
      '김치 150g, 돼지고기 100g, 두부 150g, 양파 50g, 대파 10g, 고춧가루 1작은술, 다진 마늘 1작은술, 식용유 1큰술, 물 400ml',
    steps: [
      '김치와 돼지고기는 한입 크기로, 두부와 양파는 도톰하게 썬다.',
      '냄비에 식용유를 두르고 돼지고기와 김치를 볶는다.',
      '물을 붓고 고춧가루, 다진 마늘, 양파를 넣어 10분 끓인다.',
      '두부와 대파를 넣고 5분 더 끓인다.',
    ],
  },
  {
    id: 'home-5',
    title: '계란말이',
    parts: '계란 3개, 당근 15g, 대파 10g, 소금 1g, 식용유 1큰술',
    steps: [
      '당근과 대파는 잘게 다진다.',
      '계란을 풀고 당근, 대파, 소금을 넣어 섞는다.',
      '약불로 달군 팬에 식용유를 두르고 계란물을 얇게 붓는다.',
      '반쯤 익으면 한쪽부터 돌돌 말고, 남은 계란물을 부어 가며 두툼하게 만다.',
      '한 김 식힌 뒤 썬다.',
    ],
  },
  {
    id: 'home-6',
    title: '감자볶음',
    parts:
      '감자 300g, 양파 100g, 당근 30g, 식용유 2큰술, 소금 2g, 후추 약간, 참깨 약간',
    steps: [
      '감자, 양파, 당근은 채 썰고 감자는 찬물에 담가 전분을 뺀다.',
      '팬에 식용유를 두르고 감자와 당근을 중불에서 볶는다.',
      '감자가 반쯤 익으면 양파를 넣고 소금, 후추로 간한다.',
      '다 익으면 참깨를 뿌린다.',
    ],
  },
  {
    id: 'home-7',
    title: '두부조림',
    parts:
      '두부 300g, 대파 10g, 간장 2큰술, 고춧가루 1작은술, 설탕 1작은술, 다진 마늘 1작은술, 식용유 1큰술, 물 100ml, 참기름 1작은술',
    steps: [
      '두부는 1cm 두께로 썰어 물기를 뺀다.',
      '간장, 고춧가루, 설탕, 다진 마늘, 물, 참기름을 섞어 양념장을 만든다.',
      '팬에 식용유를 두르고 두부 앞뒤를 노릇하게 굽는다.',
      '양념장을 붓고 송송 썬 대파를 올려 국물이 졸아들 때까지 끓인다.',
    ],
  },
  {
    id: 'home-8',
    title: '계란국',
    parts:
      '계란 2개, 대파 10g, 다진 마늘 1/2작은술, 간장 1작은술, 소금 1g, 물 500ml',
    steps: [
      '냄비에 물을 붓고 끓인다.',
      '물이 끓으면 다진 마늘, 간장, 소금으로 간한다.',
      '푼 계란을 둘러 붓고 젓지 말고 30초 기다린다.',
      '송송 썬 대파를 넣고 불을 끈다.',
    ],
  },
  {
    id: 'home-9',
    title: '콩나물국',
    parts: '콩나물 200g, 대파 10g, 다진 마늘 1작은술, 소금 3g, 물 800ml',
    steps: [
      '콩나물은 씻어 물기를 뺀다.',
      '냄비에 물과 콩나물을 넣고 뚜껑을 덮어 5분 끓인다.',
      '다진 마늘과 소금으로 간한다.',
      '송송 썬 대파를 넣고 한 번 더 끓인다.',
    ],
  },
  {
    id: 'home-10',
    title: '감자조림',
    parts:
      '감자 300g, 간장 3큰술, 설탕 1큰술, 물엿 1큰술, 식용유 1큰술, 물 200ml, 참깨 약간',
    steps: [
      '감자는 한입 크기로 썰어 찬물에 헹군다.',
      '팬에 식용유를 두르고 감자 겉을 볶는다.',
      '물, 간장, 설탕을 넣고 뚜껑을 덮어 중불에서 10분 졸인다.',
      '국물이 거의 졸면 물엿을 넣고 버무린 뒤 참깨를 뿌린다.',
    ],
  },
  {
    id: 'home-11',
    title: '계란볶음밥',
    parts:
      '밥 1공기(200g), 계란 2개, 대파 20g, 간장 1작은술, 소금 1g, 식용유 1큰술, 참기름 약간',
    steps: [
      '대파는 송송 썬다.',
      '팬에 식용유를 두르고 대파를 볶아 파기름을 낸다.',
      '계란을 넣고 스크램블하듯 휘저어 익힌다.',
      '밥을 넣고 볶다가 간장을 팬 가장자리에 둘러 향을 낸다.',
      '소금으로 간을 맞추고 참기름을 두른다.',
    ],
  },
  {
    id: 'home-12',
    title: '부추전',
    parts: '부추 100g, 밀가루 100g, 양파 50g, 물 150ml, 소금 1g, 식용유 2큰술',
    steps: [
      '부추는 4cm 길이로 썰고 양파는 채 썬다.',
      '밀가루, 물, 소금을 섞어 반죽을 만든다.',
      '반죽에 부추와 양파를 넣고 가볍게 섞는다.',
      '팬에 식용유를 넉넉히 두르고 반죽을 얇게 펴 앞뒤로 바삭하게 부친다.',
    ],
  },
  {
    id: 'home-13',
    title: '두부부침',
    parts:
      '두부 300g, 소금 2g, 식용유 2큰술, 간장 1큰술, 고춧가루 1/2작은술, 대파 5g, 참기름 1작은술',
    steps: [
      '두부는 1cm 두께로 썰어 소금을 뿌리고 10분 두었다가 물기를 닦는다.',
      '팬에 식용유를 두르고 두부 앞뒤를 노릇하게 부친다.',
      '대파를 잘게 썰어 간장, 고춧가루, 참기름과 섞어 양념장을 만든다.',
      '부친 두부에 양념장을 곁들인다.',
    ],
  },
  {
    id: 'home-14',
    title: '무생채',
    parts:
      '무 300g, 고춧가루 1큰술, 설탕 1큰술, 식초 1큰술, 소금 3g, 다진 마늘 1작은술, 대파 10g, 참깨 약간',
    steps: [
      '무는 가늘게 채 썬다.',
      '고춧가루를 먼저 넣고 버무려 붉은 물을 들인다.',
      '설탕, 식초, 소금, 다진 마늘, 송송 썬 대파를 넣고 무친다.',
      '참깨를 뿌린다.',
    ],
  },
  {
    id: 'home-15',
    title: '새우볶음밥',
    parts:
      '밥 1공기(200g), 새우 100g, 양파 50g, 당근 30g, 계란 1개, 대파 10g, 식용유 1큰술, 소금 1g, 후추 약간',
    steps: [
      '양파, 당근, 대파는 잘게 썰고 새우는 껍질을 벗긴다.',
      '팬에 식용유를 두르고 대파, 양파, 당근을 볶는다.',
      '새우를 넣고 색이 변할 때까지 볶는다.',
      '계란을 한쪽에서 스크램블한 뒤 밥을 넣고 고루 볶는다.',
      '소금, 후추로 간한다.',
    ],
  },
  {
    id: 'home-16',
    title: '어묵볶음',
    parts:
      '어묵 150g, 양파 50g, 간장 1큰술, 설탕 1작은술, 물엿 1작은술, 다진 마늘 1/2작은술, 식용유 1큰술',
    steps: [
      '어묵과 양파는 먹기 좋게 썬다.',
      '팬에 식용유를 두르고 양파를 볶는다.',
      '어묵, 간장, 설탕, 다진 마늘을 넣고 볶는다.',
      '물엿을 넣고 윤기 나게 버무린다.',
    ],
  },
  {
    id: 'home-17',
    title: '멸치볶음',
    parts:
      '잔멸치 50g, 식용유 1큰술, 간장 1작은술, 설탕 1작은술, 물엿 1큰술, 다진 마늘 1/2작은술, 참깨 약간',
    steps: [
      '마른 팬에 멸치를 넣고 약불에서 볶아 비린내와 수분을 날린 뒤 체에 털어 가루를 뺀다.',
      '팬에 식용유를 두르고 다진 마늘을 볶아 향을 낸다.',
      '멸치를 넣고 간장, 설탕을 넣어 고루 볶는다.',
      '불을 끄고 물엿을 넣어 버무린 뒤 참깨를 뿌린다.',
    ],
  },
  {
    id: 'home-18',
    title: '김치전',
    parts: '김치 150g, 밀가루 100g, 양파 50g, 물 150ml, 식용유 2큰술',
    steps: [
      '김치는 잘게 썰고 양파는 채 썬다.',
      '밀가루와 물을 섞어 반죽을 만든다.',
      '반죽에 김치와 양파를 넣고 섞는다.',
      '팬에 식용유를 두르고 반죽을 얇게 펴 앞뒤로 바삭하게 부친다.',
    ],
  },
  {
    id: 'home-19',
    title: '멸치주먹밥',
    parts: '밥 1공기(200g), 잔멸치 20g, 참기름 1작은술, 참깨 약간, 소금 1g',
    steps: [
      '멸치는 마른 팬에 살짝 볶는다.',
      '따뜻한 밥에 멸치, 참기름, 참깨, 소금을 넣고 고루 섞는다.',
      '한입 크기로 동그랗게 뭉친다.',
    ],
  },
];

/**
 * 요리 사진: Wikimedia Commons·Openverse(Flickr·WordPress 사진)에서 CC0·퍼블릭 도메인(출처 표시 의무 없음)만 골라 눈으로 요리가 맞는지 확인했다 (2026-12-12·13).
 * CC0·퍼블릭 도메인이 없는 요리는 CC BY·CC BY-SA 사진을 쓰고, 출처(show)를 레시피 상세 응답 imageCredit으로 보낸다 (2026-12-13)
 */
const PHOTOS: Record<
  string,
  {
    url: string;
    /** 라이선스, 찍은 사람, 원본 페이지 (기록용) */
    credit: string;
    /** CC BY·CC BY-SA: 화면에 꼭 보여 줄 출처 (레시피 상세 imageCredit). CC0·퍼블릭 도메인은 없다 */
    show?: { text: string; url: string };
  }
> = {
  두부조림: {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7b/Korean_cuisine-Dubu_jorim-01.jpg/960px-Korean_cuisine-Dubu_jorim-01.jpg',
    credit:
      'CC BY-SA 2.0, angela n. at Flickr, https://commons.wikimedia.org/wiki/File:Korean_cuisine-Dubu_jorim-01.jpg',
    show: {
      text: '사진: angela n. at Flickr / CC BY-SA 2.0 (Wikimedia Commons)',
      url: 'https://commons.wikimedia.org/wiki/File:Korean_cuisine-Dubu_jorim-01.jpg',
    },
  },
  계란말이: {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/23/Gyeran-mari.jpg/960px-Gyeran-mari.jpg',
    credit:
      'CC BY 2.0, Hyeon-Jeong Suk, https://commons.wikimedia.org/wiki/File:Gyeran-mari.jpg',
    show: {
      text: '사진: Hyeon-Jeong Suk / CC BY 2.0 (Wikimedia Commons)',
      url: 'https://commons.wikimedia.org/wiki/File:Gyeran-mari.jpg',
    },
  },
  멸치볶음: {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/Myeolchi-bokkeum_2.jpg/960px-Myeolchi-bokkeum_2.jpg',
    credit:
      'CC BY 2.0, Eugene Kim, https://commons.wikimedia.org/wiki/File:Myeolchi-bokkeum_2.jpg',
    show: {
      text: '사진: Eugene Kim / CC BY 2.0 (Wikimedia Commons)',
      url: 'https://commons.wikimedia.org/wiki/File:Myeolchi-bokkeum_2.jpg',
    },
  },
  무생채: {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/02/Musaengchae_Namul1.jpg/960px-Musaengchae_Namul1.jpg',
    credit:
      'CC BY-SA 4.0, Valenzuela400, https://commons.wikimedia.org/wiki/File:Musaengchae_Namul1.jpg',
    show: {
      text: '사진: Valenzuela400 / CC BY-SA 4.0 (Wikimedia Commons)',
      url: 'https://commons.wikimedia.org/wiki/File:Musaengchae_Namul1.jpg',
    },
  },
  감자조림: {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/62/Gamja_jorim_%EA%B0%90%EC%9E%90%EC%A1%B0%EB%A6%BC1.jpg/960px-Gamja_jorim_%EA%B0%90%EC%9E%90%EC%A1%B0%EB%A6%BC1.jpg',
    credit:
      'CC BY-SA 4.0, Valenzuela400, https://commons.wikimedia.org/wiki/File:Gamja_jorim_감자조림1.jpg',
    show: {
      text: '사진: Valenzuela400 / CC BY-SA 4.0 (Wikimedia Commons)',
      url: 'https://commons.wikimedia.org/wiki/File:Gamja_jorim_감자조림1.jpg',
    },
  },
  감자볶음: {
    url: 'https://live.staticflickr.com/2919/14454403392_e1b1230c89_b.jpg',
    credit:
      'CC BY 2.0, Gary Soup, https://www.flickr.com/photos/87117631@N00/14454403392',
    show: {
      text: '사진: Gary Soup / CC BY 2.0 (Flickr)',
      url: 'https://www.flickr.com/photos/87117631@N00/14454403392',
    },
  },
  부추전: {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/e/e7/Buchujeon%28garlic_chive_pancake%29.jpg/960px-Buchujeon%28garlic_chive_pancake%29.jpg',
    credit:
      'CC0, akdrhWkd, https://commons.wikimedia.org/wiki/File:Buchujeon(garlic_chive_pancake).jpg',
  },
  계란볶음밥: {
    url: 'https://live.staticflickr.com/1500/26173662780_50b708cd48_b.jpg',
    credit:
      'Public domain, Graham Steel, https://www.flickr.com/photos/7914713@N05/26173662780',
  },
  계란국: {
    url: 'https://pd.w.org/2025/08/94368ae740d33eb05.58375494-2048x1536.jpg',
    credit:
      'CC0, Faisal Ahammad, https://wordpress.org/photos/photo/94368ae740/',
  },
  // 처음엔 깍둑 튀긴 두부(CC0)였는데 레시피(1cm로 썰어 부침)와 달라 바꿈 (#99 리뷰)
  두부부침: {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9a/Korean_cuisine-Dubu_buchim-01.jpg/960px-Korean_cuisine-Dubu_buchim-01.jpg',
    credit: 'CC BY 2.0, 정희 강, https://commons.wikimedia.org/wiki/File:Korean_cuisine-Dubu_buchim-01.jpg',
    show: {
      text: '사진: 정희 강 / CC BY 2.0 (Wikimedia Commons)',
      url: 'https://commons.wikimedia.org/wiki/File:Korean_cuisine-Dubu_buchim-01.jpg',
    },
  },
  김치볶음밥: {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/6a/Kimchi_fried_rice.jpg/960px-Kimchi_fried_rice.jpg',
    credit:
      'CC0, Sharon Ang, https://commons.wikimedia.org/wiki/File:Kimchi_fried_rice.jpg',
  },
  계란찜: {
    url: 'https://upload.wikimedia.org/wikipedia/commons/0/0e/1005_eggjjim.jpg',
    credit:
      'Public domain, Nuyos at en.wikipedia, https://commons.wikimedia.org/wiki/File:1005_eggjjim.jpg',
  },
  된장찌개: {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ac/Doenjang-jjigae_3.jpg/960px-Doenjang-jjigae_3.jpg',
    credit:
      'CC0, 이동원, https://commons.wikimedia.org/wiki/File:Doenjang-jjigae_3.jpg',
  },
  김치찌개: {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0c/Kimchi_jjigae_-_Kogi%2C_Brighton_2023-11-15.jpg/960px-Kimchi_jjigae_-_Kogi%2C_Brighton_2023-11-15.jpg',
    credit:
      'CC0, Andy Li, https://commons.wikimedia.org/wiki/File:Kimchi_jjigae_-_Kogi,_Brighton_2023-11-15.jpg',
  },
  콩나물국: {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/59/Kongnamul-haejang-guk.jpg/960px-Kongnamul-haejang-guk.jpg',
    credit:
      'CC0, 최규민, https://commons.wikimedia.org/wiki/File:Kongnamul-haejang-guk.jpg',
  },
  새우볶음밥: {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9e/King_prawns_fried_rice%2C_Stir_Fry_by_CK.jpg/960px-King_prawns_fried_rice%2C_Stir_Fry_by_CK.jpg',
    credit:
      'CC0, Andy Li, https://commons.wikimedia.org/wiki/File:King_prawns_fried_rice,_Stir_Fry_by_CK.jpg',
  },
  어묵볶음: {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/fe/Eomuk-bokkeum.jpg/960px-Eomuk-bokkeum.jpg',
    credit:
      'CC0, Eunyoung Lee, https://commons.wikimedia.org/wiki/File:Eomuk-bokkeum.jpg',
  },
  김치전: {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9e/Kimchi-jeon_-_Kimchi_pancake_-_Kogi_Korean_cuisine_2024-09-03.jpg/960px-Kimchi-jeon_-_Kimchi_pancake_-_Kogi_Korean_cuisine_2024-09-03.jpg',
    credit:
      'CC0, Andy Li, https://commons.wikimedia.org/wiki/File:Kimchi-jeon_-_Kimchi_pancake_-_Kogi_Korean_cuisine_2024-09-03.jpg',
  },
  멸치주먹밥: {
    url: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3c/Jumeok-bap_2.jpg/960px-Jumeok-bap_2.jpg',
    credit:
      'CC0, GuHyeok Jeong, https://commons.wikimedia.org/wiki/File:Jumeok-bap_2.jpg',
  },
};

/** 직접 쓴 레시피를 저장할 모양으로. 못 읽은 재료 조각이 있으면 멈춘다 (오타를 시드 전에 잡는다) */
const TITLE_BY_ID = new Map(HOME.map((r) => [r.id, r.title]));

/** 화면에 보여 줄 사진 출처 (CC BY·CC BY-SA 사진). 출처 표시 의무가 없거나 집밥이 아니면 null */
export function imageCreditFor(
  sourceId: string,
): { text: string; url: string } | null {
  const title = TITLE_BY_ID.get(sourceId);
  return (title && PHOTOS[title]?.show) || null;
}

export function homeRecipes(aliases: AliasMap): RecipeSnapshot[] {
  return HOME.map(({ id, title, parts, steps }) => {
    const r = buildRecipe(
      { RCP_SEQ: id, RCP_NM: title, RCP_PAT2: '', RCP_PARTS_DTLS: parts },
      aliases,
    );
    if (r.failed.length)
      throw new Error(`${title}: 못 읽은 재료 ${r.failed.join(', ')}`);
    // 조리 순서는 이미 깨끗해서 원문용 parseSteps(끝 영문 소문자 자르기, 20단계까지)를 거치지 않는다
    return {
      sourceId: id,
      title,
      imageUrl: PHOTOS[title]?.url ?? null,
      steps,
      ingredients: r.ingredients,
    };
  });
}
