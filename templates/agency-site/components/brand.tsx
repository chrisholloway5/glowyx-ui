import { name } from "@/content/office";

/** The mark: three steps and the post at which they turn. */
export function Mark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={className}>
      <path d="M0 0h28v28H0z" fill="var(--lime)" />
      <path d="M5 23V18h5v-5h5V8h5V4h4v19z" fill="oklch(0.2 0.016 116)" />
    </svg>
  );
}

/** The mark and the name, which is the one that is read out. */
export function Brand() {
  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <Mark className="size-7 shrink-0" />
      <span className="wrap-anywhere min-w-0 font-bold text-lg/5 tracking-[-0.03em]" translate="no">
        {name}
      </span>
    </span>
  );
}
