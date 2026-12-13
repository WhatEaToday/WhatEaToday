import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { onSessionChange } from './http';
import { createQueryClient } from './queryClient';

const queryClient = createQueryClient();

// 사용자가 바뀌면 앞 사람의 데이터를 버리고 지금 화면 것을 새로 부른다
onSessionChange(() => void queryClient.resetQueries());

export function QueryProvider({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
