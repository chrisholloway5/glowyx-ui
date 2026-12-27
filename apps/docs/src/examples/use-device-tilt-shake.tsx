"use client";

import { Button, type DeviceTiltStatus, useDeviceTilt, useFocusHandover } from "glowyx-ui";
import { XIcon } from "lucide-react";
import { useRef, useState } from "react";

const all = ["Milk", "Eggs", "Bread", "Apples"];

const words: Record<DeviceTiltStatus, string> = {
  idle: "",
  asking: "Waiting for the sensor.",
  on: "Shake your phone to bring back the last one.",
  refused: "Your phone may not tell this page that it is shaken.",
  unavailable: "There is no sensor here, so use the button.",
};

export default function UseDeviceTiltShake() {
  const [gone, setGone] = useState<string[]>([]);
  const [said, setSaid] = useState("");
  const list = useRef<HTMLUListElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);

  const undo = () => {
    const last = gone.at(-1);
    if (last === undefined) return;
    setGone(gone.slice(0, -1));
    setSaid(`${last} is back.`);
  };
  const { status, start, stop } = useDeviceTilt({ onShake: undo });
  // The button of a row goes with its row, and the focus would fall to the page.
  useFocusHandover(list, gone.length, () => undoButton.current);

  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <ul ref={list} aria-label="Shopping" className="flex flex-col gap-2">
        {all
          .filter((name) => !gone.includes(name))
          .map((name) => (
            <li
              key={name}
              className="flex items-center justify-between rounded-lg border border-border bg-card py-1 ps-3 pe-1 text-sm"
            >
              {name}
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Take ${name} off`}
                onClick={() => {
                  setGone([...gone, name]);
                  setSaid(`${name} is off the list.`);
                }}
              >
                <XIcon />
              </Button>
            </li>
          ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button
          ref={undoButton}
          variant="outline"
          disabled={gone.length === 0}
          focusableWhenDisabled
          onClick={undo}
        >
          Undo
        </Button>
        <Button
          variant="ghost"
          disabled={status === "unavailable"}
          focusableWhenDisabled
          onClick={() => {
            setSaid("");
            if (status === "on") stop();
            else void start();
          }}
        >
          {status === "on" ? "No shaking" : "With a shake, too"}
        </Button>
      </div>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {said || words[status]}
      </p>
    </div>
  );
}
