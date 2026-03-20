/**
 * Clipboard utility functions
 */

/**
 * Copy text to clipboard and return a promise
 * @param text - The text to copy
 * @returns Promise that resolves when copy is successful
 */
export async function copyToClipboard(text: string): Promise<void> {
  return navigator.clipboard.writeText(text);
}

/**
 * Copy room link to clipboard
 * @param roomId - The room ID to generate the link from
 * @returns Promise that resolves when copy is successful
 */
export async function copyRoomLink(roomId: string): Promise<void> {
  const roomLink = `${window.location.origin}/${roomId}`;
  return copyToClipboard(roomLink);
}

