import { useLocalSearchParams } from 'expo-router';
import { ScreenPlaceholder } from '../../components/ScreenPlaceholder';

export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <ScreenPlaceholder
      title={`레시피 ${id}`}
      owner="프론트 B"
      todo={['필요한 재료 (있음/없음 표시)', '조리 순서', '부족한 재료를 장보기에 담기']}
    />
  );
}
