// vite.config.ts
import { defineConfig } from 'vite';

export default defineConfig({
  resolve: {
    alias: {
      domx: '/src/component/shared',
      'domx/jsx-runtime': '/src/component/shared/jsx-runtime.ts',
      'domx/jsx-dev-runtime': '/src/component/shared/jsx-dev-runtime.ts',
    },
  },

  build: {
    target: 'es2020',
    sourcemap: false,
    minify: 'terser', // esbuild보다 압축률 우선
    // 단일 파일 출력(라이브러리 모드 + IIFE)
    lib: {
      entry: 'src/script/load.ts', // dev/빌드 모두 동일 진입점
      name: 'ALPHA_REVIEW', // 전역 네임스페이스(필요 없으면 임의로)
      formats: ['iife'],
      fileName: () => 'review-script.min.js', // 고정 파일명
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true, // 코드 스플리팅 금지 => 한 파일
        compact: true,
      },
      treeshake: {
        // side-effect only import를 유지 (프로젝트 내부 모듈은 유지)
        moduleSideEffects: 'no-external',
        propertyReadSideEffects: false,
        tryCatchDeoptimization: false,
      },
    },
    terserOptions: {
      ecma: 2020,
      module: true,
      toplevel: true,
      safari10: true,
      compress: {
        passes: 3,
        toplevel: true,
        unsafe_arrows: true,
        unsafe_methods: true,
        unsafe_symbols: true,
        pure_getters: true,
        drop_console: true,
        drop_debugger: true,
      },
      mangle: {
        toplevel: true,
      },
      format: {
        comments: false, // 모든 주석 제거(라이선스 보존 필요 시 조정)
      },
    },
    cssMinify: true,
  },
  // esbuild는 TS→JS 변환용. (minify는 terser가 담당)
  esbuild: {
    legalComments: 'none',
    // drop: ['console','debugger'] // terser에서 이미 처리
  },
});
