import { Tabs } from 'expo-router/js-tabs';
import { colors } from '../../theme/tokens';

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.primary }}>
      <Tabs.Screen name="index" options={{ title: '홈' }} />
      <Tabs.Screen name="fridge" options={{ title: '내 냉장고' }} />
      <Tabs.Screen name="recommend" options={{ title: '추천' }} />
      <Tabs.Screen name="shopping" options={{ title: '장보기' }} />
    </Tabs>
  );
}
