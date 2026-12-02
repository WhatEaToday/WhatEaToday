/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 서버 주소. 폰으로 볼 땐 localhost 대신 PC의 IP */
  readonly VITE_API_URL?: string;
  /** 'false'로 적었을 때만 실제 서버를 쓴다. 비우면 가짜 데이터 */
  readonly VITE_USE_MOCK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
