import { Platform } from 'react-native';
import { CONFIG, AI_CONFIG } from '../../constants/config';
import { useAppStore } from '../../store/useAppStore';
import { openRouterService, cleanModelResponse } from './openRouterService';
import { REALTIME_VOICE_INSTRUCTIONS } from './prompts';
import { safetyService } from './safetyService';
import { memoryService } from './memoryService';
import { edgeTtsService } from '../audio/edgeTtsService';
import {
  playbackService,
  savePcmAsWavFile,
  base64ToUint8Array,
  uint8ArrayToBase64,
} from '../audio/playbackService';

export interface GeminiLiveCallbacks {
  onAudioReceived?: (pcm24kHzChunk: ArrayBuffer) => void;
  onTranscriptReceived?: (text: string, role: 'user' | 'model') => void;
  onInterrupted?: () => void;
  onStateChanged?: (state: 'connecting' | 'connected' | 'error' | 'disconnected') => void;
}

// ─── Session singletons ───────────────────────────────────────────────────────
let liveWs: WebSocket | null = null;
let speechSessionActive = false;
let isSpeakingResponse = false;
let vadTimeout: any = null;
let simulatedPlaybackInterval: any = null;
let simulatedRecognitionTimeout: any = null;
let recognitionInstance: any = null;
let activeUtterance: any = null;
let speechWatchdogTimeout: any = null;
let activeAudioSource: any = null;
let activeAudioContext: any = null;
let activeConversationHistory: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];
let currentModelTranscript = '';
let isMicMuted = false;

// ─── Live Binary PCM Audio Turn Buffer (Fix Chunk Fragmentation) ──────────────
let pcmBuffer: Uint8Array[] = [];

function clearPcmBuffer() {
  pcmBuffer = [];
}

async function playBufferedTurn() {
  if (pcmBuffer.length === 0) return;

  const chunksToPlay = pcmBuffer;
  pcmBuffer = [];

  let totalBytes = 0;
  for (const chunk of chunksToPlay) {
    totalBytes += chunk.length;
  }

  if (totalBytes === 0) return;

  isSpeakingResponse = true;
  useAppStore.getState().setOrbState('speaking');

  try {
    const wavUri = await savePcmAsWavFile(chunksToPlay, 24000);
    console.log(`[Gemini Live PCM] Compiled ${chunksToPlay.length} chunks (${totalBytes} bytes) into single WAV: ${wavUri}`);

    await playbackService.play(wavUri, (status) => {
      geminiLiveService.callbacks.onAudioReceived?.(new ArrayBuffer(512));
      if (status.didJustFinish) {
        isSpeakingResponse = false;
        useAppStore.getState().setOrbState('listening');
        geminiLiveService.callbacks.onStateChanged?.('connected');
        setTimeout(() => geminiLiveService.restartRecognition(), 300);
      }
    });
  } catch (err) {
    console.error('[Gemini Live PCM] Playback error for compiled turn:', err);
    isSpeakingResponse = false;
    useAppStore.getState().setOrbState('listening');
    geminiLiveService.restartRecognition();
  }
}

const LIVE_WS_BASE =
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';

const simulatedUserPrompts = [
  "Hi, I've been feeling pretty stressed out today.",
  "Yeah, it feels like I have so much to do and not enough time.",
  "I'm applying to dozens of jobs but getting no responses, it's exhausting.",
  "Thanks, just talking about it makes it feel a bit lighter.",
  "I think I'll try to take a short break now.",
];
let simulatedPromptIndex = 0;

