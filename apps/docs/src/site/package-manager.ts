import { useSyncExternalStore } from "react";

/** The programs that people install packages with. The site's own words are npm's. */
export const managers = ["npm", "pnpm", "yarn", "bun"] as const;
export type Manager = (typeof managers)[number];

/** Where the browser keeps which one somebody uses. */
export const MANAGER_KEY = "glowyx-packages";

const adds = { pnpm: "pnpm add", yarn: "yarn add", bun: "bun add" } as const;
const runs = { pnpm: "pnpm dlx", yarn: "yarn dlx", bun: "bunx --bun" } as const;

/** Commands of npm's, a line each, as another program wants them: "npm install x" → "pnpm add x". */
export function inManager(command: string, manager: Manager): string {
  if (manager === "npm") return command;
  return (
    command
      // The others pass options on by themselves, and always take the newest.
      .replace(
        /^npm create ([\w-]+)@latest(.*?) -- /gm,
        (_, app: string, rest: string) => `${manager} create ${app}${rest} `,
      )
      .replace(/^npx create-/gm, `${manager} create `)
      .replace(/^npm install (?=\S)/gm, `${adds[manager]} `)
      .replace(/^npm run /gm, `${manager} run `)
      .replace(/^npx /gm, `${runs[manager]} `)
  );
}

const isManager = (text: string | null): text is Manager =>
  managers.some((manager) => manager === text);

// Where storage is blocked, the choice holds until the next page load.
let chosen: Manager | undefined;
const listeners = new Set<() => void>();

function read(): Manager {
  if (chosen) return chosen;
  let kept: string | null = null;
  try {
    kept = localStorage.getItem(MANAGER_KEY);
  } catch {}
  chosen = isManager(kept) ? kept : "npm";
  return chosen;
}

function forget({ key }: StorageEvent) {
  if (key !== MANAGER_KEY && key !== null) return;
  chosen = undefined;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) addEventListener("storage", forget);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) removeEventListener("storage", forget);
  };
}

/** The one that the visitor uses, on every page and in every tab. npm until they say otherwise. */
export const useManager = (): Manager => useSyncExternalStore(subscribe, read, () => "npm");

export function setManager(manager: Manager): void {
  chosen = manager;
  try {
    localStorage.setItem(MANAGER_KEY, manager);
  } catch {}
  for (const listener of listeners) listener();
}
