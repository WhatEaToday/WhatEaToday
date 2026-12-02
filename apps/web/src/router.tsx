import { createBrowserRouter } from 'react-router';
import { TabLayout } from './components/layout/TabLayout';
import DevComponentsPage from './pages/DevComponents';
import FridgePage from './pages/Fridge';
import HomePage from './pages/Home';
import RecipeDetailPage from './pages/RecipeDetail';
import RecommendPage from './pages/Recommend';
import ShoppingPage from './pages/Shopping';

/**
 * 화면 주소.
 * - 하단 탭이 있는 화면: TabLayout 안 (홈, 내 냉장고, 추천, 장보기)
 * - 탭 위로 열리는 화면: 밖 (레시피 상세, 나중에 로그인·회원가입)
 */
export const router = createBrowserRouter([
  {
    element: <TabLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'fridge', element: <FridgePage /> },
      { path: 'recommend', element: <RecommendPage /> },
      { path: 'shopping', element: <ShoppingPage /> },
    ],
  },
  { path: 'recipe/:id', element: <RecipeDetailPage /> },
  { path: 'dev/components', element: <DevComponentsPage /> },
]);
