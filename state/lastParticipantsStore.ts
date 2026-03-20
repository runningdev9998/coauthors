const roomParticipants = new Map<string, string>();

export function setLastParticipants(roomId: string, names: string) {
  roomParticipants.set(roomId, names);
}

export function getLastParticipants(roomId: string): string | null {
  return roomParticipants.get(roomId) ?? null;
}

