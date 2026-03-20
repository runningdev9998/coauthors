import { useRef, useCallback, useEffect } from 'react';

interface WebRTCConfig {
  ws: WebSocket | null;
  localStream: MediaStream | null;
  currentClientId?: string;
  clients?: Array<{ id: string; username: string }>;
  onRemoteStream?: (clientId: string, stream: MediaStream) => void;
}

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

/**
 * Simple WebRTC hook - ported from working 9bfb9a9 commit
 * Only handles audio streaming between peers
 */
export function useWebRTC({
  ws,
  localStream,
  currentClientId,
  clients = [],
  onRemoteStream,
}: WebRTCConfig) {
  const peerConnectionsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const pendingIceCandidatesRef = useRef<Map<string, RTCIceCandidate[]>>(new Map());
  const audioElementsRef = useRef<Map<string, HTMLAudioElement>>(new Map());

  // Create peer connection - exactly as in working version
  const createPeerConnection = useCallback(
    async (remoteClientId: string, createOffer = false): Promise<RTCPeerConnection | null> => {
      if (!ws || !localStream) {
        // WebRTC not ready yet (either signaling socket or mic stream missing).
        // This is expected during initial setup – just skip for now.
        return null;
      }

      // If we already have a peer connection for this client, just reuse it.
      const existingPc = peerConnectionsRef.current.get(remoteClientId);
      if (existingPc) {
        console.log(`Reusing existing peer connection with ${remoteClientId}`);

        // IMPORTANT: never create a new offer on an existing connection.
        // This avoids the race where we already processed a remote offer
        // (signalingState = 'have-remote-offer'), then try to set a local
        // offer on the same PC => InvalidStateError.
        if (createOffer) {
          console.log(
            `Skipping offer creation for ${remoteClientId} because a peer connection already exists (signalingState=${existingPc.signalingState})`
          );
        }
        return existingPc;
      }

      console.log(`Creating peer connection with ${remoteClientId}`);

      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      peerConnectionsRef.current.set(remoteClientId, pc);

      // Add local tracks
      const tracks = localStream.getTracks();
      console.log(`Adding ${tracks.length} local tracks to peer connection for ${remoteClientId}`);
      tracks.forEach((track) => {
        pc.addTrack(track, localStream);
        console.log(`Added track: ${track.kind}, enabled: ${track.enabled}, id: ${track.id}`);
      });

      // Handle remote track
      pc.ontrack = (event) => {
        console.log(`Received remote track from ${remoteClientId}`);
        if (event.streams[0] && onRemoteStream) {
          handleRemoteStream(remoteClientId, event.streams[0]);
        }
      };

      // Send ICE candidates
      pc.onicecandidate = (event) => {
        if (event.candidate && ws.readyState === WebSocket.OPEN) {
          ws.send(
            JSON.stringify({
              type: 'ice-candidate',
              targetId: remoteClientId,
              candidate: event.candidate,
            })
          );
        }
      };

      // Create offer if needed
      if (createOffer) {
        try {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({
                type: 'offer',
                targetId: remoteClientId,
                offer: pc.localDescription,
              })
            );
          }
        } catch (error: any) {
          // InvalidStateError here just means we lost a race with a remote offer.
          // The connection will be handled via the answer path instead, so we can
          // safely ignore this specific error to avoid scary logs.
          if (error?.name === 'InvalidStateError') {
            console.warn(
              `Ignoring InvalidStateError while creating/sending offer to ${remoteClientId} – likely concurrent remote offer`
            );
          } else {
            console.error(`Error creating/sending offer to ${remoteClientId}:`, error);
          }
        }
      }

      return pc;
    },
    [ws, localStream, onRemoteStream]
  );

  // Handle remote stream - exactly as in working version
  const handleRemoteStream = useCallback(
    (clientId: string, stream: MediaStream) => {
      let audio = audioElementsRef.current.get(clientId);
      if (!audio) {
        audio = new Audio();
        audio.autoplay = true;
        audioElementsRef.current.set(clientId, audio);
        document.body.appendChild(audio);
      }
      audio.srcObject = stream;

      if (onRemoteStream) {
        onRemoteStream(clientId, stream);
      }
    },
    [onRemoteStream]
  );

  // Handle offer
  const handleOffer = useCallback(
    async (data: { fromId: string; offer: RTCSessionDescriptionInit }) => {
      const { fromId, offer } = data;
      console.log(`Received offer from ${fromId}`);

      const pc = await createPeerConnection(fromId, false);
      if (!pc) return;

      await pc.setRemoteDescription(offer);

      // Flush buffered ICE candidates
      const buffered = pendingIceCandidatesRef.current.get(fromId);
      if (buffered && buffered.length > 0) {
        console.log(`Flushing ${buffered.length} buffered ICE candidates for ${fromId}`);
        for (const candidate of buffered) {
          try {
            await pc.addIceCandidate(candidate);
          } catch (error) {
            console.error(`Error adding buffered ICE candidate:`, error);
          }
        }
        pendingIceCandidatesRef.current.delete(fromId);
      }

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: 'answer',
            targetId: fromId,
            answer: pc.localDescription,
          })
        );
      }
    },
    [createPeerConnection, ws]
  );

  // Handle answer
  const handleAnswer = useCallback(
    async (data: { fromId: string; answer: RTCSessionDescriptionInit }) => {
      const { fromId, answer } = data;
      console.log(`Received answer from ${fromId}`);

      const pc = peerConnectionsRef.current.get(fromId);
      if (!pc) {
        console.warn(`Received answer from ${fromId} but no peer connection exists`);
        return;
      }

      // Answer csak akkor állítható be, ha már küldtünk offer-t:
      // signalingState-nek 'have-local-offer'-nek kell lennie.
      if (pc.signalingState !== 'have-local-offer') {
        console.warn(
          `Skipping setRemoteDescription(answer) from ${fromId} – signalingState=${pc.signalingState}, expected have-local-offer`
        );
        return;
      }

      // Ha már van remoteDescription, ne állítsuk be még egyszer
      if (pc.remoteDescription) {
        console.warn(`Skipping answer from ${fromId} – remoteDescription already set`);
        return;
      }

      await pc.setRemoteDescription(answer);

      // Flush buffered ICE candidates
      const buffered = pendingIceCandidatesRef.current.get(fromId);
      if (buffered && buffered.length > 0) {
        console.log(`Flushing ${buffered.length} buffered ICE candidates for ${fromId}`);
        for (const candidate of buffered) {
          try {
            await pc.addIceCandidate(candidate);
          } catch (error) {
            console.error(`Error adding buffered ICE candidate:`, error);
          }
        }
        pendingIceCandidatesRef.current.delete(fromId);
      }
    },
    []
  );

  // Handle ICE candidate
  const handleIceCandidate = useCallback(
    async (data: { fromId: string; candidate: RTCIceCandidateInit }) => {
      const { fromId, candidate } = data;
      const pc = peerConnectionsRef.current.get(fromId);

      if (pc && pc.remoteDescription) {
        try {
          await pc.addIceCandidate(candidate);
          console.log(`Added ICE candidate from ${fromId}`);
        } catch (error) {
          console.error(`Error adding ICE candidate from ${fromId}:`, error);
        }
      } else {
        // Buffer candidate until remote description is set
        console.log(`Buffering ICE candidate from ${fromId} (peer connection not ready)`);
        if (!pendingIceCandidatesRef.current.has(fromId)) {
          pendingIceCandidatesRef.current.set(fromId, []);
        }
        pendingIceCandidatesRef.current.get(fromId)!.push(candidate as RTCIceCandidate);
      }
    },
    []
  );

  // Handle WebSocket messages for WebRTC signaling
  useEffect(() => {
    if (!ws) return;

    const handleMessage = async (event: MessageEvent) => {
      const data = JSON.parse(event.data);

      if (data.type === 'offer') {
        await handleOffer({ fromId: data.fromId || data.clientId, offer: data.offer });
      } else if (data.type === 'answer') {
        await handleAnswer({ fromId: data.fromId || data.clientId, answer: data.answer });
      } else if (data.type === 'ice-candidate') {
        await handleIceCandidate({ fromId: data.fromId || data.clientId, candidate: data.candidate });
      }
    };

    ws.addEventListener('message', handleMessage);

    return () => {
      ws.removeEventListener('message', handleMessage);
    };
  }, [ws, handleOffer, handleAnswer, handleIceCandidate]);

  // Create peer connections for existing clients (on 'joined' event)
  useEffect(() => {
    if (!ws || !currentClientId || !localStream) return;

    clients.forEach((client) => {
      if (client.id === currentClientId) return;
      if (peerConnectionsRef.current.has(client.id)) return;

      console.log(`Creating peer connection for existing client: ${client.username} (${client.id})`);
      createPeerConnection(client.id, true).catch((error) => {
        console.error(`Failed to create peer connection for ${client.id}:`, error);
      });
    });
  }, [ws, currentClientId, clients, localStream, createPeerConnection]);

  // Handle user-joined event
  useEffect(() => {
    if (!ws || !currentClientId || !localStream) return;

    const handleMessage = async (event: MessageEvent) => {
      const data = JSON.parse(event.data);
      if (data.type === 'user-joined' && data.clientId && data.clientId !== currentClientId) {
        if (!peerConnectionsRef.current.has(data.clientId)) {
          console.log(`Creating peer connection for newly joined user: ${data.username} (${data.clientId})`);
          await createPeerConnection(data.clientId, true);
        }
      }
    };

    ws.addEventListener('message', handleMessage);
    return () => {
      ws.removeEventListener('message', handleMessage);
    };
  }, [ws, currentClientId, localStream, createPeerConnection]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      peerConnectionsRef.current.forEach((pc) => {
        try {
          pc.close();
        } catch {
          // Ignore errors
        }
      });
      peerConnectionsRef.current.clear();
      audioElementsRef.current.forEach((audio) => {
        try {
          audio.srcObject = null;
          if (audio.parentNode) {
            audio.parentNode.removeChild(audio);
          }
        } catch {
          // Ignore errors
        }
      });
      audioElementsRef.current.clear();
    };
  }, []);
}
