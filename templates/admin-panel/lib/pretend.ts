import { site } from "@/content/site";
import type { Person, Role } from "./types";

/**
 * How the pretend server behaves, so that every state of the panel can be seen: with the menu "Sample" at the
 * foot of the sidebar, or with an address that ends in `?pretend=slow,fails,nothing,packing`. It goes when
 * lib/server.ts asks a server of yours.
 */
export interface Pretending {
  slow: boolean;
  answers: "all" | "fails" | "nothing";
  role: Role;
}

const at = new URL(site.url).hostname;

export const people: Readonly<Record<Role, Person>> = {
  owner: { name: site.owner, email: `maren@${at}`, role: "owner" },
  packing: { name: "Joss Aderemi", email: `joss@${at}`, role: "packing" },
  reader: { name: "Tilda Oakhurst", email: `tilda@${at}`, role: "reader" },
};

export const usual: Pretending = { slow: false, answers: "all", role: "owner" };

const KEY = "pretend";
let now: Pretending | undefined;
const listeners = new Set<() => void>();

function read(): Pretending {
  const next = { ...usual };
  let text = "";
  try {
    text = new URLSearchParams(location.search).get(KEY) ?? sessionStorage.getItem(KEY) ?? "";
  } catch {
    // A browser that keeps nothing.
  }
  for (const word of text.split(",")) {
    if (word === "slow") next.slow = true;
    if (word === "fails" || word === "nothing") next.answers = word;
    if (Object.hasOwn(people, word)) next.role = word as Role;
  }
  keep(next);
  return next;
}

function keep({ slow, answers, role }: Pretending) {
  try {
    sessionStorage.setItem(KEY, [slow && "slow", answers, role].filter(Boolean).join());
  } catch {
    // It then counts until the page is loaded again.
  }
}

export function pretending(): Pretending {
  now ??= read();
  return now;
}

export function pretend(change: Partial<Pretending>) {
  now = { ...pretending(), ...change };
  keep(now);
  for (const listener of listeners) listener();
}

export function onPretend(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
