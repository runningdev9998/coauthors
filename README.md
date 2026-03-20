# Frontend - Next.js Voice Room

Simple, working Next.js frontend for the Voice Room application.

## Features

- **Join Screen**: Enter username and join a room
- **Room View**: See participants and conversation
- **WebSocket Connection**: Real-time communication with backend
- **Audio Support**: Microphone access for speech-to-text
- **Actions**: Transcribe, summarize, and other LLM actions

## Project Structure

```
frontend/
├── app/
│   └── page.tsx          # Main page (handles routing and state)
├── components/
│   ├── JoinScreen.tsx    # Join screen component
│   ├── RoomView.tsx      # Main room view
│   ├── ParticipantsList.tsx  # Participants sidebar
│   ├── Conversation.tsx  # Conversation messages
│   └── Controls.tsx      # Control buttons (mute, actions, leave)
└── hooks/
    └── useWebSocket.ts   # WebSocket connection hook
```

## Setup

1. Install dependencies:
```bash
cd frontend
npm install
```

2. Start development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:3001` (or next available port).

## Backend Connection

The frontend connects to the backend API running on `http://localhost:3000`:

- **API Endpoints**: Automatically proxied through Next.js (`/api/*` → `http://localhost:3000/api/*`)
- **WebSocket**: Connects to `ws://localhost:3000/ws` (or `wss://` in production)

## How It Works

1. **Join Flow**:
   - User enters username on join screen
   - Room ID is generated or taken from URL
   - User clicks "Join Room"

2. **Room Connection**:
   - WebSocket connection is established
   - Microphone access is requested
   - User joins the room via WebSocket message

3. **Real-time Updates**:
   - Participants list updates when users join/leave
   - Transcription messages appear in real-time
   - System messages show action status

4. **Actions**:
   - User clicks action button (Transcribe, Summarize, etc.)
   - Action is sent via WebSocket
   - Results appear as messages in conversation

## Components

### JoinScreen
Simple form to enter username and join a room. Shows room ID and allows copying room link.

### RoomView
Main room interface with:
- Header showing connection status and room ID
- Left sidebar with participants list
- Right panel with conversation messages
- Footer with controls

### useWebSocket Hook
Manages WebSocket connection:
- Connects to backend
- Handles join/leave messages
- Manages client list
- Processes transcription and action messages
- Auto-reconnects on disconnect

## Development

The code is intentionally simple and well-documented:
- Each component has a clear purpose
- TypeScript types are used throughout
- Comments explain key functionality
- Easy to extend and modify

## Production

For production deployment:
1. Build the app: `npm run build`
2. Start production server: `npm start`
3. Configure environment variables if needed
4. Ensure backend is accessible at configured URL
