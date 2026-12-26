import { site } from "@/content/site";

/** What the tabs of one browser tell each other, so that all of them show the same. */
export type News =
  { kind: "changed" | "gone" | "stop"; id: string } | { kind: "files" } | { kind: "cleared" };

let channel: BroadcastChannel | undefined;

export function tell(news: News) {
  channel?.postMessage(news);
}

export function hear(listener: (news: News) => void) {
  if (typeof BroadcastChannel === "undefined") return;
  channel ??= new BroadcastChannel(site.keptAs);
  channel.addEventListener("message", ({ data }: MessageEvent<News>) => listener(data));
}

const nameOf = (id: string) => `answer ${id}`;

/** Does something in the name of a conversation, which only one tab can at a time. `false` when another one does. */
export async function alone(id: string, work: () => Promise<void>): Promise<boolean> {
  if (!navigator.locks) {
    await work();
    return true;
  }
  return navigator.locks.request(nameOf(id), { ifAvailable: true }, async (lock) => {
    if (lock) await work();
    return lock !== null;
  });
}

/** The same once the other tab has ended. It throws when the signal comes first. */
export async function aloneAfter(id: string, signal: AbortSignal, work: () => Promise<void>) {
  await navigator.locks.request(nameOf(id), { signal }, work);
}

/** Whether a tab, this or another one, is writing an answer in it. */
export async function isAnswering(id: string): Promise<boolean> {
  const { held = [] } = (await navigator.locks?.query()) ?? {};
  return held.some(({ name }) => name === nameOf(id));
}
