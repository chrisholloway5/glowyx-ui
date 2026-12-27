"use client";

import { Progress, useGamepad } from "glowyx-ui";

const share = (value: number) => Math.round((value + 1) * 50);

export default function UseGamepadBasic() {
  const { pads } = useGamepad();

  if (pads.length === 0) {
    return (
      <p className="max-w-sm text-muted-foreground text-sm">
        Connect a game controller and press one of its buttons. Until then the browser doesn't say
        that it is there.
      </p>
    );
  }

  return (
    <ul className="flex w-full max-w-md flex-col gap-4">
      {pads.map(({ index, id, buttons, axes }) => {
        const down = buttons.flatMap((isDown, button) => (isDown ? [button] : []));
        return (
          <li key={index} className="rounded-lg border border-border bg-card p-4">
            <p className="truncate font-medium text-sm">{id}</p>
            <p className="mb-3 text-muted-foreground text-sm">
              {down.length ? `Down: ${down.join(", ")}` : "No button is down"}
            </p>
            <div className="grid grid-cols-2 gap-3">
              {["Left, across", "Left, down", "Right, across", "Right, down"].map((name, axis) => (
                <Progress
                  key={name}
                  aria-label={name}
                  value={share(axes[axis] ?? 0)}
                  className="w-full"
                />
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
