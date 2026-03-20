'use client';

import { use } from 'react';
import RoomViewClient from '@/components/room/RoomViewClient';

interface RoomPageProps {
  params: Promise<{
    roomId: string;
  }>;
}

/**
 * Room page component (Client Component)
 * Shows the room view after user has joined
 */
export default function RoomPage({ params }: RoomPageProps) {
  // Use React.use() to unwrap the params Promise in client component
  const { roomId } = use(params);

  if (!roomId) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="text-center">
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-white px-2.5 py-2.5 sm:px-4 sm:py-6 flex items-center justify-center">
      <div className="mx-auto w-full max-w-[974px] h-[calc(100vh-3rem)] flex flex-col rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="flex-1 min-h-0 flex flex-col">
          <RoomViewClient roomId={roomId} />
        </div>
      </div>
    </div>
  );
}
