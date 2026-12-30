import type { ReactNode } from "react";

// The caption on a small photo card, over a soft pine fade. One look for all.
// Small card, small type: a darker foot than SCRIM, and no top.
export function FadeWords({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className="tone-pine absolute inset-0 flex items-end bg-[linear-gradient(180deg,rgba(31,59,46,0)_35%,rgba(31,59,46,0.8)_72%,rgba(31,59,46,0.92)_100%)] p-2 text-[10px] text-fg leading-tight md:whitespace-nowrap md:p-2.5 md:text-[11px]">
      <span className={className}>{children}</span>
    </span>
  );
}
