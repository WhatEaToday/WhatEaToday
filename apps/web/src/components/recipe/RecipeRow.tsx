import type { Recommendation } from '@whateatoday/shared';
import { Link } from 'react-router';
import checkIcon from '../../assets/icons/check.svg';
import chevronIcon from '../../assets/icons/chevron.svg';
import { Badge } from '../ui';
import styles from './RecipeRow.module.css';

/** 추천 요리 한 줄 (<li>). 추천 탭과 홈 "이것도 만들 수 있어요"가 같이 쓴다. 피그마 페이지 2 (70:84) */
/** badge: 유통기한 임박 배지. 피그마에서 추천 탭에만 있고 홈에는 없다 */
export function RecipeRow({ item, badge = true }: { item: Recommendation; badge?: boolean }) {
  const { id, title, imageUrl } = item.recipe;
  return (
    <li>
      <Link className={styles.row} to={`/recipe/${id}`}>
        {imageUrl ? (
          <img className={styles.dish} src={imageUrl} alt="" />
        ) : (
          // 사진이 없으면 그릇 그림 (피그마 홈 · 사진 없을 때)
          <span className={styles.dish} aria-hidden>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <path d="M4 11h16a8 8 0 0 1-16 0ZM10 8c0-1 1-1.2 1-2.2M14 8c0-1 1-1.2 1-2.2" />
            </svg>
          </span>
        )}
        <span className={styles.text}>
          <span className={styles.titleRow}>
            <span className={styles.title}>{title}</span>
            {badge && item.usesExpiringSoon ? <Badge>유통기한 임박 재료</Badge> : null}
          </span>
          <span className={styles.meta}>
            {item.missing.length === 0 ? (
              <span className={styles.ready}>
                <img src={checkIcon} alt="" width={14} height={14} />
                재료 다 있어요
              </span>
            ) : (
              <span className={styles.missing}>✕ 재료 {item.missing.length}개 부족해요</span>
            )}
          </span>
        </span>
        <img src={chevronIcon} alt="" width={20} height={20} />
      </Link>
    </li>
  );
}
