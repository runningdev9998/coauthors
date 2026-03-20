import ConversationTitle from '@/components/layout/ConversationTitle';
import PrimaryButton from '@/components/common/PrimaryButton';

interface LeaveLayoutProps {
    participants: string | null;
    onRejoin: () => void;
  }
  
export default function LeaveLayout({ participants, onRejoin }: LeaveLayoutProps) {
  return (
    <div className="flex w-full max-w-2xl flex-col items-center space-y-6 min-w-0">
      <div className="text-center">
        <ConversationTitle prefix="Leaving the" />
        <p className="font-work-sans text-center text-sm sm:text-base font-normal leading-[22px] tracking-normal text-[var(--coauthors-Warm-Gray-Gray-40---B,#C6C4C9)]">
          There are still some people chatting, re-join if you want to continue.
        </p>
      </div>

      {participants && (
        <p className="font-plus-jakarta-sans text-base font-medium leading-[22px] tracking-[-0.7%] text-[#171717]">
          {participants}
        </p>
      )}

      <PrimaryButton type="button" onClick={onRejoin}>
        Re-join conversation
      </PrimaryButton>
    </div>
  );
}