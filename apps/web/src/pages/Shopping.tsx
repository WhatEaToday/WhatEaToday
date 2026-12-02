import { ScreenPlaceholder } from '../components/ScreenPlaceholder';

export default function ShoppingPage() {
  return (
    <ScreenPlaceholder
      title="장보기"
      owner="프론트 B"
      todo={['장보기 목록 (체크하면 줄 긋기)', '직접 추가·삭제', '어느 레시피에서 담았는지 표시']}
    />
  );
}
