"use client";

import { useSyncExternalStore } from "react";
import { onPretend, type Pretending, people, pretending, usual } from "./pretend";
import { may, type Right } from "./rights";
import type { Person } from "./types";

/** How the pretend server behaves now. The first paint shows the usual. */
export const usePretending = (): Pretending =>
  useSyncExternalStore(onPretend, pretending, () => usual);

/** Who is signed in, and what they may do. With a server of yours, `getMe` answers that: README.md has the lines. */
export function useMe(): Person & { may: (right: Right) => boolean } {
  const { role } = usePretending();
  return { ...people[role], may: (right) => may(role, right) };
}
