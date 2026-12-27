// Where a photo was taken: a small map pin and the place name. Sits on the
// photo scrim and takes its size and colour from the parent.
export function PlacePin({ children }: { children: string }) {
  return (
    <span className="flex items-start gap-[0.3em]">
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="mt-[0.1em] size-[1.1em] shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 21.5c4.6-4.9 7-8.6 7-11.8a7 7 0 1 0-14 0c0 3.2 2.4 6.9 7 11.8z" />
        <circle cx="12" cy="9.7" r="2.5" />
      </svg>
      <span>{children}</span>
    </span>
  );
}
