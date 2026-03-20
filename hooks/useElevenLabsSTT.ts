import { useEffect, useRef, useCallback } from 'react';
import { getApiUrl } from '@/utils/api';

interface ElevenLabsSTTConfig {
  ws: WebSocket | null;
  isConnected: boolean;
  localStream: MediaStream | null;
  onTranscript?: (text: string, isFinal: boolean) => void;
}

/**
 * Client-side STT using ElevenLabs Realtime Scribe
 * 
 * This hook:
 * 1. Fetches a JWT token from backend
 * 2. Connects to ElevenLabs WebSocket
 * 3. Processes audio from microphone
 * 4. Sends audio to ElevenLabs
 * 5. Receives transcriptions and forwards them to backend via WebSocket
 */
export function useElevenLabsSTT({
  ws,
  isConnected,
  localStream,
  onTranscript,
}: ElevenLabsSTTConfig) {
  const sttWsRef = useRef<WebSocket | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const tokenRef = useRef<string | null>(null);
  const tokenExpiryRef = useRef<number | null>(null);
  const isConnectingRef = useRef(false);

  /**
   * Fetch JWT token from backend
   */
  const fetchToken = useCallback(async (): Promise<string | null> => {
    try {
      const apiUrl = getApiUrl();
      const response = await fetch(`${apiUrl}/api/stt/token`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        console.error('❌ Failed to fetch STT token');
        return null;
      }

      const data = await response.json();
      const token = data.token || null;
      const expiresIn = data.expires_in || 900; // Default 15 minutes
      if (token) {
        console.log('✅ [ElevenLabs] Token received');
        // Store expiry time (refresh 1 minute before expiry)
        tokenExpiryRef.current = Date.now() + (expiresIn - 60) * 1000;
      }
      return token;
    } catch (error) {
      console.error('❌ Error fetching STT token');
      return null;
    }
  }, []);

  /**
   * Connect to ElevenLabs WebSocket
   */
  const connectToElevenLabs = useCallback(async (token: string) => {
    if (isConnectingRef.current || sttWsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    isConnectingRef.current = true;

    try {
      // Build WebSocket URL with token and configuration parameters
      // Using defaults that match the backend config
      const params = new URLSearchParams({
        token,
        model_id: 'scribe_v2_realtime',
        commit_strategy: 'vad',
        language_code: 'en',
        vad_silence_threshold_secs: '0.8',
        vad_threshold: '0.4',
        min_speech_duration_ms: '100',
        min_silence_duration_ms: '100',
      });
      
      const wsUrl = `wss://api.elevenlabs.io/v1/speech-to-text/realtime?${params.toString()}`;
      console.log('Connecting to ElevenLabs STT...');
      
      const sttWs = new WebSocket(wsUrl);
      sttWsRef.current = sttWs;

      sttWs.onopen = () => {
        console.log('✅ Connected to ElevenLabs STT');
        isConnectingRef.current = false;
        // Configuration is done via URL parameters, no need to send config message
      };

      sttWs.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          const messageType = data.message_type;

          if (messageType === 'session_started') {
            console.log('🎤 ElevenLabs STT session started:', data);
          } else if (messageType === 'partial_transcript') {
            const text = data.text?.trim();
            if (text && ws && ws.readyState === WebSocket.OPEN) {
              console.log('📝 [ElevenLabs] Partial transcript:', text);
              // Forward to backend
              ws.send(JSON.stringify({
                type: 'transcript',
                text,
                isFinal: false,
              }));
              onTranscript?.(text, false);
            }
          } else if (messageType === 'committed_transcript') {
            const text = data.text?.trim();
            if (text && ws && ws.readyState === WebSocket.OPEN) {
              console.log('✅ [ElevenLabs] Final transcript:', text);
              // Forward to backend
              ws.send(JSON.stringify({
                type: 'transcript',
                text,
                isFinal: true,
              }));
              onTranscript?.(text, true);
            }
          } else if (messageType === 'committed_transcript_with_timestamps') {
            const text = data.text?.trim();
            const timestamps = data.timestamps;
            if (text && ws && ws.readyState === WebSocket.OPEN) {
              console.log('✅ [ElevenLabs] Final transcript (with timestamps):', text, timestamps);
              // Forward to backend
              ws.send(JSON.stringify({
                type: 'transcript',
                text,
                isFinal: true,
                timestamps,
              }));
              onTranscript?.(text, true);
            }
          } else if (messageType === 'error' || messageType === 'auth_error' || messageType === 'input_error') {
            // Only log if there's actual error information
            const errorMessage = data.error || data.message || data.detail;
            if (errorMessage) {
              console.error('ElevenLabs STT error:', errorMessage, data);
            } else if (Object.keys(data).length > 1) {
              // Log if there's more than just the message_type
              console.warn('ElevenLabs STT message:', data);
            }
          }
        } catch (error) {
          console.error('Error parsing STT message:', error);
        }
      };

      sttWs.onerror = (error) => {
        console.error('ElevenLabs STT WebSocket error:', error);
        isConnectingRef.current = false;
      };

      sttWs.onclose = (event) => {
        console.log('ElevenLabs STT WebSocket closed', event.code, event.reason);
        sttWsRef.current = null;
        isConnectingRef.current = false;
        
        // If closed due to auth error or token expiry, try to reconnect
        if (event.code === 1008 || event.code === 4001) {
          console.log('🔄 Token may have expired, will reconnect...');
          // Token expired or auth error - will reconnect on next effect run
          tokenRef.current = null;
          tokenExpiryRef.current = null;
        }
      };
    } catch (error) {
      console.error('Error connecting to ElevenLabs:', error);
      isConnectingRef.current = false;
    }
  }, [ws, onTranscript]);

  /**
   * Set up audio streaming to ElevenLabs
   */
  const setupAudioStreaming = useCallback((stream: MediaStream, sttWebSocket: WebSocket) => {
    if (!stream || sttWebSocket.readyState !== WebSocket.OPEN) return;

    try {
      const audioContext = new AudioContext({ sampleRate: 16000 });
      audioContextRef.current = audioContext;
      const source = audioContext.createMediaStreamSource(stream);
      
      // Use ScriptProcessorNode for audio processing
      const processor = audioContext.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (event) => {
        // Check if STT WebSocket is available and open
        if (!sttWebSocket || sttWebSocket.readyState !== WebSocket.OPEN) return;

        const inputData = event.inputBuffer.getChannelData(0);
        
        // Convert Float32Array to Int16Array (PCM format)
        const pcmData = new Int16Array(inputData.length);
        for (let i = 0; i < inputData.length; i++) {
          const s = Math.max(-1, Math.min(1, inputData[i]));
          pcmData[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
        }

        // Convert to base64
        const base64Audio = btoa(
          String.fromCharCode.apply(null, Array.from(new Uint8Array(pcmData.buffer)))
        );

        // Send to ElevenLabs
        sttWebSocket.send(JSON.stringify({
          message_type: 'input_audio_chunk',
          audio_base_64: base64Audio,
          commit: false, // Let VAD handle commits
        }));
      };

      source.connect(processor);
      processor.connect(audioContext.destination);
    } catch (error) {
      console.error('Error setting up audio streaming to ElevenLabs:', error);
    }
  }, []);

  /**
   * Initialize STT connection and audio streaming
   */
  useEffect(() => {
    if (!isConnected || !ws || !localStream) {
      // Cleanup if conditions not met
      if (sttWsRef.current) {
        sttWsRef.current.close();
        sttWsRef.current = null;
      }
      return;
    }

    let mounted = true;

    const initializeSTT = async () => {
      // Check if token is still valid
      if (tokenRef.current && tokenExpiryRef.current && Date.now() < tokenExpiryRef.current) {
        // Token still valid, reuse it
        await connectToElevenLabs(tokenRef.current);
        return;
      }

      // Fetch new token
      const token = await fetchToken();
      if (!token || !mounted) return;

      tokenRef.current = token;

      // Connect to ElevenLabs
      await connectToElevenLabs(token);

      // Wait for connection to be established
      const checkConnection = setInterval(() => {
        if (sttWsRef.current?.readyState === WebSocket.OPEN && localStream) {
          clearInterval(checkConnection);
          setupAudioStreaming(localStream, sttWsRef.current);
        } else if (sttWsRef.current?.readyState === WebSocket.CLOSED) {
          clearInterval(checkConnection);
        }
      }, 100);

      // Cleanup interval after 10 seconds
      setTimeout(() => clearInterval(checkConnection), 10000);
    };

    initializeSTT();

    return () => {
      mounted = false;
      // Cleanup audio processing
      if (processorRef.current) {
        try {
          processorRef.current.disconnect();
        } catch {
          // Ignore errors during cleanup
        }
        processorRef.current = null;
      }
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(console.error);
        audioContextRef.current = null;
      }
      // Cleanup STT WebSocket
      if (sttWsRef.current) {
        sttWsRef.current.close();
        sttWsRef.current = null;
      }
    };
  }, [isConnected, ws, localStream, fetchToken, connectToElevenLabs, setupAudioStreaming]);
}
