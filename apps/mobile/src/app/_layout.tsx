import { Stack } from 'expo-router/stack';
import { QueryProvider } from '../api/hooks';

/** 앱 전체 화면 흐름: 하단 탭 4개 + 탭 위로 열리는 레시피 상세 */
export default function RootLayout() {
  return (
    <QueryProvider>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="recipe/[id]" options={{ title: '레시피' }} />
      </Stack>
    </QueryProvider>
  );
}
