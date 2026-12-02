# [ADR-003] 앱에서 모바일 우선 웹으로 전환 (Expo → React + Vite)

- **날짜:** 2026-12-02
- **상태:** 채택 ([ADR-001](001-tech-stack.md)의 앱 부분을 대체)

## 배경
처음에는 휴대폰 앱(Expo, React Native)으로 만들기로 했다. 팀 논의 끝에 **휴대폰에서도 잘 쓰이는 웹**으로 만들기로 방향을 바꿨다. 설치 없이 링크로 바로 열 수 있고, 시연과 공유가 쉽다.
아직 2일차라 화면 코드는 공통 컴포넌트와 추천 화면 정도만 있었다.

## 선택지
| 선택지 | 장점 | 단점 |
| --- | --- | --- |
| A. Expo를 유지하고 웹으로만 내보내기 | 지금 코드를 그대로 쓴다 | 모바일 앱 방식을 웹으로 흉내 내서 날짜 입력, 파일 올리기, 반응형 화면이 어색하다. 웹 자료가 적다 |
| **B. React + Vite (웹 전용)** | HTML·CSS 웹 표준이라 피그마 값을 CSS로 바로 옮긴다. 날짜 입력·사진 올리기·배포가 기본 기능이다. 자료가 가장 많다 | 공통 컴포넌트와 추천 화면 모양을 다시 만든다 (약 1일) |
| C. Next.js | 서버 렌더링, 라우팅 내장 | 서버는 NestJS가 따로 있어서 서버 렌더링이 필요 없다. 배울 것이 많다 |

## 결정
**B. React + Vite**로 한다.

- 웹: `apps/web` — React 19, Vite, React Router, TanStack Query, CSS Modules
- 디자인 토큰: `src/styles/tokens.css`의 CSS 변수 (`var(--color-primary)`)
- 화면 기준: 휴대폰 폭(피그마 393 × 852)으로 디자인하고, 넓은 화면에서는 가운데에 최대 480px로 보여 준다
- 아이폰 홈 바·노치: `viewport-fit=cover` + `env(safe-area-inset-*)`
- 그대로 쓰는 것: 서버(NestJS), DB, `packages/shared`, API 클라이언트·가짜 데이터·데이터 훅(#9), 추천 로직, 역할 분담
- `apps/mobile`(Expo)은 지운다

## 영향
- 폰 테스트는 Expo Go 대신 **폰 브라우저**로 한다: 같은 와이파이에서 `http://<PC IP>:5173`
- 환경변수 이름이 `EXPO_PUBLIC_*` → `VITE_*`로 바뀐다 (`VITE_API_URL`, `VITE_USE_MOCK`)
- 로그인 토큰([ADR-002](002-email-login.md))은 `expo-secure-store` 대신 브라우저 저장소에 둔다. 방식은 로그인 작업(B10, A9) 때 정한다
- 푸시 알림은 웹 푸시(PWA)로 가능하지만 2주 범위에서는 빼고 화면 안 표시로 대신한다
- 나중에 정적 사이트로 배포할 수 있다 (예: Vercel, Netlify). 서버는 따로 배포가 필요하다
