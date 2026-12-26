import { site } from "@/content/site";

/** The sign: a latch on its plate, and the name. app/icon.svg has the same for the browser's tab. */
export function Brand() {
  return (
    <span className="flex min-w-0 items-center gap-2.5 font-bold text-lg tracking-tight">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 shrink-0 text-primary">
        <path fill="currentColor" d="M3 2h9v20H3z" />
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          d="M12 9h7.5v5"
        />
        <circle cx="7.5" cy="9" r="2" fill="var(--brass)" />
      </svg>
      <span className="wrap-anywhere min-w-0">{site.name}</span>
    </span>
  );
}
