'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { getLastParticipants } from '@/state/lastParticipantsStore';
import LeaveLayout from './LeaveLayout';
import JoinLayout from './JoinLayout';

/**
 * Join screen component (Client Component)
 * Eldönti, hogy join vagy leave layout jelenjen meg.
 * A közös header / footer / outer container itt van, a body-t JoinLayout / LeaveLayout adja.
 */
export default function JoinScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roomIdFromUrl = searchParams.get('roomId');
  const isLeaving = searchParams.get('left') === '1';
  const [participants, setParticipants] = useState<string | null>(null);

  useEffect(() => {
    if (!isLeaving) return;
    const roomId =
      roomIdFromUrl || (typeof window !== 'undefined' ? localStorage.getItem('coauthors_roomId') : null);
    if (!roomId) return;
    const names = getLastParticipants(roomId);
    if (names) setParticipants(names);
  }, [isLeaving, roomIdFromUrl]);

  const handleJoin = (username: string, email?: string) => {
    const roomId = roomIdFromUrl || generateRoomId();
    localStorage.setItem('coauthors_username', username);
    localStorage.setItem('coauthors_roomId', roomId);
    if (email) localStorage.setItem('coauthors_email', email);
    router.push(`/${roomId}`);
  };

  const handleRejoin = () => {
    const roomId = roomIdFromUrl || localStorage.getItem('coauthors_roomId');
    if (!roomId) return;
    router.push(`/${roomId}`);
  };

  function generateRoomId(): string {
    return (
      Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15)
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      {/* Header */}
      <Header content={<span className="header-content-label">Voice room</span>} />

      {/* Main Content - full height, form centered vertically and horizontally */}
      <div
        className={`flex flex-1 min-h-0 items-center justify-center px-3 py-4 ${
          isLeaving ? 'sm:px-2' : 'sm:px-4'
        }`}
      >
        {isLeaving ? (
          <LeaveLayout participants={participants} onRejoin={handleRejoin} />
        ) : (
          <JoinLayout roomIdFromUrl={roomIdFromUrl} onJoin={handleJoin} />
        )}
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
}