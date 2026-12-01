export const AI_CONFIG = {
  textModel: 'gemini-3.1-flash-lite-preview', // High-speed, high-availability Google AI Studio model (<3s latency)
  fallbackModels: ['gemini-3.1-flash-lite', 'gemini-3.5-flash', 'gemini-flash-latest'],
  liveModel: 'gemini-3.8-live',          // Gemini Live WebSocket model with native Aoede voice
  ttsModel: 'gemini-2.5-flash-preview-tts', // Studio-quality neural TTS fallback
  deepgramTtsModel: 'aura-asteria-en',   // Deepgram Aura TTS fallback voice
};

export const CONFIG = {
  // Demo mode defaults to true only when neither Gemini nor OpenRouter key is configured
  get isDemoMode(): boolean {
    if (process.env.EXPO_PUBLIC_DEMO_MODE === 'true') return true;
    if (process.env.EXPO_PUBLIC_DEMO_MODE === 'false') return false;
    return !this.geminiApiKey && !this.openRouterApiKey;
  },
  apiUrl: process.env.EXPO_PUBLIC_API_URL || 'https://api.havenly.ai/v1',
  vercelTtsUrl: (process.env.EXPO_PUBLIC_VERCEL_TTS_URL || 'https://havenly-ai-tts.vercel.app/api/tts').trim(),
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL || '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '',
  get openRouterApiKey(): string {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const stored = window.localStorage.getItem('havenly_openrouter_api_key');
        if (stored && stored.trim()) return stored.trim();
      } catch (_) {}
    }
    return (process.env.EXPO_PUBLIC_OPENROUTER_API_KEY || '').trim();
  },
  get geminiApiKey(): string {
    // 1. Check browser local storage if user provided a custom key
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const storedKey = window.localStorage.getItem('havenly_gemini_api_key');
        if (storedKey && storedKey.trim()) return storedKey.trim();
      } catch (_) {}
    }
    // 2. Fall back to environment variable
    return (process.env.EXPO_PUBLIC_GEMINI_API_KEY || '').trim();
  },
  get deepgramApiKey(): string {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const storedKey = window.localStorage.getItem('havenly_deepgram_api_key');
        if (storedKey && storedKey.trim()) return storedKey.trim();
      } catch (_) {}
    }
    return (process.env.EXPO_PUBLIC_DEEPGRAM_API_KEY || '').trim();
  },
};
