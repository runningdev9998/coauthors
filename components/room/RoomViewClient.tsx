'use client';

import { startTransition, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import RoomView from './RoomView';

interface RoomViewClientProps {
  roomId: string;
}

/**
 * Client wrapper for RoomView
 * Reads username from localStorage and handles redirect if not found
 */
export default function RoomViewClient({ roomId }: RoomViewClientProps) {
  const router = useRouter();
  // Start with null to ensure server and client render the same initial state
  const [username, setUsername] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  
  // Mark as mounted, check localStorage and verify room exists (only runs on client after mount)
  // This is necessary to prevent hydration mismatch and read from localStorage
  useEffect(() => {
    const storedUsername = localStorage.getItem('coauthors_username');
    const storedRoomId = localStorage.getItem('coauthors_roomId');

    if (!storedUsername || storedRoomId !== roomId) {
      // Username not found or roomId mismatch, redirect to join screen with roomId
      router.push(`/?roomId=${roomId}`);
      return;
    }

    // If roomId matches localStorage, user just joined - skip room existence check
    // The room will be created automatically when WebSocket connects in RoomView
    // Only check room existence if user navigated directly to URL (storedRoomId doesn't match)
    // Since we already checked above, if we reach here, storedRoomId === roomId, so skip check
    
    // User is valid, proceed (room will be created by WebSocket if new)
    // Use startTransition to avoid cascading renders
    startTransition(() => {
      setIsMounted(true);
      setUsername(storedUsername);
    });
  }, [roomId, router]);

  // Show loading state until mounted (prevents hydration mismatch)
  // Both server and client will render this initially
  if (!isMounted || !username) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return <RoomView roomId={roomId} username={username} />;
}

