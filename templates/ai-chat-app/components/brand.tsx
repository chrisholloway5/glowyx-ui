import { site } from "@/content/site";

/** Three cards with their tabs, one behind the other. The one of the browser's tab is app/icon.svg. */
export function Brand() {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-7 shrink-0">
        <path d="M4 7a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v2h13v8H4z" fill="var(--tab-3)" />
        <path d="M4 13h9V11a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2h5v9H4z" fill="var(--tab-1)" />
        <path
          d="M4 19h16v-2a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"
          fill="var(--primary)"
        />
      </svg>
      <span className="wrap-anywhere min-w-0 font-extrabold font-heading text-lg leading-tight tracking-tight">
        {site.name}
      </span>
    </span>
  );
}
