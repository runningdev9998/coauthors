'use client';

import { useEffect, useRef } from 'react';

interface RemoteAudioProps {
  stream: MediaStream;
}

/**
 * Simple remote audio component - ported from working 9bfb9a9 commit
 * Creates a hidden audio element and attaches the MediaStream to it
 */
export default function RemoteAudio({ stream }: RemoteAudioProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!audioRef.current) {
      const audio = document.createElement('audio');
      audio.autoplay = true;
      audioRef.current = audio;
      document.body.appendChild(audio);
    }

    const audio = audioRef.current;
    audio.srcObject = stream;

    // Try to play (handles browser autoplay policies)
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch((err) => {
        console.warn('Failed to autoplay remote audio:', err);
      });
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.srcObject = null;
        if (audioRef.current.parentNode) {
          audioRef.current.parentNode.removeChild(audioRef.current);
        }
        audioRef.current = null;
      }
    };
  }, [stream]);

  return null;
}
