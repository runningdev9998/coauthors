import { startTransition, useEffect, useState } from 'react';
import { checkRoomStatus, RoomStatus } from '@/utils/api';

/**
 * Custom hook for checking room status
 * @param roomId - The room ID to check (null/undefined to skip check)
 * @returns Room status with loading state
 */
export function useRoomStatus(roomId: string | null | undefined) {
  const [status, setStatus] = useState<{
    data: RoomStatus | null;
    loading: boolean;
    error: Error | null;
  }>({
    data: null,
    loading: false,
    error: null,
  });

  useEffect(() => {
    if (!roomId) {
      // Only reset if status was previously set (avoid unnecessary renders)
      startTransition(() => {
        setStatus({ data: null, loading: false, error: null });
      });
      return;
    }

    let cancelled = false;

    const checkStatus = async () => {
      startTransition(() => {
        setStatus({ data: null, loading: true, error: null });
      });
      
      try {
        const roomStatus = await checkRoomStatus(roomId);
        if (!cancelled) {
          startTransition(() => {
            setStatus({ data: roomStatus, loading: false, error: null });
          });
        }
      } catch (error) {
        if (!cancelled) {
          startTransition(() => {
            setStatus({
              data: null,
              loading: false,
              error: error instanceof Error ? error : new Error('Unknown error'),
            });
          });
        }
      }
    };

    checkStatus();

    return () => {
      cancelled = true;
    };
  }, [roomId]);

  return status;
}

