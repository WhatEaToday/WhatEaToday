import { ScreenPlaceholder } from '../components/ScreenPlaceholder';

export default function HomePage() {
  return (
    <ScreenPlaceholder
      title="홈"
      owner="프론트 A"
      todo={[
        '유통기한 임박 재료 목록 (3일 이내)',
        '오늘의 추천 요리 2~3개',
        '재료 추가 바로가기',
        '오른쪽 위 로그인·회원가입 (선택)',
      ]}
    />
  );
}
