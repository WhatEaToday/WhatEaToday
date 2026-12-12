import { INGREDIENT_PHOTOS } from '../../lib/ingredientPhotos';
import styles from './IngredientPhoto.module.css';

/** 재료 동그라미 안에 넣는 사진. 사진이 없는 재료는 첫 글자 (#82). 크기와 모서리는 감싼 동그라미를 따른다 */
export function IngredientPhoto({ name }: { name: string }) {
  const file = Object.hasOwn(INGREDIENT_PHOTOS, name) ? INGREDIENT_PHOTOS[name] : undefined;
  return file ? <img className={styles.photo} src={`/ingredients/${file}.webp`} alt="" /> : name.slice(0, 1);
}
