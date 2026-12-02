import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // 같은 와이파이의 폰에서 http://<PC IP>:5173 으로 열 수 있게
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
});
