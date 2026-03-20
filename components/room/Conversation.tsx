'use client';

import { Fragment, useEffect, useRef } from 'react';
import { getApiUrl } from '@/utils/api';

interface Message {
  type: string;
  clientId?: string;
  username?: string;
  text?: string;
  isFinal?: boolean;
  user_name?: string;
  message?: string;
  actionId?: string;
  artifact?: any;
  error?: string;
  userName?: string;
}

interface Artifact {
  id: string;
  version?: number;
  [key: string]: any;
}

interface ConversationProps {
  messages: Message[];
  artifacts?: Map<string, Artifact>;
  /** Name we joined with on this device – messages with this name are orange (own), others gray */
  currentUsername?: string;
  /** Room creator doesn't see any "xyz entered the chat" messages */
  isRoomCreator?: boolean;
}

const MAX_CHARS_PER_BUBBLE = 440;

/** Split text into chunks of at most maxLen chars (prefer breaking at space). */
function splitIntoBubbles(text: string, maxLen: number): string[] {
  if (!text || text.length <= maxLen) return [text];
  const chunks: string[] = [];
  let remaining = text;
  while (remaining.length > 0) {
    if (remaining.length <= maxLen) {
      chunks.push(remaining);
      break;
    }
    const slice = remaining.slice(0, maxLen);
    const lastSpace = slice.lastIndexOf(' ');
    const cut = lastSpace > maxLen >> 1 ? lastSpace : maxLen;
    chunks.push(remaining.slice(0, cut).trim());
    remaining = remaining.slice(cut).trim();
  }
  return chunks.filter(Boolean);
}

/**
 * Conversation component
 * Displays transcription messages and system messages
 */
