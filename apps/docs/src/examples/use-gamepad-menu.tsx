"use client";

import { Button, useGamepad } from "glowyx-ui";
import { useRef, useState } from "react";

const films = ["The lighthouse", "Low tide", "A winter on Skye", "The last ferry"];

export default function UseGamepadMenu() {
  const list = useRef<HTMLUListElement>(null);
  const [film, setFilm] = useState("");

  const { pads } = useGamepad({
    onPress(button) {
      const buttons = Array.from(list.current?.querySelectorAll("button") ?? []);
      const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
      // Up and down move the real focus, and the lower button presses what has it. After a click
      // with the mouse the browser wouldn't show where it is.
      const visibly = { focusVisible: true } as FocusOptions;
      if (button === 12) buttons.at(Math.max(0, at - 1))?.focus(visibly);
      if (button === 13) buttons.at(Math.min(buttons.length - 1, at + 1))?.focus(visibly);
      if (button === 0) buttons[at]?.click();
    },
  });

  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <ul ref={list} aria-label="Films" className="flex flex-col gap-2">
        {films.map((name) => (
          <li key={name}>
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => setFilm(name)}
            >
              {name}
            </Button>
          </li>
        ))}
      </ul>
      <p role="status" className="min-h-5 text-sm">
        {film && `You have chosen ${film}.`}
      </p>
      <p className="text-muted-foreground text-sm">
        {pads.length
          ? "Move with up and down, choose with the lower button on the right."
          : "Press a button on your controller, or use the keyboard."}
      </p>
    </div>
  );
}
