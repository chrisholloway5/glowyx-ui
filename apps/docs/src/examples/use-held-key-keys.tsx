"use client";

import { isApple, Kbd, useHeldKey, useHydrated } from "glowyx-ui";

export default function UseHeldKeyKeys() {
  // A server doesn't know the keyboard, so ⌘ appears once the page is awake.
  const apple = useHydrated() && isApple();

  return (
    <div className="flex flex-wrap justify-center gap-3">
      <Key name="shift">Shift</Key>
      <Key name="alt">{apple ? "Option" : "Alt"}</Key>
      <Key name="mod">{apple ? "⌘" : "Ctrl"}</Key>
      <Key name="g">G</Key>
    </div>
  );
}

function Key({ name, children }: { name: string; children: string }) {
  const held = useHeldKey(name);

  return (
    <Kbd
      className={`h-11 min-w-14 border-b-4 px-3 text-sm transition-[translate,border-color,box-shadow] duration-100 motion-reduce:transition-none ${
        held
          ? "translate-y-0.5 border-primary text-primary shadow-[0_0_16px_color-mix(in_oklab,var(--primary)_55%,transparent)] forced-colors:border-[Highlight]"
          : ""
      }`}
    >
      {children}
    </Kbd>
  );
}
