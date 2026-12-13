/**
 * 재료 사진 (#82). 파일은 public/ingredients/<이름>.webp (192 × 192).
 * 모두 Wikimedia Commons의 CC0 사진이라 출처 표시 의무가 없다 (2026-12-12 확인). 뒤의 주석은 찍은 사람과 원본이다.
 * 여기 없는 재료는 첫 글자로 보인다. 늘리려면 파일을 넣고 한 줄 추가한다. 이름은 서버의 표준 이름(달걀 X, 계란 O)
 */
export const INGREDIENT_PHOTOS: Record<string, string> = {
  대파: 'green-onion', // Fumikas Sagisavas, https://commons.wikimedia.org/wiki/File:Beijing_scallions.jpg
  양파: 'onion', // Fumikas Sagisavas, https://commons.wikimedia.org/wiki/File:Yellow_onion_%F0%9F%A7%85.jpg
  감자: 'potato', // Pxhere, https://commons.wikimedia.org/wiki/File:Picture_of_many_potatoes.jpg
  애호박: 'zucchini', // Daderot, https://commons.wikimedia.org/wiki/File:Zucchini_-_Massachusetts.jpg
  당근: 'carrot', // Делфина, https://commons.wikimedia.org/wiki/File:%D0%9C%D0%B0%D0%BA%D0%B5%D0%B4%D0%BE%D0%BD%D1%81%D0%BA%D0%B8_%D0%BC%D0%BE%D1%80%D0%BA%D0%BE%D0%B2_%D0%B4%D0%B2%D0%B5_%D0%B2%D0%BE_%D0%B5%D0%B4%D0%BD%D0%BE_%D0%BA%D0%B0%D0%BA%D0%BE_%D0%B1%D0%BB%D0%B8%D0%B7%D0%BD%D0%B0%D1%86%D0%B8.jpg
  버섯: 'mushroom', // 최광모, https://commons.wikimedia.org/wiki/File:20151012_%EC%B5%9C%EA%B4%91%EB%AA%A8_SONY_DSC-RX10_DSC04132_20151024.JPG
  토마토: 'tomato', // Wilfredo Rodríguez (Wilfredor), https://commons.wikimedia.org/wiki/File:Tomatoes_at_a_market_in_Maracaibo.jpg
  무: 'radish', // ProjectManhattan, https://commons.wikimedia.org/wiki/File:White_radish.jpg
  파프리카: 'paprika', // Jiafei Slay Queen, https://commons.wikimedia.org/wiki/File:Red,_Yellow,_and_Green_bell_peppers.jpg
  청양고추: 'green-chili', // Dr. Narayan Chindhuji Lambat, https://commons.wikimedia.org/wiki/File:Bhiwapur_Chilli_-_Green_Unripened.jpg
  시금치: 'spinach', // ThiloBecker, https://commons.wikimedia.org/wiki/File:Spinach_Plant_Nourishment_Meal_Fresh_Healthy_Bio.jpg
  고구마: 'sweet-potato', // စာကလေး SarKaLay, https://commons.wikimedia.org/wiki/File:Sweet_Potatos.jpg
  돼지고기: 'pork', // idkjm123, https://commons.wikimedia.org/wiki/File:Samgyeopsal_(pork_belly).jpg
  소고기: 'beef', // Jez Timms jeztimms, https://commons.wikimedia.org/wiki/File:Steak_and_Herbs_(Unsplash).jpg
  닭고기: 'chicken', // kakyusei, https://commons.wikimedia.org/wiki/File:Raw_chicken_slices.jpg
  햄: 'ham', // LANENWM Meso Amermbalin, https://commons.wikimedia.org/wiki/File:GD_%E5%BB%A3%E6%9D%B1_Guangdong_%E6%B2%B3%E6%BA%90%E5%B8%82_HeYuan_%E8%B6%8A%E7%8E%8B%E5%A4%A7%E9%81%93_YueWang_Avenue_Double_Tree_by_Hilton_Hotel_Open_Cafe_n_Restaurant_%E6%97%A9%E9%A4%90_breakfast_food_buffet_April_2026_N13P_520.jpg
  새우: 'shrimp', // Fumikas Sagisavas, https://commons.wikimedia.org/wiki/File:Raw_river_shrimp.jpg
  계란: 'egg', // safaritravelplus, https://commons.wikimedia.org/wiki/File:A_Tray_Of_Eggs.jpg
  두부: 'tofu', // fireworks, https://commons.wikimedia.org/wiki/File:Tofu_4.jpg
  김치: 'kimchi', // Anattadairy, https://commons.wikimedia.org/wiki/File:Kimchi_IMG_2931.jpg
  밥: 'rice', // Douglas Perkins, https://commons.wikimedia.org/wiki/File:A_bowl_of_rice.jpg
  우유: 'milk', // Couleur, https://commons.wikimedia.org/wiki/File:Milk-2474993_1920.jpg
  식빵: 'bread', // Mx. Granger, https://commons.wikimedia.org/wiki/File:Two_slices_of_Kingsmill_bread.jpg
  버터: 'butter', // Julikalucky, https://commons.wikimedia.org/wiki/File:Butter_and_Knive_(cropped).jpg
  마늘: 'garlic', // Matthew Pilachowski matthewpilachowski, https://commons.wikimedia.org/wiki/File:Garlic_Bulbs_(Unsplash).jpg
  부추: 'garlic-chives', // Fumikas Sagisavas, https://commons.wikimedia.org/wiki/File:Chinese_chives_(1).jpg
};
