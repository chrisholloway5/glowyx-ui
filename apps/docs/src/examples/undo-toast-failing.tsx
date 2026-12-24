"use client";

import { Button, useUndoable } from "glowyx-ui";
import { useRef, useState } from "react";

export default function UndoToastFailing() {
  const [members, setMembers] = useState(["Ines", "Tomás", "Wren"]);
  const tries = useRef(0);

  const { run, pending } = useUndoable<string>({
    apply: (name) => setMembers((all) => all.filter((other) => other !== name)),
    revert: (name) => setMembers((all) => [...all, name].sort()),
    // Stands in for your request. The server refuses every first try.
    commit: async () => {
      await new Promise((done) => setTimeout(done, 600));
      tries.current += 1;
      if (tries.current % 2) throw new Error("The server didn't answer.");
    },
    timeout: 3000,
  });

  return (
    <div className="flex min-h-20 flex-col items-center gap-3">
      <div className="flex flex-wrap justify-center gap-2">
        {members.map((name) => (
          <Button
            key={name}
            variant="outline"
            onClick={() => run(name, `${name} is no longer in the team`)}
          >
            Remove {name}
          </Button>
        ))}
      </div>
      <output className="text-muted-foreground text-sm">
        {pending.length > 0 ? "Not saved yet" : "All changes are saved"}
      </output>
    </div>
  );
}
