"use client";

import { Toggle, ToggleGroup } from "glowyx-ui";
import { chipClass } from "./chosen";
import { Command } from "./command";
import { inManager, managers, setManager, useManager } from "./package-manager";
import { InlineCode } from "./prose";
import { useOpened } from "./tabs";

function ManagerChoice() {
  const manager = useManager();
  if (!useOpened()) return null;
  return (
    <ToggleGroup
      data-needs-script=""
      aria-label="Package manager"
      size="sm"
      value={[manager]}
      onValueChange={([next]) => {
        // Pressed again, the chosen one stays.
        const picked = managers.find((each) => each === next);
        if (picked) setManager(picked);
      }}
      className="flex-wrap gap-1 border-border border-b p-1.5"
    >
      {managers.map((each) => (
        <Toggle
          key={each}
          value={each}
          className={`${chipClass} h-7 rounded-md border border-transparent px-2.5 font-mono font-normal text-code data-pressed:bg-background data-pressed:hover:bg-background`}
        >
          {each}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

/**
 * A command of npm's in the words of the program that the visitor uses. They say so once, over the
 * first command of a tab, and it holds for the whole site.
 */
export function InstallCommand({
  command,
  what,
  choice = false,
}: {
  /** As npm has it: "npm install glowyx-ui". */
  command: string;
  /** Names it: "the npm command". */
  what: string;
  /** Has the choice over it. */
  choice?: boolean;
}) {
  const manager = useManager();
  const own = (
    <Command
      command={inManager(command, manager)}
      what={what.replace(/\bnpm\b/, manager)}
      {...(choice && { className: "rounded-none border-0" })}
    />
  );
  if (!choice) return own;
  return (
    <div className="min-w-0 overflow-clip rounded-lg border border-border bg-muted">
      <ManagerChoice />
      {own}
    </div>
  );
}

/** A command of npm's inside a sentence, in the words of the program that the visitor uses. */
export function CommandWords({ command }: { command: string }) {
  return <InlineCode>{inManager(command, useManager())}</InlineCode>;
}
