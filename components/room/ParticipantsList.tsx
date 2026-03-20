'use client';

interface Client {
  id: string;
  username: string;
}

interface ParticipantsListProps {
  clients: Client[];
}

/**
 * Participants list component
 * Displays all users currently in the room
 */
export default function ParticipantsList({ clients }: ParticipantsListProps) {
  if (clients.length === 0) {
    return (
      <div className="text-center text-sm text-gray-500">
        No participants yet
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {clients.map((client) => (
        <div
          key={client.id}
          className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-3"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 text-sm font-semibold text-white">
            {client.username.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <div className="text-sm font-medium text-gray-900">
              {client.username}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

