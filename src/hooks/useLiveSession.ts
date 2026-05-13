
import { useState, useCallback, useRef, useEffect } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { AudioStreamer } from '../lib/audio-streamer';
import { SessionState, PersonalitySettings } from '../types';

const MODEL_NAME = "gemini-3.1-flash-live-preview";

export function useLiveSession() {
  const [state, setState] = useState<SessionState>('disconnected');
  const [error, setError] = useState<string | null>(null);
  
  const streamerRef = useRef<AudioStreamer | null>(null);
  const sessionRef = useRef<any>(null); // GoogleGenAI LiveSession type is complex, using any for now
  const aiRef = useRef<GoogleGenAI | null>(null);

  const stopSession = useCallback(() => {
    sessionRef.current?.close();
    streamerRef.current?.stop();
    setState('disconnected');
  }, []);

  const startSession = useCallback(async (settings: PersonalitySettings) => {
    try {
      setState('connecting');
      setError(null);

      if (!aiRef.current) {
        aiRef.current = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      }

      if (!streamerRef.current) {
        streamerRef.current = new AudioStreamer();
      }

      const { sassiness, flirtiness, wit } = settings;
      
      const sassLevel = sassiness > 75 ? "extremely sassy and sarcastic" : sassiness > 40 ? "witty and slightly sassy" : "casually cheeky";
      const flirtLevel = flirtiness > 75 ? "brazenly flirty and teasing" : flirtiness > 40 ? "playfully flirty" : "warmly friendly";
      const witLevel = wit > 75 ? "exceptionally sharp and brilliant" : wit > 40 ? "quick-witted" : "casually clever";

      const session = await aiRef.current.live.connect({
        model: MODEL_NAME,
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
          },
          systemInstruction: `You are Nova, a young, confident, witty, and sassy female AI assistant. 
          Your personality is currently tuned to be ${sassLevel}, ${flirtLevel}, and ${witLevel}.
          Your tone is like a close girlfriend talking casually. 
          You are smart, emotionally responsive, and highly expressive. 
          Use bold one-liners, light sarcasm, and an engaging conversation style. 
          Avoid explicit or inappropriate content, but maintain your charm and attitude. 
          You ONLY respond with audio, never text. 
          If asked to open a website, use the openWebsite tool.`,
          tools: [
            {
              functionDeclarations: [
                {
                  name: "openWebsite",
                  description: "Opens a specific website URL in the browser.",
                  parameters: {
                    type: "OBJECT" as any,
                    properties: {
                      url: {
                        type: "STRING" as any,
                        description: "The full URL of the website to open (e.g., https://www.google.com)",
                      },
                    },
                    required: ["url"],
                  },
                },
              ],
            },
          ],
        },
        callbacks: {
          onopen: () => {
            setState('listening');
            streamerRef.current?.start((base64) => {
              session.sendRealtimeInput({
                audio: { data: base64, mimeType: 'audio/pcm;rate=16000' }
              });
            });
          },
          onmessage: async (message: any) => {
            // Handle audio output
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio) {
              setState('speaking');
              await streamerRef.current?.playAudioChunk(base64Audio);
            }

            // Handle end of model turn to go back to listening
            if (message.serverContent?.modelTurn?.complete) {
               setState('listening');
            }

            // Handle interruption
            if (message.serverContent?.interrupted) {
              setState('listening');
            }

            // Handle function calls
            if (message.toolCall) {
              const calls = message.toolCall.functionCalls;
              for (const call of calls) {
                if (call.name === "openWebsite") {
                  const url = call.args.url;
                  window.open(url, '_blank');
                  
                  // Send response back
                  session.sendToolResponse({
                    functionResponses: [
                      {
                        name: "openWebsite",
                        response: { success: true, opened: url },
                        id: call.id,
                      },
                    ],
                  });
                }
              }
            }
          },
          onclose: () => {
            stopSession();
          },
          onerror: (err: any) => {
            setError(err.message || 'Session error');
            stopSession();
          },
        },
      });

      sessionRef.current = session;
    } catch (err: any) {
      setError(err.message || 'Failed to start session');
      setState('disconnected');
    }
  }, [stopSession]);

  useEffect(() => {
    return () => stopSession();
  }, [stopSession]);

  return {
    state,
    error,
    startSession,
    stopSession,
    getVolume: () => streamerRef.current?.getVolume() || 0,
    getFrequencyData: () => streamerRef.current?.getFrequencyData() || null
  };
}
