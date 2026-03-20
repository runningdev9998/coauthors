/**
 * API utility functions for backend communication
 */

/**
 * API base URL: use NEXT_PUBLIC_BACKEND_URL if set, otherwise default to localhost:3000
 */
export function getApiUrl(): string {
  return process.env.NEXT_PUBLIC_BACKEND_URL || 'https://localhost:3000';
}

/**
 * Get the API host URL (hostname:port)
 */
export function getApiHost(): string {
  const apiUrl = getApiUrl();
  try {
    const url = new URL(apiUrl);
    return url.host;
  } catch {
    return 'localhost:3000';
  }
}

/**
 * Room status response from API
 */
export interface RoomStatus {
  exists: boolean;
  clientCount?: number;
  lastActivity?: string;
}

/**
 * Check if a room exists
 * @param roomId - The room ID to check
 * @returns Promise that resolves with room status
 */
export async function checkRoomStatus(roomId: string): Promise<RoomStatus> {
  const apiUrl = getApiUrl();
  const response = await fetch(`${apiUrl}/api/room/${roomId}`);
  
  if (!response.ok) {
    return { exists: false };
  }
  
  const data = await response.json();
  return {
    exists: data.exists ?? false,
    clientCount: data.clientCount,
    lastActivity: data.lastActivity,
  };
}

