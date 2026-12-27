"use client";

import { Button, useKeyframes } from "glowyx-ui";
import { type FormEvent, useId, useRef, useState } from "react";

const shake = [0, -8, 8, -5, 5, 0].map((x) => ({ transform: `translateX(${x}px)` }));

export default function UseKeyframesBasic() {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const { play } = useKeyframes(field, { duration: 400 });

  function check(event: FormEvent) {
    event.preventDefault();
    if (field.current?.value === "4821") {
      setMessage("The locker is open.");
      return;
    }
    setMessage("That isn't the code. It is 4821.");
    void play(shake);
  }

  return (
    <form onSubmit={check} className="flex w-full max-w-xs flex-col gap-2">
      <label htmlFor={id} className="font-medium text-sm">
        Code of the locker
      </label>
      <div className="flex gap-2">
        <input
          ref={field}
          id={id}
          inputMode="numeric"
          autoComplete="off"
          defaultValue="1234"
          className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm"
        />
        <Button type="submit">Open</Button>
      </div>
      {/* The shake alone says nothing to people who can't see it. */}
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {message}
      </p>
    </form>
  );
}