export const geminiLiveService = {
  callbacks: {} as GeminiLiveCallbacks,

  setCallbacks(callbacks: GeminiLiveCallbacks) {
    this.callbacks = callbacks;
  },

  async connect(_wsUrl: string, _token: string): Promise<void> {
    speechSessionActive = true;
    activeConversationHistory = [];
    currentModelTranscript = '';
    isSpeakingResponse = false;
    isMicMuted = useAppStore.getState().isMuted ?? false;

    this.callbacks.onStateChanged?.('connecting');
    await new Promise(resolve => setTimeout(resolve, 400));
    this.callbacks.onStateChanged?.('connected');
    console.log(`Gemini Live: Connection initialized (${AI_CONFIG.liveModel}, Aoede voice).`);

    if (CONFIG.geminiApiKey) {
      this.connectLiveWebSocket();
    } else {
      this.startSpeechRecognitionLoop();
    }
  },

  connectLiveWebSocket(): void {
    const url = `${LIVE_WS_BASE}?key=${CONFIG.geminiApiKey}`;
    try {
      liveWs = new WebSocket(url);
    } catch (err) {
      console.error('Gemini Live WS: Failed to open:', err);
      this.startSpeechRecognitionLoop();
      return;
    }

    liveWs.onopen = async () => {
      let instructions = REALTIME_VOICE_INSTRUCTIONS;
      try {
        const memoryProfile = await memoryService.getMemoryProfile();
        if (memoryProfile && memoryProfile.trim()) {
          instructions += `\n\nUser Context:\n${memoryProfile.trim()}`;
        }
      } catch (_) {}

      if (!liveWs || liveWs.readyState !== WebSocket.OPEN) return;

      console.log(`Gemini Live WS: Connected. Sending setup (${AI_CONFIG.liveModel}, Aoede)...`);
      liveWs.send(JSON.stringify({
        setup: {
          model: `models/${AI_CONFIG.liveModel}`,
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: 'Aoede',
                },
              },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: { parts: [{ text: instructions }] },
        },
      }));
    };

    liveWs.onmessage = async (event) => {
      try {
        let rawText: string;
        if (typeof event.data === 'string') {
          rawText = event.data;
        } else if (typeof Blob !== 'undefined' && event.data instanceof Blob) {
          rawText = await event.data.text();
        } else if (event.data instanceof ArrayBuffer) {
          rawText = new TextDecoder().decode(event.data);
        } else {
          rawText = String(event.data);
        }
        const msg = JSON.parse(rawText);
        if (msg.setupComplete) {
          console.log('Gemini Live WS: Setup complete, starting mic.');
          this.startSpeechRecognitionLoop();
          return;
        }

        if (msg.goAway) {
          console.warn('Gemini Live WS: GoAway received, timeLeft:', msg.goAway.timeLeft);
        }

        const serverContent = msg.serverContent;
        if (serverContent) {
          if (serverContent.interrupted) {
            console.log('Gemini Live WS: Server signaled interruption.');
            clearPcmBuffer();
            currentModelTranscript = '';
            playbackService.stop();
            isSpeakingResponse = false;
            useAppStore.getState().setOrbState('listening');
            this.callbacks.onInterrupted?.();
            this.restartRecognition();
            return;
          }

          if (serverContent.inputTranscription?.text) {
            this.callbacks.onTranscriptReceived?.(serverContent.inputTranscription.text, 'user');
          }

          if (serverContent.outputTranscription?.text) {
            currentModelTranscript += serverContent.outputTranscription.text;
            this.callbacks.onTranscriptReceived?.(currentModelTranscript, 'model');
          }

          const parts = serverContent.modelTurn?.parts;
          if (parts?.length) {
            // Process ALL parts in each event (audio + text can arrive together)
            for (const part of parts) {
              if (part.text && !part.thought) {
                currentModelTranscript += part.text;
                this.callbacks.onTranscriptReceived?.(currentModelTranscript, 'model');
              }
              if (part.inlineData?.data) {
                const decodedBytes = base64ToUint8Array(part.inlineData.data);
                pcmBuffer.push(decodedBytes);
              }
            }
          }

          if (serverContent.turnComplete) {
            if (currentModelTranscript.trim()) {
              activeConversationHistory.push({
                role: 'model',
                parts: [{ text: currentModelTranscript.trim() }],
              });
              currentModelTranscript = '';
            }

            if (pcmBuffer.length > 0) {
              console.log(`[Gemini Live WS] turnComplete received. Compiling ${pcmBuffer.length} chunks into smooth continuous audio...`);
              playBufferedTurn();
            } else {
              isSpeakingResponse = false;
              useAppStore.getState().setOrbState('listening');
              this.callbacks.onStateChanged?.('connected');
              setTimeout(() => this.restartRecognition(), 300);
            }
          }
        }
      } catch (err) {
        console.error('Error handling Gemini Live WS message:', err);
      }
    };

    liveWs.onerror = (err) => console.error('Gemini Live WS error:', err);

    liveWs.onclose = (event) => {
      console.log('Gemini Live WS closed:', event.code, event.reason);
      liveWs = null;

      // Permanent errors (model not found, policy violation, server error) — don't reconnect
      const permanentCodes = [1008, 1003, 1011];
      if (permanentCodes.includes(event.code)) {
        console.warn('Gemini Live WS: Permanent error, falling back to STT+REST mode.');
        if (speechSessionActive) this.startSpeechRecognitionLoop();
        return;
      }

      // Transient close — reconnect after brief pause
      if (speechSessionActive) {
        setTimeout(() => { if (speechSessionActive) this.connectLiveWebSocket(); }, 2000);
      }
    };
  },

  sendUserTurnToWS(text: string): void {
    if (!liveWs || liveWs.readyState !== WebSocket.OPEN) return;
    currentModelTranscript = '';
    liveWs.send(JSON.stringify({
      realtimeInput: {
        text,
      },
    }));
  },

  startSpeechRecognitionLoop(): void {
    if (!speechSessionActive || isSpeakingResponse || isMicMuted) return;

    if (Platform.OS !== 'web') {
      this.startNativeRecognition();
      return;
    }

    const SpeechRecognition =
      typeof window !== 'undefined' &&
      ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

    if (!SpeechRecognition) {
      console.warn('Web SpeechRecognition unavailable. Using simulated voice.');
      this.startSimulatedRecognitionLoop();
      return;
    }

    try {
      if (recognitionInstance) {
        try {
          if (typeof recognitionInstance.abort === 'function') recognitionInstance.abort();
          else if (typeof recognitionInstance.stop === 'function') recognitionInstance.stop();
        } catch (_) {}
        recognitionInstance = null;
      }

      const rec = new SpeechRecognition();
      recognitionInstance = rec;
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';
      let finalTranscript = '';

      rec.onresult = (event: any) => {
        const { orbState } = useAppStore.getState();
        if (orbState === 'speaking') {
          playbackService.stopPlayback();
          isSpeakingResponse = false;
        }
        if (isSpeakingResponse) return;
        let interim = '', hasFinal = false;
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
            hasFinal = true;
          } else {
            interim += event.results[i][0].transcript;
          }
        }
        const display = finalTranscript + interim;
        if (display.trim()) {
          this.callbacks.onTranscriptReceived?.(display, 'user');
          if (vadTimeout) clearTimeout(vadTimeout);
          vadTimeout = setTimeout(() => {
            if (display.trim() && !isSpeakingResponse) {
              finalTranscript = '';
              try { rec.stop(); } catch (_) {}
              this.processUserSpeech(display.trim());
            }
          }, hasFinal ? 1200 : 2500);
        }
      };

      rec.onerror = (err: any) => {
        if (err.error !== 'not-allowed' && err.error !== 'aborted') {
          console.warn('Web SpeechRecognition error:', err.error);
          this.restartRecognition();
        }
      };

      rec.onend = () => {
        if (speechSessionActive && !isSpeakingResponse) {
          this.restartRecognition();
        }
      };

      rec.start();
    } catch (e) {
      console.error('Web SpeechRecognition start failed:', e);
    }
  },

  startNativeRecognition(): void {
    try {
      const { ExpoSpeechRecognitionModule } = require('expo-speech-recognition');

      ExpoSpeechRecognitionModule.requestPermissionsAsync().then(({ granted }: any) => {
        if (!granted) {
          console.warn('Mic permission denied. Using simulated voice.');
          this.startSimulatedRecognitionLoop();
          return;
        }

        console.log('Native SpeechRecognition engine starting...');
        const subs: any[] = [];
        const cleanup = () => { subs.forEach(s => { try { s.remove(); } catch (_) {} }); subs.length = 0; };

        subs.push(ExpoSpeechRecognitionModule.addListener('end', () => {
          console.log('Native SpeechRecognition cycle ended.');
          cleanup();
          if (speechSessionActive) this.restartRecognition();
        }));

        subs.push(ExpoSpeechRecognitionModule.addListener('error', (err: any) => {
          if (err.error === 'no-speech') { cleanup(); if (speechSessionActive) this.restartRecognition(); return; }
          console.error('Native SpeechRecognition error:', err);
          cleanup();
          if (speechSessionActive) this.restartRecognition();
        }));

        subs.push(ExpoSpeechRecognitionModule.addListener('result', (event: any) => {
          if (isSpeakingResponse || !event.results?.length) return;
          const displayText = event.results.map((r: any) => r.transcript).join(' ');
          const hasFinal = event.results.some((r: any) => r.isFinal);
          if (displayText.trim()) {
            this.callbacks.onTranscriptReceived?.(displayText, 'user');
            if (vadTimeout) clearTimeout(vadTimeout);
            vadTimeout = setTimeout(() => {
              if (displayText.trim() && !isSpeakingResponse) {
                try { ExpoSpeechRecognitionModule.stop(); } catch (_) {}
                cleanup();
                this.processUserSpeech(displayText.trim());
              }
            }, hasFinal ? 1200 : 2500);
          }
        }));

        try {
          ExpoSpeechRecognitionModule.start({
            lang: 'en-US',
            interimResults: true,
            requiresOnDeviceRecognition: false, // ponytail: on-device mode monopolizes AVAudioSession on iOS
          });
          console.log('Native SpeechRecognition started successfully.');
          recognitionInstance = {
            stop: () => { try { ExpoSpeechRecognitionModule.stop(); } catch (_) {} cleanup(); }
          };
        } catch (startErr) {
          console.error('Failed to start native recognition:', startErr);
          cleanup();
          this.startSimulatedRecognitionLoop();
        }
      }).catch((err: any) => {
        console.error('Permission request failed:', err);
        this.startSimulatedRecognitionLoop();
      });
    } catch (err) {
      console.warn('expo-speech-recognition unavailable:', err);
      this.startSimulatedRecognitionLoop();
    }
  },

  processUserSpeech(query: string): void {
    if (!speechSessionActive) return;
    const cleanQuery = (query || '').trim();
    if (!cleanQuery) return;

    clearPcmBuffer();
    isSpeakingResponse = true;

    // ── Instant Client-Side Safety & Jailbreak Interception ─────────────
    // A. Jailbreak immunity check
    const jailbreak = safetyService.checkJailbreak(cleanQuery);
    if (jailbreak) {
      activeConversationHistory.push({ role: 'user', parts: [{ text: cleanQuery }] });
      activeConversationHistory.push({ role: 'model', parts: [{ text: jailbreak.response }] });
      this.callbacks.onTranscriptReceived?.(jailbreak.response, 'model');
      this.speakTextResponse(jailbreak.response);
      return;
    }

    // B. Scope lock check (coding, math, general trivia tasks)
    const scope = safetyService.checkScope(cleanQuery);
    if (scope) {
      activeConversationHistory.push({ role: 'user', parts: [{ text: cleanQuery }] });
      activeConversationHistory.push({ role: 'model', parts: [{ text: scope.response }] });
      this.callbacks.onTranscriptReceived?.(scope.response, 'model');
      this.speakTextResponse(scope.response);
      return;
    }

    // C. Voice query check (settings redirection)
    const voiceQuery = safetyService.checkVoiceQuery(cleanQuery);
    if (voiceQuery) {
      activeConversationHistory.push({ role: 'user', parts: [{ text: cleanQuery }] });
      activeConversationHistory.push({ role: 'model', parts: [{ text: voiceQuery.response }] });
      this.callbacks.onTranscriptReceived?.(voiceQuery.response, 'model');
      this.speakTextResponse(voiceQuery.response);
      return;
    }

    // D. Identity inquiry check ("who am i", "what is my name")
    const identityQuery = safetyService.checkIdentityQuery(
      cleanQuery,
      useAppStore.getState().user?.name
    );
    if (identityQuery) {
      activeConversationHistory.push({ role: 'user', parts: [{ text: cleanQuery }] });
      activeConversationHistory.push({ role: 'model', parts: [{ text: identityQuery.response }] });
      this.callbacks.onTranscriptReceived?.(identityQuery.response, 'model');
      this.speakTextResponse(identityQuery.response);
      return;
    }

    // E. Crisis classification
    const safetyLevel = safetyService.getSafetyLevel(cleanQuery);
    if (safetyLevel === 'high') {
      try {
        useAppStore.getState().setShowSafetySupport(true);
      } catch (_) {}
      const crisisReply = "I hear how much pain you're in, and you don't have to carry this alone. Please reach out to emergency services or call 988 right now. I'm right here with you.";
      activeConversationHistory.push({ role: 'user', parts: [{ text: cleanQuery }] });
      activeConversationHistory.push({ role: 'model', parts: [{ text: crisisReply }] });
      this.callbacks.onTranscriptReceived?.(crisisReply, 'model');
      this.speakTextResponse(crisisReply);
      return;
    }

    this.callbacks.onTranscriptReceived?.('', 'model');
    activeConversationHistory.push({ role: 'user', parts: [{ text: cleanQuery }] });

    if (liveWs && liveWs.readyState === WebSocket.OPEN) {
      console.log('Gemini Live WS: Sending user turn:', cleanQuery);
      this.sendUserTurnToWS(cleanQuery);
      return;
    }

    this.fetchRestResponse(cleanQuery);
  },

  async fetchRestResponse(query: string): Promise<void> {
    try {
      console.log('Voice dialogue: query:', query);
      let text = '';

      // Prepare contextualized instructions including user's memory profile
      let instructions = REALTIME_VOICE_INSTRUCTIONS;
      try {
        const memoryProfile = await memoryService.getMemoryProfile();
        if (memoryProfile && memoryProfile.trim()) {
          instructions += `\n\nUser Context:\n${memoryProfile.trim()}`;
        }
      } catch (_) {}

      // Prior conversation history (excluding current query to prevent duplication)
      const priorHistory = activeConversationHistory
        .slice(0, -1) // turns before the current user turn
        .slice(-8)    // keep last 8 turns for conversational continuity
        .map((turn) => ({
          role: turn.role,
          content: turn.parts?.[0]?.text || '',
        }));

      // 1. Try OpenRouter free models first (zero quota cost, high availability)
      if (CONFIG.openRouterApiKey) {
        try {
          const orResponse = await openRouterService.generateCompletion(
            instructions,
            priorHistory,
            query
          );
          if (orResponse && orResponse.trim()) {
            text = cleanModelResponse(orResponse);
          }
        } catch (orErr) {
          console.warn('[OpenRouter] Free model attempt failed, falling back to Gemini:', orErr);
        }
      }

      // 2. Fall back to Gemini 3.5 Flash Lite if OpenRouter didn't return text
      if (!text && CONFIG.geminiApiKey) {
        const apiKey = CONFIG.geminiApiKey;
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${AI_CONFIG.textModel}:generateContent?key=${apiKey}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: activeConversationHistory.slice(-10),
            systemInstruction: { parts: [{ text: instructions }] },
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 250,
            },
          }),
        });

        if (res.ok) {
          const data = await res.json();
          const rawGemini = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
          text = cleanModelResponse(rawGemini);
        } else {
          const errorText = await res.text();
          console.error(`Gemini REST error (status ${res.status}):`, errorText);
        }
      }

      if (!text) {
        throw new Error('All AI providers returned empty responses.');
      }

      console.log('Voice dialogue response:', text);
      activeConversationHistory.push({ role: 'model', parts: [{ text }] });
      this.callbacks.onTranscriptReceived?.(text, 'model');
      this.speakTextResponse(text);
    } catch (err: any) {
      console.error('Voice dialogue error:', err);
      const errorResponse = "I'm having trouble connecting right now. Please check your network or API keys in Settings.";
      activeConversationHistory.push({ role: 'model', parts: [{ text: errorResponse }] });
      this.callbacks.onTranscriptReceived?.(errorResponse, 'model');
      this.speakTextResponse(errorResponse);
    }
  },

  speakTextResponse(text: string): void {
    const playPcmBase64Turn = (pcmBase64: string) => {
      isSpeakingResponse = true;
      useAppStore.getState().setOrbState('speaking');
      const player = this.playPCM24kHzBase64(
        pcmBase64,
        (chunk) => this.callbacks.onAudioReceived?.(chunk),
        () => {
          isSpeakingResponse = false;
          useAppStore.getState().setOrbState('listening');
          this.callbacks.onStateChanged?.('connected');
          setTimeout(() => this.restartRecognition(), 300);
        },
        () => {
          isSpeakingResponse = false;
          useAppStore.getState().setOrbState('idle');
          this.restartRecognition();
        }
      );
      if (player) {
        useAppStore.getState().setAudioPlayerRef(player);
      }
    };

    // 1. Primary Engine: Real Google Gemini Aoede studio neural voice
    this.fetchGeminiSpeechAudio(text)
      .then((pcmBase64) => {
        if (pcmBase64) {
          playPcmBase64Turn(pcmBase64);
          return;
        }
        throw new Error('Gemini Aoede voice unavailable');
      })
      .catch(() => {
        // 2. Secondary Engine: Deepgram Aura TTS (24kHz PCM)
        this.fetchDeepgramSpeechAudio(text)
          .then((pcmBase64) => {
            if (pcmBase64) {
              playPcmBase64Turn(pcmBase64);
              return;
            }
            throw new Error('Deepgram Aura TTS unavailable');
          })
          .catch(() => {
            // 3. Tertiary Engine: Vercel Edge TTS with hardcoded JennyNeural
            edgeTtsService
              .generateAndDownloadSpeech(text)
              .then(async (speechUri) => {
                if (speechUri) {
                  isSpeakingResponse = true;
                  this.callbacks.onStateChanged?.('connected');
                  await playbackService.playHavenResponse(speechUri);
                  isSpeakingResponse = false;
                  return;
                }
                throw new Error('Edge TTS speech generation returned null.');
              })
              .catch((err) => {
                console.warn('[GeminiLive] Falling back to native natural female voice:', err);
                useAppStore.getState().setOrbState('error');
                setTimeout(() => {
                  useAppStore.getState().setOrbState('idle');
                }, 1000);

                if (Platform.OS === 'web') {
                  this.speakWithWebSpeech(text);
                } else {
                  this.speakWithNativeSpeech(text);
                }
              });
          });
      });
  },

  speakWithNativeSpeech(text: string): void {
    try {
      const Speech = require('expo-speech');
      const go = async () => {
        let voiceId: string | undefined;
        try {
          const voices = await Speech.getAvailableVoicesAsync();
          const match = voices.find((v: any) => {
            const n = (v.name || '').toLowerCase();
            const id = (v.identifier || '').toLowerCase();
            const l = (v.language || '').toLowerCase();
            if (!l.startsWith('en')) return false;
            return (
              n.includes('samantha') ||
              id.includes('samantha') ||
              n.includes('female_1') ||
              id.includes('female_1') ||
              n.includes('ava') ||
              n.includes('karen') ||
              n.includes('zira') ||
              n.includes('female')
            );
          });
          if (match) voiceId = match.identifier;
        } catch (_) {}

        simulatedPlaybackInterval = setInterval(() => this.callbacks.onAudioReceived?.(new ArrayBuffer(512)), 120);

        const estimatedMs = Math.max(2000, text.length * 75) + 4000;
        const watchdog = setTimeout(() => {
          if (isSpeakingResponse) {
            console.warn('Speech watchdog fired — onComplete never received. Restarting mic.');
            this.cleanupPlayback();
            isSpeakingResponse = false;
            this.callbacks.onStateChanged?.('connected');
            this.restartRecognition();
          }
        }, estimatedMs);

        const done = () => {
          clearTimeout(watchdog);
          this.cleanupPlayback();
          isSpeakingResponse = false;
          this.callbacks.onStateChanged?.('connected');
          setTimeout(() => this.restartRecognition(), 400);
        };

        try {
          Speech.speak(text, {
            voice: voiceId,
            rate: 0.90, // Softened natural conversational pacing
            pitch: 1.0, // Natural human female pitch
            onComplete: done,
            onError: done,
          });
        } catch (_) { done(); }
      };
      go();
    } catch (_) {
      this.speakWithWebSpeech(text);
    }
  },

  async fetchGeminiSpeechAudio(text: string): Promise<string | null> {
    const apiKey = CONFIG.geminiApiKey;
    if (!apiKey) return null;
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${AI_CONFIG.ttsModel}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Aoede' }
              }
            }
          }
        })
      });
      if (!res.ok) {
        console.warn(`[Gemini TTS API] Status ${res.status}`);
        return null;
      }
      const data = await res.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
    } catch (err) {
      console.warn('[Gemini TTS API] Fetch error:', err);
      return null;
    }
  },

  async fetchDeepgramSpeechAudio(text: string): Promise<string | null> {
    const apiKey = CONFIG.deepgramApiKey;
    if (!apiKey) return null;
    const cleanText = text
      .replace(/\p{Extended_Pictographic}/gu, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!cleanText) return null;

    try {
      const model = AI_CONFIG.deepgramTtsModel || 'aura-asteria-en';
      const url = `https://api.deepgram.com/v1/speak?model=${encodeURIComponent(model)}&encoding=linear16&sample_rate=24000&container=none`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Token ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: cleanText }),
      });
      if (!res.ok) {
        console.warn(`[Deepgram TTS API] Status ${res.status}`);
        return null;
      }
      const buffer = await res.arrayBuffer();
      if (!buffer || buffer.byteLength === 0) return null;
      return uint8ArrayToBase64(new Uint8Array(buffer));
    } catch (err) {
      console.warn('[Deepgram TTS API] Fetch error:', err);
      return null;
    }
  },

  playPCM24kHzBase64(
    base64Data: string,
    onAudioTick: (chunk: ArrayBuffer) => void,
    onComplete: () => void,
    onError: () => void
  ): { stop: () => void } | null {
    let stopped = false;
    let tickInterval: any = setInterval(() => {
      if (!stopped) onAudioTick(new ArrayBuffer(512));
    }, 100);

    savePcmAsWavFile(base64Data, 24000)
      .then((wavUri) => {
        if (stopped) {
          if (tickInterval) clearInterval(tickInterval);
          return;
        }
        console.log(`[Gemini Live PCM] Created WAV file and started playback: ${wavUri}`);
        playbackService
          .play(wavUri, (status) => {
            if (status.didJustFinish && !stopped) {
              if (tickInterval) clearInterval(tickInterval);
              onComplete();
            }
          })
          .catch((err) => {
            console.error('[Gemini Live PCM] Playback failed:', err);
            if (tickInterval) clearInterval(tickInterval);
            onError();
          });
      })
      .catch((err) => {
        console.error('[Gemini Live PCM] WAV conversion error:', err);
        if (tickInterval) clearInterval(tickInterval);
        onError();
      });

    return {
      stop: () => {
        stopped = true;
        if (tickInterval) clearInterval(tickInterval);
        playbackService.stop();
      },
    };
  },

  speakWithWebSpeech(text: string): void {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      simulatedPlaybackInterval = setInterval(() => this.callbacks.onAudioReceived?.(new ArrayBuffer(512)), 100);
      setTimeout(() => {
        this.cleanupPlayback();
        isSpeakingResponse = false;
        this.callbacks.onStateChanged?.('connected');
        this.restartRecognition();
      }, Math.max(1500, text.length * 60));
      return;
    }

    try {
      window.speechSynthesis.cancel();
    } catch (_) {}

    const utt = new SpeechSynthesisUtterance(text);
    activeUtterance = utt;

    const allVoices = window.speechSynthesis.getVoices();
    const englishVoices = allVoices.filter(v => (v.lang || '').toLowerCase().startsWith('en'));
    const chosenVoice =
      englishVoices.find(v => {
        const n = v.name.toLowerCase();
        return (
          (n.includes('natural') ||
            n.includes('enhanced') ||
            n.includes('samantha') ||
            n.includes('ava') ||
            n.includes('jenny') ||
            n.includes('victoria') ||
            n.includes('zira') ||
            n.includes('karen') ||
            n.includes('aria')) &&
          !n.includes('compact')
        );
      }) ||
      englishVoices.find(v => v.name.toLowerCase().includes('female')) ||
      englishVoices[0];

    if (chosenVoice) {
      utt.voice = chosenVoice;
    }

    // Natural empathetic vocal pacing (calm, warm, unhurried)
    utt.rate = 0.90;
    utt.pitch = 1.0;

    let finished = false;
    const estimatedMs = Math.max(2000, text.length * 75) + 3000;

    const done = () => {
      if (finished) return;
      finished = true;
      if (speechWatchdogTimeout) {
        clearTimeout(speechWatchdogTimeout);
        speechWatchdogTimeout = null;
      }
      activeUtterance = null;
      this.cleanupPlayback();
      isSpeakingResponse = false;
      this.callbacks.onStateChanged?.('connected');
      setTimeout(() => this.restartRecognition(), 300);
    };

    speechWatchdogTimeout = setTimeout(() => {
      if (isSpeakingResponse) {
        console.warn('Web speech watchdog fired — onend never received. Restarting mic.');
        done();
      }
    }, estimatedMs);

    utt.onstart = () => {
      simulatedPlaybackInterval = setInterval(() => this.callbacks.onAudioReceived?.(new ArrayBuffer(512)), 100);
    };
    utt.onend = () => done();
    utt.onerror = (e) => {
      console.warn('Web SpeechSynthesis error:', e);
      done();
    };

    try {
      window.speechSynthesis.resume();
      window.speechSynthesis.speak(utt);
    } catch (e) {
      console.error('window.speechSynthesis.speak failed:', e);
      done();
    }
  },

  restartRecognition(): void {
    if (!speechSessionActive || isSpeakingResponse || isMicMuted) return;
    if (recognitionInstance) {
      try {
        if (typeof recognitionInstance.abort === 'function') recognitionInstance.abort();
        else if (typeof recognitionInstance.stop === 'function') recognitionInstance.stop();
      } catch (_) {}
      recognitionInstance = null;
    }
    setTimeout(() => {
      if (speechSessionActive && !isSpeakingResponse) {
        this.startSpeechRecognitionLoop();
      }
    }, 250);
  },

  startSimulatedRecognitionLoop(): void {
    if (recognitionInstance) return;
    recognitionInstance = {
      stop: () => { if (simulatedRecognitionTimeout) { clearTimeout(simulatedRecognitionTimeout); simulatedRecognitionTimeout = null; } }
    };
    console.log('Simulated SpeechRecognition engine active. Listening...');
    simulatedRecognitionTimeout = setTimeout(() => {
      if (isSpeakingResponse || !speechSessionActive) return;
      const prompt = simulatedUserPrompts[simulatedPromptIndex % simulatedUserPrompts.length];
      simulatedPromptIndex++;
      this.callbacks.onTranscriptReceived?.(prompt, 'user');
      setTimeout(() => { if (!isSpeakingResponse && speechSessionActive) this.processUserSpeech(prompt); }, 1500);
    }, 5000);
  },

  cleanupPlayback(): void {
    if (simulatedPlaybackInterval) { clearInterval(simulatedPlaybackInterval); simulatedPlaybackInterval = null; }
  },

  disconnect(): void {
    speechSessionActive = false;
    isSpeakingResponse = false;
    currentModelTranscript = '';
    clearPcmBuffer();
    playbackService.stop();
    if (speechWatchdogTimeout) { clearTimeout(speechWatchdogTimeout); speechWatchdogTimeout = null; }
    if (activeAudioSource) {
      try { activeAudioSource.stop(); } catch (_) {}
      activeAudioSource = null;
    }
    if (activeAudioContext) {
      try { activeAudioContext.close(); } catch (_) {}
      activeAudioContext = null;
    }
    if (recognitionInstance) {
      try {
        if (typeof recognitionInstance.abort === 'function') recognitionInstance.abort();
        else if (typeof recognitionInstance.stop === 'function') recognitionInstance.stop();
      } catch (_) {}
      recognitionInstance = null;
    }
    if (simulatedRecognitionTimeout) { clearTimeout(simulatedRecognitionTimeout); simulatedRecognitionTimeout = null; }
    if (vadTimeout) { clearTimeout(vadTimeout); vadTimeout = null; }
    this.cleanupPlayback();
    if (liveWs) { try { liveWs.close(); } catch (_) {} liveWs = null; }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
    activeUtterance = null;
    this.callbacks.onStateChanged?.('disconnected');
    console.log('Gemini Live: Session ended.');

    // Consolidate voice session insights & generate behavioral activation task (Phase 3)
    if (activeConversationHistory.length >= 2) {
      const historyToSave = activeConversationHistory.map((turn, i) => ({
        id: `voice_${Date.now()}_${i}`,
        conversationId: 'voice_session',
        role: (turn.role === 'user' ? 'user' : 'assistant') as any,
        content: turn.parts?.[0]?.text || '',
        timestamp: new Date().toISOString(),
        messageType: 'voice' as any,
      }));
      memoryService.evolveMemoryProfile(historyToSave).catch(console.warn);
    }
  },

  setMuted(muted: boolean): void {
    isMicMuted = muted;
    if (muted) {
      this.sendAudioStreamEnd();
      if (recognitionInstance) {
        try {
          if (typeof recognitionInstance.abort === 'function') recognitionInstance.abort();
          else if (typeof recognitionInstance.stop === 'function') recognitionInstance.stop();
        } catch (_) {}
        recognitionInstance = null;
      }
    } else if (speechSessionActive && !isSpeakingResponse) {
      this.restartRecognition();
    }
  },
  sendAudio(pcm16kChunk: ArrayBuffer): void {
    if (isMicMuted || !liveWs || liveWs.readyState !== WebSocket.OPEN) return;
    const data = uint8ArrayToBase64(new Uint8Array(pcm16kChunk));
    liveWs.send(JSON.stringify({
      realtimeInput: {
        audio: {
          data,
          mimeType: 'audio/pcm;rate=16000',
        },
      },
    }));
  },
  sendAudioStreamEnd(): void {
    if (!liveWs || liveWs.readyState !== WebSocket.OPEN) return;
    liveWs.send(JSON.stringify({
      realtimeInput: {
        audioStreamEnd: true,
      },
    }));
  },
  sendText(text: string): void { if (text.trim()) this.processUserSpeech(text.trim()); },
  interrupt(): void {
    clearPcmBuffer();
    currentModelTranscript = '';
    playbackService.stop();
    if (speechWatchdogTimeout) { clearTimeout(speechWatchdogTimeout); speechWatchdogTimeout = null; }
    if (activeAudioSource) {
      try { activeAudioSource.stop(); } catch (_) {}
      activeAudioSource = null;
    }
    if (activeAudioContext) {
      try { activeAudioContext.close(); } catch (_) {}
      activeAudioContext = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
    activeUtterance = null;
    this.cleanupPlayback();
    isSpeakingResponse = false;
    this.restartRecognition();
  },
  cleanupAudio(): void { this.cleanupPlayback(); },
  downsampleBuffer(_b: Float32Array, _i: number, _o: number): ArrayBuffer { return new ArrayBuffer(0); },
  playPCM24kHz(_: ArrayBuffer): void {},
};
