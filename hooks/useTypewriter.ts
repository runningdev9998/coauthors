import { useState, useEffect, useRef } from 'react';

/**
 * Simple streaming text hook
 * Displays text as it arrives from backend - no animation, just shows new words immediately
 * When backend sends updated text (e.g., "Hello" -> "Hello world"), it just shows the new text
 */
export function useTypewriter(text: string) {
  const [displayedText, setDisplayedText] = useState('');
  const previousTextRef = useRef<string>('');

  useEffect(() => {
    // If text is empty, reset
    if (!text) {
      setDisplayedText('');
      previousTextRef.current = '';
      return;
    }

    // If text is completely different or shorter (new message started), reset
    const previousText = previousTextRef.current;
    if (!previousText || text.length < previousText.length || !text.trim().startsWith(previousText.trim())) {
      // New message - just show it immediately
      setDisplayedText(text);
      previousTextRef.current = text;
    } else if (text !== previousText) {
      // Text updated (new words added) - show immediately, no animation
      setDisplayedText(text);
      previousTextRef.current = text;
    }
  }, [text]);

  return displayedText;
}
