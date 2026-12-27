"use client";

import { useStableCallback } from "glowyx-ui";
import { useEffect, useState } from "react";
import type { Dead, Link, LinkKind } from "./acts";
import { ask } from "./ask";
import { silent } from "./words";

declare global {
  interface Window {
    /** What the script of components/hide-secret.tsx has taken out of the address. */
    mailSecret?: string | undefined;
  }
}

/** The end of an address is a secret only when it is long. A short one names a place on the page. */
const isSecret = (hash: string) => hash.length > 20;

/**
 * Takes the secret of a mail out of the address, so that it stands neither there nor in the history of the
 * browser, where the next person at this computer would find it.
 */
function takeSecret(): string | undefined {
  const { hash, pathname, search } = window.location;
  if (!isSecret(hash)) return window.mailSecret;
  window.history.replaceState(null, "", pathname + search);
  return hash.slice(1);
}

type Of<Kind extends LinkKind> = Extract<Link, { kind: Kind }>;

/**
 * Shows the server the secret of a mail once, and after that it knows this browser by a cookie. So it also works
 * after a reload. It throws when no answer comes, and then the secret is still there for another try.
 */
export async function openMailLink<Kind extends LinkKind>(
  kind: Kind,
): Promise<Of<Kind> | { dead: Dead } | null> {
  const secret = takeSecret();
  window.mailSecret = secret;
  const answer = await (secret === undefined
    ? ask("openedLink", { kind })
    : ask("openLink", { kind, secret }));
  if (window.mailSecret === secret) window.mailSecret = undefined;
  if (!answer.ok) throw new Error(answer.message);
  return answer.data as Of<Kind> | { dead: Dead } | null;
}

/** Goes up when somebody opens another mail while the page is there: only the end of the address changes then. */
export function useOtherMail(): number {
  const [round, setRound] = useState(0);
  useEffect(() => {
    const onChange = () => {
      if (isSecret(window.location.hash)) setRound((last) => last + 1);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return round;
}

/** What a mail leads to. `undefined` while the server looks at it, and `null` without any. */
export function useMailLink<Kind extends LinkKind>(kind: Kind) {
  const [link, setLink] = useState<Of<Kind> | { dead: Dead } | null>();
  const [problem, setProblem] = useState<string>();
  const round = useOtherMail();
  const open = useStableCallback(async () => {
    setProblem(undefined);
    try {
      setLink(await openMailLink(kind));
    } catch (error) {
      setProblem((error instanceof Error && error.message) || silent);
    }
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: another mail is another link
  useEffect(() => {
    void open();
  }, [round, open]);
  return { link, problem, again: () => void open() };
}
