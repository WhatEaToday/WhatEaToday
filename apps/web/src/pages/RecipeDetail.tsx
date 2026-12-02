import { useParams } from 'react-router';
import { ScreenPlaceholder } from '../components/ScreenPlaceholder';

export default function RecipeDetailPage() {
  const { id } = useParams();
  return (
    <ScreenPlaceholder
      title={`레시피 ${id ?? ''}`}
      owner="프론트 B"
      back
      todo={['필요한 재료 (있음/없음 표시)', '조리 순서', '부족한 재료를 장보기에 담기']}
    />
  );
}
