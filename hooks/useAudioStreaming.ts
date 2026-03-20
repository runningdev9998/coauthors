import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Microphone access - request once, both use it
 * 
 * What happens:
 * - Request microphone from browser
 * - Return the stream
 * - Both WebRTC and WebSocket audio streaming use this
 * 
 * @returns The microphone stream
 */
export function useLocalStream() {
  const localStreamRef = useRef<MediaStream | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    // Get microphone access
    navigator.mediaDevices
      .getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      })
      .then((stream) => {
        localStreamRef.current = stream;
        setLocalStream(stream);
      })
      .catch((error) => {
        console.error('Error accessing microphone:', error);
        console.warn('Microphone access denied or unavailable');
      });

    return () => {
      // Cleanup on unmount
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  return localStream;
}

/**
 * Send audio to backend via WebSocket
 * 
 * What happens:
 * - Receives microphone audio
 * - Processes it (Float32 → Int16 PCM conversion)
 * - Sends to backend via WebSocket
 * - Backend performs speech-to-text on it
 * 
 * Important: This is only for transcription!
 * Audio playback happens via WebRTC P2P.
 * 
 * @param ws - WebSocket connection
 * @param isConnected - Whether WebSocket is connected
 * @param localStream - Microphone stream (from useLocalStream)
 */
export function useAudioStreaming(
  ws: WebSocket | null,
  isConnected: boolean,
  localStream: MediaStream | null
) {
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);

  /**
   * Set up audio streaming to backend for speech-to-text
   * Sends audio chunks via WebSocket
   * Uses ScriptProcessorNode (deprecated but widely supported) as fallback
   * TODO: Migrate to AudioWorklet for better performance
   */
  const setupAudioStreaming = useCallback((stream: MediaStream, websocket: WebSocket) => {
    if (!stream) return;
    try {
      const audioContext = new AudioContext({ sampleRate: 16000 });
      audioContextRef.current = audioContext;
      const source = audioContext.createMediaStreamSource(stream);
      
      // Use ScriptProcessorNode as fallback (deprecated but widely supported)
      // AudioWorklet would be better but requires separate worklet file
      const processor = audioContext.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (event) => {
        // Check if WebSocket is available and open
        if (!websocket || websocket.readyState !== WebSocket.OPEN) return;

        const inputData = event.inputBuffer.getChannelData(0);
        // Convert Float32Array to Int16Array (PCM format)
        const pcmData = new Int16Array(inputData.length);
        for (let i = 0; i < inputData.length; i++) {
          const s = Math.max(-1, Math.min(1, inputData[i]));
          pcmData[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
        }

        // Send to backend via WebSocket
        websocket.send(
          JSON.stringify({
            type: 'audio-chunk',
            audioData: btoa(
              String.fromCharCode.apply(null, Array.from(new Uint8Array(pcmData.buffer)))
            ),
          })
        );
      };

      source.connect(processor);
      processor.connect(audioContext.destination);
    } catch (error) {
      console.error('Error setting up audio streaming:', error);
    }
  }, []);

  useEffect(() => {
    // Only set up audio streaming to backend if WebSocket is connected and we have a local stream
    if (!ws || ws.readyState !== WebSocket.OPEN || !localStream) return;

    setupAudioStreaming(localStream, ws);

    return () => {
      // Cleanup audio processing on unmount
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
      }
    };
  }, [ws, isConnected, localStream, setupAudioStreaming]);
}

