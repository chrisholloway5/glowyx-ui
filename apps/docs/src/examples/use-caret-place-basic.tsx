"use client";

import { Popover, PopoverContent, Textarea, useCaretPlace } from "glowyx-ui";
import { type KeyboardEvent, useId, useRef, useState } from "react";

const commands = [
  { name: "date", text: "Tuesday, 14 May" },
  { name: "greeting", text: "Dear neighbours," },
  { name: "signature", text: "With kind regards, Ada" },
];

export default function UseCaretPlaceBasic() {
  const id = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const { getRect } = useCaretPlace(field);
  const [text, setText] = useState("");
  const [chosen, setChosen] = useState(0);
  const [isClosed, setIsClosed] = useState(false);
  // What is typed after the last slash: "/da" finds the date.
  const typed = /(?:^|\s)\/(\w*)$/.exec(text)?.[1];
  const found = typed === undefined ? [] : commands.filter(({ name }) => name.startsWith(typed));
  const slash = text.lastIndexOf("/");
  const isOpen = found.length > 0 && !isClosed;

  const insert = (command: (typeof commands)[number]) => {
    setText(`${text.slice(0, slash)}${command.text} `);
    field.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (!isOpen) return;
    const way = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    const command = found[chosen];
    if (way) setChosen((chosen + way + found.length) % found.length);
    else if (event.key === "Enter" && command) insert(command);
    else if (event.key === "Escape") setIsClosed(true);
    else return;
    event.preventDefault();
  };

  return (
    <div className="w-full max-w-sm">
      <Textarea
        ref={field}
        rows={4}
        aria-label="Letter"
        placeholder="Type / for a command"
        value={text}
        aria-controls={isOpen ? id : undefined}
        aria-activedescendant={isOpen ? `${id}-${chosen}` : undefined}
        onKeyDown={onKeyDown}
        onChange={(event) => {
          setText(event.target.value);
          setChosen(0);
          setIsClosed(false);
        }}
      />
      <Popover open={isOpen} onOpenChange={() => setIsClosed(true)}>
        <PopoverContent
          // At the slash, and not at the caret itself, or it would move with each letter.
          anchor={{ getBoundingClientRect: () => getRect(slash) ?? new DOMRect() }}
          align="start"
          size="auto"
          padding="none"
          initialFocus={false}
          finalFocus={false}
          aria-label="Commands"
        >
          <div id={id} role="listbox" aria-label="Commands" className="p-1">
            {found.map((command, index) => (
              // biome-ignore lint/a11y/useKeyWithClickEvents: the keys are those of the field.
              <div
                key={command.name}
                id={`${id}-${index}`}
                role="option"
                tabIndex={-1}
                aria-selected={index === chosen}
                onPointerMove={() => setChosen(index)}
                onClick={() => insert(command)}
                className="cursor-pointer rounded-md px-3 py-1.5 text-sm aria-selected:bg-accent aria-selected:text-accent-foreground"
              >
                /{command.name}
              </div>
            ))}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
