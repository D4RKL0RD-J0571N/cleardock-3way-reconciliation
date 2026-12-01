/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_NAME?: string;
  readonly VITE_APP_SUBTITLE?: string;
  readonly VITE_DEFAULT_LANG?: 'es' | 'en';
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
