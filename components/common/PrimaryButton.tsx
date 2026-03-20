'use client';

import type { ButtonHTMLAttributes, PropsWithChildren } from 'react';

type PrimaryButtonProps = PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement>>;

/**
 * Shared primary button used for "Join room" and "Re-join conversation".
 * Keeps typography, size and gradient consistent.
 */
export default function PrimaryButton({ children, className = '', ...props }: PrimaryButtonProps) {
  return (
    <button
      {...props}
      className={`primary-button h-[46px] w-full min-w-0 max-w-[380px] cursor-pointer rounded-full font-work-sans text-base font-medium leading-[22px] tracking-[-0.112px] text-[#171717] transition-opacity disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

