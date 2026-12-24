"use client";

import { type InputKind, useInputKind } from "glowyx-ui";
import { Keyboard, Mouse, Pen, Pointer } from "lucide-react";

const kinds: { kind: InputKind; name: string; icon: typeof Mouse; hint: string }[] = [
  {
    kind: "keyboard",
    name: "Keyboard",
    icon: Keyboard,
    hint: "Press the right arrow for the next photo.",
  },
  { kind: "mouse", name: "Mouse", icon: Mouse, hint: "Click a photo to see it large." },
  { kind: "pen", name: "Pen", icon: Pen, hint: "Draw on a photo to mark a place." },
  { kind: "touch", name: "Finger", icon: Pointer, hint: "Swipe for the next photo." },
];

export default function UseInputKindBasic() {
  const kind = useInputKind();

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-5 text-center">
      <ul className="flex gap-3">
        {kinds.map(({ kind: one, name, icon: Icon }) => {
          const inUse = one === kind;
          return (
            <li
              key={one}
              className={`grid size-14 place-items-center rounded-xl border transition-[color,border-color,box-shadow] motion-reduce:transition-none ${
                inUse
                  ? "border-primary text-primary shadow-[0_0_20px_color-mix(in_oklab,var(--primary)_45%,transparent)] forced-colors:border-[Highlight] forced-colors:text-[Highlight]"
                  : "border-border text-muted-foreground"
              }`}
            >
              <Icon role="img" aria-label={inUse ? `${name}, in use` : name} className="size-6" />
            </li>
          );
        })}
      </ul>
      <p className="min-h-12 text-balance">
        {kinds.find((one) => one.kind === kind)?.hint ?? "Use whatever you have at hand."}
      </p>
    </div>
  );
}
