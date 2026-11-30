import { ScreenPlaceholder } from '../../components/ScreenPlaceholder';

export default function ShoppingScreen() {
  return (
    <ScreenPlaceholder
      title="장보기"
      owner="프론트 B"
      todo={['장보기 목록 (체크하면 줄 긋기)', '직접 추가·삭제', '산 재료를 냉장고로 옮기기']}
    />
  );
}