export default function Conversation({ messages, artifacts = new Map(), currentUsername, isRoomCreator }: ConversationProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const seenMessageKeys = useRef<Set<string>>(new Set());
  const lastMessageCount = useRef<number>(0);

  // "Active transcription" coloring:
  // - while someone is speaking, highlight the last non-final (streaming) transcription
  // - if nothing is streaming, no transcription is highlighted
  const activeTranscriptionIndex = (() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.type === 'transcription' && m.isFinal === false) return i;
    }
    return -1;
  })();

  const isActiveTranscription = (index: number) => index === activeTranscriptionIndex;

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    // Always show the latest message - smooth, natural scrolling
    const hasNewMessage = messages.length > lastMessageCount.current;
    lastMessageCount.current = messages.length;

    if (messagesEndRef.current && hasNewMessage) {
      let scrollContainer: HTMLElement | null = messagesEndRef.current.parentElement;
      
      // Traverse up to find the scrollable container
      while (scrollContainer) {
        const styles = window.getComputedStyle(scrollContainer);
        if (styles.overflowY === 'auto' || styles.overflowY === 'scroll') {
          break;
        }
        scrollContainer = scrollContainer.parentElement;
      }
      
      if (scrollContainer) {
        const container = scrollContainer;
        
        // Scroll to show the latest message - smooth, no jumping
        // The scroll-smooth CSS class handles the smoothness
        requestAnimationFrame(() => {
          container.scrollTop = container.scrollHeight;
        });
      }
    }
  }, [messages]);

  // Same speaker as previous message? (only for transcriptions – then we don't repeat the name)
  function isSameSpeakerAsPrevious(messages: Message[], index: number): boolean {
    if (index === 0) return false;
    const prev = messages[index - 1];
    const curr = messages[index];
    if (prev.type !== 'transcription' || curr.type !== 'transcription') return false;
    return (curr.clientId != null && curr.clientId === prev.clientId) || (curr.username === prev.username);
  }

  // TypewriterMessage component for streaming text (one bubble)
  function TypewriterMessage({
    message,
    index,
    showSpeakerName,
    bubbleIndex = 0,
  }: {
    message: Message;
    index: number;
    showSpeakerName: boolean;
    bubbleIndex?: number;
  }) {
    const username = message.username || 'Unknown';
    const text = message.text || '';
    const isFinal = message.isFinal ?? false;
    const isActive = isActiveTranscription(index);

    const messageKey = `${message.clientId}-${index}-${bubbleIndex}`;

    // Check if this is a new message (first time we see this key)
    const isNewMessage = !seenMessageKeys.current.has(messageKey);
    if (isNewMessage) {
      seenMessageKeys.current.add(messageKey);
    }

    // For streaming messages, just show text directly (no hook to avoid flickering)
    // For final messages, show full text immediately
    const displayedText = text;

    return (
      <div 
        key={messageKey}
        className={`mb-1 ${isNewMessage ? 'animate-[fadeIn_0.5s_ease-out_forwards]' : ''}`}
        style={isNewMessage ? { opacity: 0 } : {}}
      >
        {showSpeakerName && (
          <div className="mt-6 mb-1">
            <strong className="font-plus-jakarta-sans text-base font-semibold text-[#171717]">
              {username}
            </strong>
          </div>
        )}
        <div
          className={`${isActive ? 'conversation-bubble' : 'conversation-bubble-other'} inline-block px-4 py-2 transition-opacity duration-300 ease-in-out ${
            !isFinal ? 'opacity-70' : 'opacity-100'
          }`}
        >
          <p className="font-work-sans text-base font-normal leading-[22px] text-[#171717]">
            {displayedText}
          </p>
        </div>
      </div>
    );
  }

  const renderMessage = (message: Message, index: number) => {
    if (message.type === 'transcription') {
      const showSpeakerName = !isSameSpeakerAsPrevious(messages, index);
      const text = message.text || '';
      const chunks = splitIntoBubbles(text, MAX_CHARS_PER_BUBBLE);
      if (chunks.length <= 1) {
        return (
          <TypewriterMessage
            key={`${message.clientId}-${index}`}
            message={message}
            index={index}
            showSpeakerName={showSpeakerName}
          />
        );
      }
      return (
        <Fragment key={`${message.clientId}-${index}`}>
          {chunks.map((chunk, i) => (
            <TypewriterMessage
              key={`${message.clientId}-${index}-${i}`}
              message={{ ...message, text: chunk }}
              index={index}
              showSpeakerName={i === 0 ? showSpeakerName : false}
              bubbleIndex={i}
            />
          ))}
        </Fragment>
      );
    }

    // Action completed message with download button
    if (message.type === 'action-completed' && message.artifact) {
      const username = message.username || message.userName || 'System';
      const actionId = message.actionId || '';
      const artifact = message.artifact;
      const showSpeakerName =
        index === 0 ||
        messages[index - 1].type !== 'action-completed' ||
        (messages[index - 1].username ?? messages[index - 1].userName) !== username;

      const handleDownload = () => {
        const backendUrl = getApiUrl();
        window.open(`${backendUrl}/api/artifact/${artifact.id}`, '_blank');
      };

      return (
        <div key={index} className="mb-4">
          {showSpeakerName && (
            <div className="mb-1">
              <strong className="font-plus-jakarta-sans text-base font-semibold text-[#171717]">
                {username}
              </strong>
            </div>
          )}
          <div className="inline-block rounded-lg bg-green-100 px-4 py-2">
            <p className="font-plus-jakarta-sans text-base font-normal leading-[22px] text-[#171717] inline">
              {username} completed {actionId}
              {' '}
              <button
                onClick={handleDownload}
                className="ml-2 rounded bg-green-600 px-3 py-1 text-sm font-medium text-white transition-colors hover:bg-green-700 cursor-pointer"
              >
                Download
              </button>
            </p>
          </div>
        </div>
      );
    }

    // Action error message
    if (message.type === 'action-error') {
      const username = message.username || message.userName || 'System';
      const error = message.error || message.message || '';

      return (
        <div key={index} className="mb-4 text-center">
          <p className="font-plus-jakarta-sans text-sm font-normal text-red-500">
            {error}
          </p>
        </div>
      );
    }

    // System messages: "xy created the room" / "xy entered the chat"
    let text = (message.message || message.text || '').trim();
    if (message.type === 'system') {
      const isEntered = text.endsWith(' entered the chat');
      const isCreated = text.endsWith(' created the room');
      if (isEntered || isCreated) {
        const ownEntered = currentUsername ? `${currentUsername} entered the chat`.trim() : '';
        const ownCreated = currentUsername ? `${currentUsername} created the room`.trim() : '';
        if (ownEntered && text === ownEntered) return null;
        if (ownCreated && text === ownCreated) return null;
        if (isRoomCreator && isCreated) return null;
        // Only for non-creator: show the first join message as "created the room" (room creator's join)
        if (isEntered && !isRoomCreator) {
          const hasEarlier = messages.some((m, i) => i < index && m.type === 'system' && / (entered the chat|created the room)$/.test((m.message || m.text) || ''));
          if (!hasEarlier) text = text.replace(/ entered the chat$/, ' created the room');
        }
      }
    }

    return (
      <p key={index} className="conversation-system-msg">
        {text}
      </p>
    );
  };

  return (
    <div className={`space-y-4 pt-2 px-[18px] sm:px-24 pb-0 ${messages.length === 0 ? 'h-full' : 'min-h-full'}`}>
      {messages.length === 0 ? (
        <div className="flex h-full min-h-0 items-center justify-center text-center text-sm text-gray-500">
          <div>
            <p>No messages yet</p>
            <p className="mt-2 text-xs">Start speaking to see transcriptions</p>
          </div>
        </div>
      ) : (
        <>
          {messages.map((message, index) => renderMessage(message, index))}
          <div ref={messagesEndRef} />
        </>
      )}
    </div>
  );
}
