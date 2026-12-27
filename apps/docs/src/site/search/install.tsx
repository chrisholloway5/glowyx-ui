import { isApple, Kbd, useCopy } from "glowyx-ui";
import { Check, Copy } from "lucide-react";
import { type KeyboardEvent, useEffect } from "react";
import { REGISTRY_URL } from "../../content/site";
import { inManager, useManager } from "../package-manager";
import type { Entry } from "./entries";

/** What brings the piece of a row into somebody's app. A drawing and a page have nothing of the kind, and a template is an app itself. */
export function commandFor(entry: Entry | undefined): string | undefined {
  if (entry?.kind !== "hit") return;
  const { folder, row } = entry.hit;
  if (folder === "icons" || folder === "pages" || folder === "templates") return;
  return `npx shadcn@latest add ${REGISTRY_URL}/${row[0]}.json`;
}

/** Whether something is marked, which Ctrl+C is for then. */
const hasMarked = ({ selectionStart, selectionEnd }: HTMLInputElement) =>
  selectionStart !== selectionEnd || getSelection()?.type === "Range";

export interface Install {
  /** In the words of the visitor's package manager. */
  command: string | undefined;
  status: "idle" | "copying" | "copied" | "failed";
  copy: () => void;
  /** Ctrl+C in the field, or ⌘C, unless something is marked. */
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
}

/** The install command of the row that the arrow keys are on: who knows what they want needn't open its page. */
export function useInstall(entry: Entry | undefined): Install {
  const manager = useManager();
  const { copy, status, reset } = useCopy();
  const own = commandFor(entry);
  const command = own && inManager(own, manager);
  // biome-ignore lint/correctness/useExhaustiveDependencies: what was copied belongs to its row
  useEffect(reset, [command]);
  const take = () => {
    if (command) void copy(command);
  };
  return {
    command,
    status,
    copy: take,
    onKeyDown(event) {
      const { altKey, shiftKey, ctrlKey, metaKey, key, currentTarget } = event;
      const pressed = isApple() ? metaKey && !ctrlKey : ctrlKey && !metaKey;
      if (key.toLowerCase() !== "c" || !pressed || altKey || shiftKey) return;
      if (!command || hasMarked(currentTarget)) return;
      event.preventDefault();
      take();
    },
  };
}

const said = {
  idle: "Copy install command",
  copying: "Copy install command",
  copied: "Copied",
  failed: "Couldn’t copy",
};

/**
 * The same for the mouse, under the picture of the piece. The field keeps the focus, and the keyboard
 * has Ctrl+C, so it is no stop for Tab.
 */
export function InstallButton({ install }: { install: Install }) {
  const { status, copy } = install;
  const Sign = status === "copied" ? Check : Copy;
  return (
    <button
      type="button"
      tabIndex={-1}
      onMouseDown={(event) => event.preventDefault()}
      onClick={copy}
      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-foreground text-sm hover:bg-muted"
    >
      <Sign className="size-4 text-muted-foreground" />
      {said[status]}
      <CopyKeys className="ms-auto" />
    </button>
  );
}

export function CopyKeys({ className }: { className?: string }) {
  return <Kbd {...(className && { className })}>{isApple() ? "⌘C" : "Ctrl C"}</Kbd>;
}
