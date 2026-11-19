import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// GitHub Pages(프로젝트 페이지)에서는 /<repo>/ 하위 경로로 서빙되므로 상대 경로 사용
export default defineConfig({
  base: './',
  plugins: [preact()],
});
