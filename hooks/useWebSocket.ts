import { useState, useEffect, useRef } from 'react';
import { getApiUrl } from '@/utils/api';

interface Client {
  id: string;
  username: string;
}

interface Message {
  type: string;
  clientId?: string;
  userId?: string;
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

/**
 * WebSocket hook for managing connection to backend
 * Handles connection, messages, and client list
 */
export function useWebSocket(roomId: string, username: string, userId: string) {
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [currentClientId, setCurrentClientId] = useState<string | null>(null);
  const [isRoomCreator, setIsRoomCreator] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [actionStates, setActionStates] = useState<Map<string, 'idle' | 'processing' | 'success' | 'error'>>(new Map());
  const [artifacts, setArtifacts] = useState<Map<string, Artifact>>(new Map());
  const wsRef = useRef<WebSocket | null>(null);
  const isRoomCreatorRef = useRef(false);

  useEffect(() => {
    if (!username || !userId) return;

    // Clean up any existing WebSocket connection first
    if (wsRef.current) {
      const oldSocket = wsRef.current;
      if (oldSocket.readyState === WebSocket.OPEN || oldSocket.readyState === WebSocket.CONNECTING) {
        oldSocket.close();
      }
      wsRef.current = null;
    }

    // Small delay to ensure previous connection is fully closed
    const connectTimeout = setTimeout(() => {
      // Connect to backend WebSocket (same host as page, port 3000)
      const backendUrl = getApiUrl();
      const protocol = backendUrl.startsWith('https') ? 'wss:' : 'ws:';
      const wsHost = backendUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
      const wsUrl = `${protocol}//${wsHost}/ws`;

      console.log('Connecting to WebSocket:', wsUrl);
      const socket = new WebSocket(wsUrl);
      
      // Store socket reference immediately
      wsRef.current = socket;
      setWs(socket);

      socket.onopen = () => {
        console.log('WebSocket connected');
        setIsConnected(true);
        // Send join message
        socket.send(
          JSON.stringify({
            type: 'join',
            roomId,
            username,
            userId,
          })
        );
      };

      socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        console.log('Received message:', data.type);

        switch (data.type) {
          case 'ping':
            // Respond to ping
            socket.send(JSON.stringify({ type: 'pong' }));
            break;

          case 'joined':
            if (data.clientId) setCurrentClientId(data.clientId);
            const creator = !!data.isRoomCreator;
            isRoomCreatorRef.current = creator;
            setIsRoomCreator(creator);
            setClients(data.clients || []);
            if (data.messageHistory) {
              const ownEntered = `${username} entered the chat`.trim();
              const ownCreated = `${username} created the room`.trim();
              const isCreator = !!data.isRoomCreator;
              setMessages(
                data.messageHistory
                  .filter((msg: { type?: string; message: string }) => {
                    if (msg.type !== 'system') return true;
                    const m = (msg.message || '').trim();
                    if (m === ownEntered || m === ownCreated) return false;
                    if (isCreator && m.endsWith(' created the room')) return false;
                    return true;
                  })
                  .map((msg: { type?: string; user_name?: string; message: string; user_id?: string }) =>
                    msg.type === 'system'
                      ? { type: 'system', message: (msg.message || '').trim(), userId: msg.user_id }
                      : {
                          type: 'transcription',
                          username: msg.user_name ?? 'Unknown',
                          text: msg.message,
                          isFinal: true,
                          userId: msg.user_id,
                        }
                  )
              );
            }
            break;

          case 'user-joined':
            setClients(data.clients || []);
            const joinMsg = (data.message || (data.username ? `${data.username} entered the chat` : '')).trim();
            if (joinMsg) {
              setMessages((prev) => {
                const already = prev.some(
                  (m) => m.type === 'system' && (m.message || '').trim() === joinMsg
                );
                if (already) return prev;
                return [...prev, { type: 'system', message: joinMsg }];
              });
            }
            break;

          case 'user-left':
            setClients(data.clients || []);
            break;

          case 'transcription':
            setMessages((prev) => {
              // If this is a final transcription, update the existing non-final one instead of adding a new message
              if (data.isFinal && data.clientId) {
                // Find the last non-final message from the same client
                // We search from the end to find the most recent one
                const lastNonFinalIndex = prev.findLastIndex(
                  (msg) =>
                    msg.type === 'transcription' &&
                    msg.clientId === data.clientId &&
                    msg.isFinal === false
                );

                if (lastNonFinalIndex !== -1) {
                  // Update the existing non-final message to final (keep previous text if final payload is empty)
                  const prevMsg = prev[lastNonFinalIndex];
                  const finalText = (data.text && String(data.text).trim()) ? data.text : (prevMsg.text || '');
                  const updated = [...prev];
                  updated[lastNonFinalIndex] = {
                    type: 'transcription',
                    clientId: data.clientId,
                    username: data.username,
                    text: finalText,
                    isFinal: true,
                  };
                  return updated;
                }
              }

              // For non-final transcriptions, check if we should update the last non-final from same client
              // This handles incremental updates to the same transcription
              if (!data.isFinal && data.clientId && data.text) {
                const lastNonFinalIndex = prev.findLastIndex(
                  (msg) =>
                    msg.type === 'transcription' &&
                    msg.clientId === data.clientId &&
                    msg.isFinal === false
                );

                if (lastNonFinalIndex !== -1) {
                  // Update the existing non-final message with new text
                  const updated = [...prev];
                  updated[lastNonFinalIndex] = {
                    type: 'transcription',
                    clientId: data.clientId,
                    username: data.username,
                    text: data.text,
                    isFinal: false,
                  };
                  return updated;
                }
              }

              // Otherwise, add as new message (skip adding if final with no text)
              if (data.isFinal && !(data.text && String(data.text).trim())) return prev;
              return [
                ...prev,
                {
                  type: 'transcription',
                  clientId: data.clientId,
                  username: data.username,
                  text: data.text || '',
                  isFinal: data.isFinal,
                },
              ];
            });
            break;

          case 'action-started':
            {
              const { actionId } = data;
              // Update button state to processing
              setActionStates((prev) => {
                const newMap = new Map(prev);
                newMap.set(actionId, 'processing');
                return newMap;
              });
              // No message needed - the button animation shows the state
            }
            break;

          case 'action-completed':
            {
              const { actionId, userName, artifact } = data;
              // Update button state to success, then back to idle after 1.5s
              setActionStates((prev) => {
                const newMap = new Map(prev);
                newMap.set(actionId, 'success');
                return newMap;
              });
              setTimeout(() => {
                setActionStates((prev) => {
                  const newMap = new Map(prev);
                  newMap.set(actionId, 'idle');
                  return newMap;
                });
              }, 1500);
              // Store artifact
              if (artifact) {
                setArtifacts((prev) => {
                  const newMap = new Map(prev);
                  newMap.set(actionId, artifact);
                  return newMap;
                });
              }
              // Add action message with artifact
              setMessages((prev) => [
                ...prev,
                {
                  type: 'action-completed',
                  actionId,
                  username: userName,
                  artifact,
                  message: `${userName} completed ${actionId}`,
                },
              ]);
            }
            break;

          case 'action-error':
            {
              const { actionId, userName, error } = data;
              // Update button state to error
              setActionStates((prev) => {
                const newMap = new Map(prev);
                // If "No new messages" error, keep disabled (error state)
                // Otherwise, reset to idle after 3s
                newMap.set(actionId, 'error');
                if (!error?.includes('No new messages')) {
                  setTimeout(() => {
                    setActionStates((prevState) => {
                      const newMapState = new Map(prevState);
                      newMapState.set(actionId, 'idle');
                      return newMapState;
                    });
                  }, 3000);
                }
                return newMap;
              });
              // Add error message
              setMessages((prev) => [
                ...prev,
                {
                  type: 'action-error',
                  actionId,
                  username: userName,
                  error,
                  message: `${userName ? userName + ': ' : ''}${error}`,
                },
              ]);
            }
            break;

          case 'offer':
          case 'answer':
          case 'ice-candidate':
            // WebRTC signaling messages are handled by useWebRTC hook directly
            break;

          default:
            console.log('Unknown message type:', data.type);
        }
      };

      socket.onerror = (error) => {
        // Only log error if socket is not already closed or closing
        // This prevents logging errors during normal cleanup
        if (socket.readyState !== WebSocket.CLOSED && socket.readyState !== WebSocket.CLOSING) {
          console.error('WebSocket error:', error);
          console.error('WebSocket URL was:', wsUrl);
          console.error('WebSocket readyState:', socket.readyState);
        }
        setIsConnected(false);
      };

      socket.onclose = (event) => {
        // Only log if it wasn't a clean close (code 1000) or if it was unexpected
        if (event.code !== 1000 && event.code !== 1001) {
          console.warn('WebSocket disconnected unexpectedly', {
            code: event.code,
            reason: event.reason,
            wasClean: event.wasClean,
          });
        } else {
          console.log('WebSocket disconnected cleanly');
        }
        setIsConnected(false);
      };
    }, 100); // 100ms delay

    return () => {
      clearTimeout(connectTimeout);
      // Cleanup: close the WebSocket connection
      if (wsRef.current) {
        const socket = wsRef.current;
        wsRef.current = null;
        if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
          if (socket.readyState === WebSocket.OPEN) {
            try {
              socket.send(JSON.stringify({ type: 'leave' }));
            } catch {
              // Ignore errors when sending leave message
            }
          }
          socket.close();
        }
        setIsConnected(false);
      }
    };
  }, [roomId, username, userId]);

  const sendMessage = (message: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  };

  return { ws, isConnected, currentClientId, isRoomCreator, clients, messages, sendMessage, actionStates, artifacts };
}
