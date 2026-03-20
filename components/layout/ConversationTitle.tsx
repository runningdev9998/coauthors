interface ConversationTitleProps {
  prefix: string;
}

/**
 * Shared title for join/leave conversation screens.
 * Renders "<prefix> conversation" with the same styling and italic "conversation".
 */
export default function ConversationTitle({ prefix }: ConversationTitleProps) {
  return (
    <h1 className="mb-2 font-work-sans text-center text-[36px] font-normal leading-[119%] tracking-[-1.8px] text-[var(--Webapp-Purple-Purple-80,#2C223B)]">
      {prefix}{' '}
      <span className="heading-h2-italic">
        conversation
      </span>
    </h1>
  );
}

