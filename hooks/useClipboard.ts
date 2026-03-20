import { useEffect, useRef, useState } from 'react';
import { copyToClipboard } from '@/utils/clipboard';

/**
 * Custom hook for clipboard operations with feedback
 * @param feedbackDuration - Duration in milliseconds to show feedback (default: 2000)
 * @returns Object with copy function and feedback state
 */
export function useClipboard(feedbackDuration: number = 2000) {
  const [isCopied, setIsCopied] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const copy = async (text: string) => {
    try {
      await copyToClipboard(text);
      
      // Clear any existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      
      setIsCopied(true);
      timeoutRef.current = setTimeout(() => {
        setIsCopied(false);
        timeoutRef.current = null;
      }, feedbackDuration);
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
      throw error;
    }
  };

  return { copy, isCopied };
}

