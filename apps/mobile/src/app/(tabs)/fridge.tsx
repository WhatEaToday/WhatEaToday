import { ScreenPlaceholder } from '../../components/ScreenPlaceholder';

export default function FridgeScreen() {
  return (
    <ScreenPlaceholder
      title="내 냉장고"
      owner="프론트 A"
      todo={[
        '재료 목록 (냉장/냉동/실온 구분, 유통기한 순 정렬)',
        '재료 추가·수정·삭제',
        '유통기한 입력 (날짜 선택)',
        '유통기한 임박 알림',
      ]}
    />
  );
}
