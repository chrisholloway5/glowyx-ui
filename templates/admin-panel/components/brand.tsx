import { site } from "@/content/site";

/** The sign alone: a spindle between two bearings. The same drawing is in app/icon.svg. */
export function Sign({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" className={className}>
      <path
        d="M12 2v3m0 14v3M8.5 5h7M8.5 19h7M10 5c0 4-3 4.5-3 7s3 3 3 7m4-14c0 4 3 4.5 3 7s-3 3-3 7M7.2 12h9.6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export const Brand = () => (
  <>
    <Sign className="size-6 shrink-0" />
    <span className="min-w-0 wrap-anywhere font-semibold leading-5 tracking-tight">
      {site.name}
    </span>
  </>
);
