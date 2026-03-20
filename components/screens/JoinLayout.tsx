
import ConversationTitle from '@/components/layout/ConversationTitle';
import JoinForm from './JoinForm';

interface JoinLayoutProps {
    roomIdFromUrl: string | null;
    onJoin: (username: string, email?: string) => void;
  }
  
export default function JoinLayout({ roomIdFromUrl, onJoin }: JoinLayoutProps) {
  return (
    <div className="flex w-full max-w-md flex-col items-center space-y-6 min-w-0">
      <div className="text-center">
        <ConversationTitle prefix="Join the" />
        <p className="font-work-sans text-center text-base font-normal leading-[22px] tracking-normal text-[var(--coauthors-Warm-Gray-Gray-40---B,#C6C4C9)]">
          Enter your name to start
        </p>
      </div>

      <JoinForm onJoin={onJoin} roomId={roomIdFromUrl} />
    </div>
  );
}