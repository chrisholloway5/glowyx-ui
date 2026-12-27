import { addressOf } from "@/content/site";
import type { DeskAct, DeskActs } from "./desk";

/** Asks the sample about itself: in the page, or on the server, wherever it is. */
export async function askDesk<Name extends DeskAct>(
  act: Name,
  input: Parameters<DeskActs[Name]>[0],
): Promise<ReturnType<DeskActs[Name]>> {
  if (process.env.NEXT_PUBLIC_WITHOUT_SERVER) {
    const [{ desk }, { callerInPage }] = await Promise.all([import("./desk"), import("./in-page")]);
    return structuredClone((await desk[act](input, callerInPage(null))).data);
  }
  const response = await fetch(addressOf(`/api/sample?act=${act}`), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`${act}: ${response.status}`);
  return (await response.json()).data;
}

const WORDS = "pretend";
let stage: Promise<void> | undefined;

async function set(words: string): Promise<void> {
  await askDesk("pretend", { words });
  const url = new URL(window.location.href);
  url.searchParams.delete(WORDS);
  // Else a reload would set it once more, over all that was done since.
  window.history.replaceState(window.history.state, "", url);
}

const listeners = new Set<() => void>();
/** Runs after each answer, as a mail may have gone out with it. */
export function onAsked(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Sets the stage that `?pretend=` in the address names, before the page asks for anything. */
export function staged(): Promise<void> {
  if (!stage) {
    const words = new URLSearchParams(window.location.search).get(WORDS);
    stage = words ? set(words) : Promise.resolve();
  }
  return stage;
}

/** Runs what asks the server, and tells the strip on top of the page that something may have come of it. */
export async function onStage<Answer>(run: () => Promise<Answer>): Promise<Answer> {
  await staged();
  try {
    return await run();
  } finally {
    for (const listener of listeners) listener();
  }
}
