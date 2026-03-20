'use client';

interface HeaderProps {
  content?: React.ReactNode;
  action?: React.ReactNode;
}

/**
 * Header component
 * Static header with BANTAE-UI label and customizable right content
 */
export default function Header({ content, action }: HeaderProps) {
  return (
    <div className="flex h-20 w-full items-center justify-between border-b border-gray-200 bg-white px-6 py-4">
      <div className="flex items-center gap-[16px]">
        <div className="h-3 w-3 rounded-full bg-[#22C55E]"></div>
        <div
          className="px-2 py-1 rounded-[1234px] text-[12px]"
          style={{ background: 'var(--Light-Radial)' }}
        >
          <span className="header-bantae-label text-center text-[12px] font-normal uppercase leading-[16px] text-[var(--Webapp-Purple-Purple-80,#2C223B)]">
            BANTAE-UI
          </span>
        </div>
        {content}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

