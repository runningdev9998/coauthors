'use client';

import { useState, useEffect } from 'react';
import MuteButton from './controls/buttons/MuteButton';
import LeaveButton from './controls/buttons/LeaveButton';
import ActionButton from './controls/buttons/ActionButton';
import { ACTIONS } from './controls/actionConfig';
import { useSpeakingDetection } from './controls/hooks/useSpeakingDetection';

interface ControlsProps {
  ws: WebSocket | null;
  sendMessage: (message: { type: string; actionId?: string }) => void;
  localStream: MediaStream | null;
  onLeave: () => void;
  actionStates?: Map<string, 'idle' | 'processing' | 'success' | 'error'>;
}

/**
 * Controls component
 * Handles mute/unmute, actions, and leave functionality
 */
export default function Controls({
  ws,
  sendMessage,
  localStream,
  onLeave,
  actionStates = new Map(),
}: ControlsProps) {
  const [isMuted, setIsMuted] = useState(false);
  const [localActionStates, setLocalActionStates] = useState<Map<string, 'idle' | 'processing' | 'success' | 'error'>>(new Map());
  const isSpeaking = useSpeakingDetection({ localStream, isMuted });

  // Sync local state with prop state
  useEffect(() => {
    setLocalActionStates(new Map(actionStates));
  }, [actionStates]);

  const toggleMute = () => {
    if (!localStream) return;

    const newMutedState = !isMuted;
    setIsMuted(newMutedState);
    localStream.getAudioTracks().forEach((track) => {
      track.enabled = !newMutedState;
    });
  };

  const handleAction = (actionId: string) => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;

    // Immediately set to processing state
    setLocalActionStates((prev) => {
      const newMap = new Map(prev);
      newMap.set(actionId, 'processing');
      return newMap;
    });

    sendMessage({
        type: 'execute-action',
        actionId,
    });
  };

  const getButtonClassName = (actionId: string) => {
    const state = localActionStates.get(actionId) || actionStates.get(actionId) || 'idle';
    // Mobile: compact buttons (smaller padding, font); Desktop: original sizing
    const baseClass =
      'room-action-button flex items-center gap-1 px-1.5 py-1 text-xs font-medium transition-opacity cursor-pointer sm:gap-1.5 sm:px-2 sm:py-1.5 sm:text-sm';
    
    switch (state) {
      case 'processing':
        return `${baseClass} opacity-90 animate-pulse`;
      case 'success':
        return `${baseClass} opacity-90`;
      case 'error':
        return `${baseClass} opacity-90`;
      default:
        return `${baseClass} hover:opacity-90`;
    }
  };

  const isButtonDisabled = (actionId: string) => {
    const state = localActionStates.get(actionId) || actionStates.get(actionId) || 'idle';
    return state === 'processing' || (state === 'error' && (localActionStates.get(actionId) === 'error' || actionStates.get(actionId) === 'error'));
  };

  const getActionState = (actionId: string) => {
    return localActionStates.get(actionId) || actionStates.get(actionId) || 'idle';
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Entire row centered in one block (no space-between) */}
      <div className="flex justify-center">
        <div className="flex items-center gap-4 sm:gap-12 flex-wrap justify-center">
          <MuteButton isMuted={isMuted} isSpeaking={isSpeaking} onToggle={toggleMute} />

          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            {ACTIONS.map((action, i) => (
              <span key={action.id} className="flex items-center">
                <ActionButton
                  label={action.label}
                  icon={action.icon}
                  onClick={() => handleAction(action.id)}
                  disabled={isButtonDisabled(action.id)}
                  className={getButtonClassName(action.id)}
                  isProcessing={getActionState(action.id) === 'processing'}
                />
                {i < ACTIONS.length - 1 ? (
                  <div className="room-control-separator hidden sm:block" aria-hidden />
                ) : null}
              </span>
            ))}
          </div>

          <LeaveButton onLeave={onLeave} />
        </div>
      </div>
    </div>
  );
}
