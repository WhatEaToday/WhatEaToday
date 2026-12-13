import { createBrowserRouter } from 'react-router';
import { StartGate } from './components/layout/StartGate';
import { TabLayout } from './components/layout/TabLayout';
import BasicsPage from './pages/Basics';
import FridgePage from './pages/Fridge';
import HomePage from './pages/Home';
import IngredientAddPage from './pages/IngredientAdd';
import IngredientEditPage from './pages/IngredientEdit';
import LoginPage from './pages/Login';
import MyPage from './pages/MyPage';
import NotFoundPage from './pages/NotFound';
import RecipeDetailPage from './pages/RecipeDetail';
import RecommendPage from './pages/Recommend';
import SignupPage from './pages/Signup';
import WelcomePage from './pages/Welcome';
import ShoppingPage from './pages/Shopping';
import ShoppingStorePage from './pages/ShoppingStore';

/**
 * 화면 주소.
 * - 하단 탭이 있는 화면: TabLayout 안 (홈, 내 냉장고, 추천, 장보기, 마이 페이지)
 * - 탭 위로 열리는 화면: 밖 (재료 추가·수정, 레시피 상세, 구매한 재료)
 * - 시작 전에도 열리는 화면: 첫 화면(/welcome), 로그인·회원가입
 */
export const router = createBrowserRouter([
  // 처음 온 기기면 첫 화면(/welcome)으로: 게스트로 시작 / 회원가입 / 로그인을 고르게 한다
  {
    element: <StartGate />,
    children: [
      {
        element: <TabLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'fridge', element: <FridgePage /> },
          { path: 'recommend', element: <RecommendPage /> },
          { path: 'shopping', element: <ShoppingPage /> },
          { path: 'me', element: <MyPage /> },
        ],
      },
      { path: 'fridge/add', element: <IngredientAddPage /> },
      { path: 'fridge/basics', element: <BasicsPage /> },
      { path: 'fridge/:id', element: <IngredientEditPage /> },
      { path: 'recipe/:id', element: <RecipeDetailPage /> },
      { path: 'shopping/store', element: <ShoppingStorePage /> },
    ],
  },
  { path: 'welcome', element: <WelcomePage /> },
  { path: 'login', element: <LoginPage /> },
  { path: 'signup', element: <SignupPage /> },
  // 공통 컴포넌트 미리보기: 개발 중(npm run dev:web)에만 열린다. 배포된 웹에는 주소도 코드도 들어가지 않는다.
  ...(import.meta.env.DEV
    ? [{ path: 'dev/components', lazy: () => import('./pages/DevComponents').then((m) => ({ Component: m.default })) }]
    : []),
  { path: '*', element: <NotFoundPage /> },
]);
