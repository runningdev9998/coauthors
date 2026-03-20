'use client';

import { useEffect, useState } from 'react';

interface UseSpeakingDetectionParams {
  localStream: MediaStream | null;
  isMuted: boolean;
}

/**
 * Detects whether the local microphone is actively receiving speech.
 * Uses RMS-based voice activity detection from an AnalyserNode.
 */
export function useSpeakingDetection({ localStream, isMuted }: UseSpeakingDetectionParams) {
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    if (!localStream || isMuted) {
      setIsSpeaking(false);
      return;
    }

    const track = localStream.getAudioTracks()[0];
    if (!track || !track.enabled) {
      setIsSpeaking(false);
      return;
    }

    let rafId = 0;
    let lastVoiceAt = 0;
    const startThreshold = 0.024;
    const stopAfterMs = 140;

    const audioContext = new AudioContext();
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.65;

    const source = audioContext.createMediaStreamSource(localStream);
    source.connect(analyser);

    const data = new Uint8Array(analyser.fftSize);

    const detect = () => {
      analyser.getByteTimeDomainData(data);

      let sumSquares = 0;
      for (let i = 0; i < data.length; i += 1) {
        const centered = (data[i] - 128) / 128;
        sumSquares += centered * centered;
      }
      const rms = Math.sqrt(sumSquares / data.length);
      const now = performance.now();

      if (rms > startThreshold) {
        lastVoiceAt = now;
        setIsSpeaking(true);
      } else if (now - lastVoiceAt > stopAfterMs) {
        setIsSpeaking(false);
      }

      rafId = requestAnimationFrame(detect);
    };

    rafId = requestAnimationFrame(detect);

    return () => {
      cancelAnimationFrame(rafId);
      try {
        source.disconnect();
      } catch {
        // ignore
      }
      try {
        analyser.disconnect();
      } catch {
        // ignore
      }
      void audioContext.close();
      setIsSpeaking(false);
    };
  }, [localStream, isMuted]);

  return isSpeaking;
}

