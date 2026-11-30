import { ScreenPlaceholder } from '../../components/ScreenPlaceholder';

export default function RecommendScreen() {
  return (
    <ScreenPlaceholder
      title="추천"
      owner="프론트 B"
      todo={[
        '"지금 만들 수 있어요" 목록',
        '"재료 1~2개만 더 있으면 돼요" 목록',
        '요리마다 있는 재료 / 부족한 재료 표시',
        '누르면 레시피 상세로 이동',
      ]}
    />
  );
}
