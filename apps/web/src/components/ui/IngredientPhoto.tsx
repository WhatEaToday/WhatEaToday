import { INGREDIENT_PHOTOS } from '../../lib/ingredientPhotos';
import { namesOf } from '../../lib/ingredientKinds';
import styles from './IngredientPhoto.module.css';

/** 재료 동그라미 안에 넣는 사진. 종류별 사진이 없으면 종류를 안 적은 이름의 사진(팽이버섯 → 버섯), 그것도 없으면 첫 글자 (#82). 크기와 모서리는 감싼 동그라미를 따른다 */
export function IngredientPhoto({ name }: { name: string }) {
  const known = namesOf(name).find((n) => Object.hasOwn(INGREDIENT_PHOTOS, n));
  const file = known && INGREDIENT_PHOTOS[known];
  return file ? <img className={styles.photo} src={`/ingredients/${file}.webp`} alt="" /> : name.slice(0, 1);
}
