/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional Gemini API key; without it the app uses local extraction. */
  readonly VITE_GEMINI_API_KEY?: string;
  /**
   * Optional EvidencePack backend base URL (e.g. http://localhost:4000).
   * When unset, cloud mode is hidden and the app runs fully local/demo.
   */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
