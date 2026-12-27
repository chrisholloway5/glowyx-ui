import { cn } from "cn";

/** Between two courses: a hairline, a sprig of sloes, a hairline. */
export function Ornament({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center gap-4", className)}>
      <span className="h-px w-16 bg-border md:w-28" />
      <svg aria-hidden="true" viewBox="0 0 48 24" className="h-6 w-12 shrink-0" fill="none">
        <path
          d="M4 15c10-1 22-3 40-9M16 13c-1-4 1-7 5-9M27 11c2 3 5 4 9 4"
          strokeWidth="1.2"
          strokeLinecap="round"
          className="stroke-muted-foreground"
        />
        <circle cx="18" cy="18" r="4" className="fill-[#46588c] dark:fill-[#8297d6]" />
        <circle cx="28" cy="16.5" r="4" className="fill-[#46588c] dark:fill-[#8297d6]" />
        <path d="M21 4c4-3 8-2 9 0-3 3-7 3-9 0z" className="fill-[#6c7d4a] dark:fill-[#93a668]" />
      </svg>
      <span className="h-px w-16 bg-border md:w-28" />
    </div>
  );
}
