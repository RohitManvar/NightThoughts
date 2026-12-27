/** Offered in Settings. Whisper supports more, and 'auto' covers those. */
export const LANGUAGES: { code: string; label: string }[] = [
  { code: 'auto', label: 'Detect automatically' },
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी · Hindi' },
  { code: 'gu', label: 'ગુજરાતી · Gujarati' },
  { code: 'mr', label: 'मराठी · Marathi' },
  { code: 'ta', label: 'தமிழ் · Tamil' },
  { code: 'es', label: 'Español · Spanish' },
  { code: 'fr', label: 'Français · French' },
  { code: 'de', label: 'Deutsch · German' },
  { code: 'pt', label: 'Português · Portuguese' },
  { code: 'ar', label: 'العربية · Arabic' },
  { code: 'zh', label: '中文 · Chinese' },
  { code: 'ja', label: '日本語 · Japanese' },
];

export const LANGUAGE_KEY = 'spokenLanguage';
