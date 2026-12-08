import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { onSessionChange } from './http';

// ponytail: 변경 후 전체 새로고침. 데이터가 적어서 충분하고, 느려지면 키별 invalidate로 바꾼다.
const queryClient: QueryClient = new QueryClient({
  mutationCache: new MutationCache({ onSuccess: () => queryClient.invalidateQueries() }),
});

// 사용자가 바뀌면 앞 사람의 데이터를 버리고 지금 화면 것을 새로 부른다
onSessionChange(() => void queryClient.resetQueries());

export function QueryProvider({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
