"use client";

import { breakpoints, useBreakpoint } from "glowyx-ui";

const names = ["base", "sm", "md", "lg", "xl", "2xl"] as const;

export default function UseBreakpointBasic() {
  const reached = useBreakpoint();
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <p className="text-sm">
        This window has reached <strong className="font-semibold">{reached}</strong>.
      </p>
      <ol className="grid grid-cols-3 gap-2 text-sm sm:grid-cols-6">
        {names.map((name) => (
          <li
            key={name}
            aria-current={name === reached || undefined}
            className="rounded-md border border-border px-2 py-1.5 text-center text-muted-foreground aria-[current]:border-primary aria-[current]:bg-primary aria-[current]:text-primary-foreground forced-colors:aria-[current]:border-[Highlight]"
          >
            <span className="block font-medium">{name}</span>
            <span className="block text-xs tabular-nums">
              {name === "base" ? "0" : breakpoints[name]}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
