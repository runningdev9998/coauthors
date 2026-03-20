'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useClipboard } from '@/hooks/useClipboard';
import { useLocalStream } from '@/hooks/useAudioStreaming';
import { useElevenLabsSTT } from '@/hooks/useElevenLabsSTT';
import { setLastParticipants } from '@/state/lastParticipantsStore';
import { useWebRTC } from '@/hooks/useWebRTC';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import CopyIcon from '@/components/icons/CopyIcon';
import CheckIcon from '@/components/icons/CheckIcon';
import Conversation from './Conversation';
import Controls from './Controls';
import RemoteAudio from './RemoteAudio';

interface RoomViewProps {
  roomId: string;
  username: string;
}

/**
 * Room view with audio streaming - ported from working 9bfb9a9 commit
 */
export default function RoomView({ roomId, username }: RoomViewProps) {
  const router = useRouter();

  const [userId, setUserId] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    let id = localStorage.getItem('audioChat_userId');
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem('audioChat_userId', id);
    }
    return id;
  });

  // Sync userId from localStorage after mount (fixes SSR / refresh: own color survives)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const id = localStorage.getItem('audioChat_userId');
    if (id && id !== userId) setUserId(id);
  }, [userId]);

  const { copy, isCopied } = useClipboard();

  // WebSocket connection (messages, transcription, signaling, clients)
  const { ws, isConnected, currentClientId, clients, messages, sendMessage, isRoomCreator, actionStates, artifacts } = useWebSocket(roomId, username, userId);

  // Microphone access
  const localStream = useLocalStream();

  const handleLeave = () => {
    // Tell server we left and close signaling
    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify({ type: 'leave' }));
      } catch {
        // ignore
      }
      try {
        ws.close();
      } catch {
        // ignore
      }
    }

    // Stop local microphone stream so next join re-requests it
    if (localStream) {
      localStream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
    }

    // Navigate back to home with leave state; participant list stored in in-memory store
    if (typeof window !== 'undefined') {
      // Exclude the user who is leaving from the displayed participant list
      const participantNames = clients
        .map((client) => client.username)
        .filter((name) => name && name !== username)
        .join(', ');
      if (participantNames) {
        setLastParticipants(roomId, participantNames);
      }
      router.push(`/?left=1&roomId=${roomId}`);
    } else {
      router.push('/');
    }
  };

  const handleCopyTranscript = async () => {
    const transcriptMessages = messages
      .filter((msg) => msg.type === 'transcription' && msg.isFinal && msg.text)
      .map((msg) => {
        const name = msg.username || 'Unknown';
        const text = msg.text || '';
        return `${name}: ${text}`;
      });
    if (transcriptMessages.length === 0) {
      await copy('');
      return;
    }
    await copy(transcriptMessages.join('\n'));
  };

  // Remote audio streams state
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map());

  // WebRTC P2P connections
  useWebRTC({
    ws,
    localStream,
    // Use backend-assigned client id (like myClientId in 9bfb9a9), not the persisted userId
    currentClientId: currentClientId ?? undefined,
    clients,
    onRemoteStream: (clientId, stream) => {
      console.log(`✅ P2P connection established: ${clientId}, received remote stream`);
      setRemoteStreams((prev) => {
        const next = new Map(prev);
        next.set(clientId, stream);
        return next;
      });
    },
  });

  // ElevenLabs STT - sends audio chunks to backend
  useElevenLabsSTT({
    ws,
    isConnected,
    localStream,
  });

  // Get participant names for header
  const participantNames = clients.map((client) => client.username).join(', ');

  return (
    <div className="flex h-full min-h-0 flex-col bg-gray-100 overflow-hidden">
      {/* Header */}
      <Header
        content={
          participantNames ? (
            <span className="font-plus-jakarta-sans text-base font-medium leading-[22px] tracking-[-0.7%] text-[#171717]">
              {participantNames}
            </span>
          ) : (
            <span className="font-plus-jakarta-sans text-base font-medium leading-[22px] tracking-[-0.7%] text-[#171717]">
              {username} in room {roomId}
            </span>
          )
        }
        action={
          <button
            onClick={handleCopyTranscript}
            className={`flex h-8 w-8 items-center justify-center rounded transition-colors cursor-pointer ${
              isCopied ? 'bg-green-100 text-green-600' : 'hover:bg-gray-100 text-gray-600'
            }`}
            title="Copy transcript"
          >
            {isCopied ? <CheckIcon className="h-5 w-5" /> : <CopyIcon className="h-5 w-5" />}
          </button>
        }
      />

      {/* Body: conversation */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden bg-white scroll-smooth">
        <Conversation messages={messages} artifacts={artifacts} currentUsername={username} isRoomCreator={isRoomCreator} />
      </div>

      {/* Footer: controls (leave, actions) */}
      <div className="flex-shrink-0 border-t border-gray-200 bg-white px-6 pt-6 pb-5">
        <Controls
          ws={ws}
          sendMessage={sendMessage}
          localStream={localStream}
          onLeave={handleLeave}
          actionStates={actionStates}
        />
      </div>

      {/* Global footer */}
      <div className="flex-shrink-0">
        <Footer
          onBugReportClick={() => sendMessage({ type: 'execute-action', actionId: 'bugreport' })}
          bugReportState={actionStates.get('bugreport')}
        />
      </div>

      {/* Remote audio elements - hidden, auto-play */}
      {Array.from(remoteStreams.entries()).map(([clientId, stream]) => (
        <RemoteAudio key={clientId} stream={stream} />
      ))}
    </div>
  );
}
