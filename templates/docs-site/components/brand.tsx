import { name } from "@/content/product";

/** A long name stands in two lines, as the strip has no room for more in one. */
const size =
  name.length > 16 ? "line-clamp-2 text-xl/none wrap-anywhere" : "truncate text-[1.75rem]/none";

/** The sign and the name, in the strip at the top. The browser's tab has the same sign, in app/icon.svg. */
export function Brand() {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <svg viewBox="0 0 24 24" className="size-7 shrink-0" fill="none" aria-hidden="true">
        <path
          d="M3 21c5 0 8-1 8-4s-5-3-5 0 4 4 9 4h6"
          className="stroke-2 stroke-primary"
          strokeLinecap="round"
        />
        <path
          d="M11 14l1.6-6.4L17.5 3 21 6.5l-4.6 4.9zM13.8 11.2l3.7-3.7"
          className="stroke-[1.75] stroke-foreground"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      <span className={`lettering py-1 ${size}`}>{name}</span>
    </span>
  );
}
