'use client';

import { useEffect, useState } from 'react';
import { useClipboard } from '@/hooks/useClipboard';
import PrimaryButton from '@/components/common/PrimaryButton';

interface JoinFormProps {
  onJoin: (username: string, email?: string) => void;
  roomId?: string | null;
}

/**
 * Client-side join form: name input, primary button and Room ID box
 */
export default function JoinForm({ onJoin, roomId }: JoinFormProps) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const { copy, isCopied } = useClipboard();
  const [roomLink, setRoomLink] = useState(roomId ?? '');

  const trimmedName = username.trim();
  const trimmedEmail = email.trim();
  const emailRequired = !roomId;
  const hasEmail = !!trimmedEmail;
  const isEmailValid = !hasEmail || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);

  // Avoid hydration mismatch: render the same on server & first client render,
  // then upgrade the room link with window.location.origin after mount.
  useEffect(() => {
    if (!roomId) return;
    if (typeof window === 'undefined') return;
    setRoomLink(`${window.location.origin}/${roomId}`);
  }, [roomId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmedName) return;

    // If we're creating a new room (no roomId yet), email is mandatory and must be valid
    if (emailRequired) {
      if (!hasEmail || !isEmailValid) return;
    } else {
      // Joining existing room: email is optional, but if provided must be valid
      if (hasEmail && !isEmailValid) return;
    }

    onJoin(trimmedName, trimmedEmail || undefined);
  };

  const handleCopyRoomId = async () => {
    if (!roomId) return;
    await copy(roomLink || roomId);
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="flex w-full max-w-[380px] flex-col items-center space-y-3">
        {/* Name input */}
        <div className="flex h-[46px] w-full min-w-0 items-center rounded-full border border-gray-300 bg-white px-4 sm:px-6 shadow-[0px_2px_4px_-2px_#1717170F,0px_4px_8px_-2px_#1717171A]">
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Your name"
            className="join-input w-full bg-transparent text-base font-normal leading-[22px] tracking-normal text-[#171717] outline-none placeholder:text-[var(--Gray-60,#475569)]"
            autoFocus
          />
        </div>

        {/* Email input */}
        <div className="flex h-[46px] w-full min-w-0 items-center rounded-full border border-gray-300 bg-white px-4 sm:px-6 shadow-[0px_2px_4px_-2px_#1717170F,0px_4px_8px_-2px_#1717171A]">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your e-mail"
            className="join-input w-full bg-transparent text-base font-normal leading-[22px] tracking-normal text-[#171717] outline-none placeholder:text-[var(--Gray-60,#475569)]"
          />
        </div>

        {/* Primary Action Button */}
        <PrimaryButton
          type="submit"
          disabled={
            !trimmedName ||
            (emailRequired && (!hasEmail || !isEmailValid)) ||
            (!emailRequired && !isEmailValid)
          }
        >
          Join room
        </PrimaryButton>
      </form>

      {/* Room ID Box - below the button */}
      {roomId && (
        <div className="flex w-full max-w-[380px] min-w-0 items-center justify-center gap-[10px] rounded-[8px] bg-[var(--Webapp-Gray-Gray-5,#F8FAFC)] px-6 py-8">
          <div className="flex-1 text-center space-y-1">
            <p className="room-id-text text-center text-[16px] font-normal leading-[22px] tracking-[-0.112px] text-[var(--Webapp-Gray-Gray-40,#94A3B8)]">
              {isCopied ? 'Copied!' : 'Room ID'}
            </p>
            <p
              onClick={handleCopyRoomId}
              className="room-id-text break-all cursor-pointer text-center text-[16px] font-normal leading-[22px] tracking-[-0.112px] text-[var(--Webapp-Gray-Gray-40,#94A3B8)] hover:opacity-80"
              title={isCopied ? 'Copied!' : 'Click to copy'}
            >
              {roomLink || roomId}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
