# [ADR-001] 기술 스택: TypeScript 풀스택 (Expo + NestJS + PostgreSQL)

- **날짜:** 2026-11-30
- **상태:** 채택, 앱 부분은 [ADR-003](003-mobile-web.md)으로 대체 (Expo → React + Vite 웹)

## 배경
3명(백엔드 1, 프론트 2)이 냉장고 재료 기반 레시피 추천 앱을 만든다. 휴대폰에서 주로 쓰는 앱이고(재료 등록, 유통기한 알림, 장보기), 안드로이드와 iOS를 모두 지원하고 싶다. 백엔드가 한 명뿐이라 그 사람이 막히면 전체가 멈출 위험이 있다.

## 선택지
| 선택지 | 장점 | 단점 |
| --- | --- | --- |
| **A. TypeScript: Expo(React Native) + NestJS** | 한 언어로 앱·서버를 만들어 서로 도울 수 있다. API 타입을 공유한다. 코드 하나로 안드로이드·iOS·웹 | 네이티브 성능은 Flutter·네이티브보다 약간 낮다 |
| B. Flutter + Spring Boot | Flutter UI 품질이 좋고 Spring은 국내 수요가 많다 | Dart·Java 두 언어라 프론트와 백엔드가 서로 돕기 어렵다 |
| C. Kotlin 네이티브 + Spring Boot | 안드로이드 성능·기능이 가장 좋다 | iOS를 따로 만들어야 한다 |

## 결정
**A를 고른다.**
- 앱: TypeScript + React Native + **Expo**(SDK 58, Expo Router)
- 서버: TypeScript + **NestJS**(12)
- DB: **PostgreSQL** + **Prisma**(7)
- 공유 타입: `packages/shared`
- 저장소: npm workspaces 모노레포 (`apps/mobile`, `apps/server`, `packages/shared`)

## 영향
- 모든 팀원이 TypeScript를 익혀야 한다.
- Expo Go에 없는 네이티브 모듈을 쓰면 개발 빌드(EAS)가 필요하다.
- 레시피 데이터는 식품안전나라 공공 API를 쓰고, 재료 이름 정규화가 추천 품질을 좌우한다.
- npm 10에서 이 저장소 설치가 실패하는 버그가 있어 **npm 11 이상**을 쓴다.
