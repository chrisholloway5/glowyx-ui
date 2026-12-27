"use client";

import { Button, buttonVariants } from "glowyx-ui";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { confirm as words } from "@/content/letter-words";
import { confirm, forget, type Reader, readerOf } from "@/lib/server";

type State = "looking" | "asking" | "none" | "done" | "forgotten" | "failed";

/**
 * Behind the link of the mail: it says once more which letters go where, and waits for a press. The link alone does
 * nothing, as many mail boxes open every link before their owner does.
 */
export function LettersConfirm({
  names,
  choose,
  change,
}: {
  /** The names of the letters by their ids. */
  names: Readonly<Record<string, string>>;
  /** The page where letters are chosen, and the one where a choice is changed. */
  choose: string;
  change: string;
}) {
  const [state, setState] = useState<State>("looking");
  const [reader, setReader] = useState<Reader | null>(null);
  /** At the end of the link to change them: without it nobody knows there whose letters they are. */
  const [sign, setSign] = useState("");
  const [busy, setBusy] = useState<"yes" | "no" | null>(null);
  const answer = useRef<HTMLElement>(null);
  const hold = (element: HTMLElement | null) => {
    answer.current = element;
  };
  const hasPressed = useRef(false);

  const look = async () => {
    setState("looking");
    try {
      const own = location.hash.slice(1);
      const found = await readerOf(own);
      setSign(own);
      setReader(found);
      setState(found && !found.isCertain ? "asking" : found ? "done" : "none");
    } catch {
      setState("failed");
    }
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: once, as the page opens
  useEffect(() => {
    void look();
  }, []);

  // The button that was pressed has gone. What it did is read out from here, or there is one to press again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: as soon as there is another answer
  useEffect(() => {
    if (hasPressed.current) answer.current?.focus();
  }, [state]);

  const press = async (what: "yes" | "no") => {
    if (busy) return;
    setBusy(what);
    hasPressed.current = true;
    try {
      const own = location.hash.slice(1);
      if (what === "yes") {
        const lasting = await confirm(own);
        setSign(lasting ?? "");
        setState(lasting === null ? "none" : "done");
      } else {
        await forget(own);
        setState("forgotten");
      }
    } catch {
      setState("failed");
    }
    setBusy(null);
  };

  const say = (title: ReactNode, text: ReactNode, link?: { href: string; label: string }) => (
    <>
      <h2 ref={hold} tabIndex={-1} className="text-3xl/9 outline-hidden">
        {title}
      </h2>
      <p className="mt-3 max-w-prose text-lg/7">{text}</p>
      {link && (
        <a href={link.href} className={`${buttonVariants({ size: "lg" })} mt-6`}>
          {link.label}
        </a>
      )}
    </>
  );

  if (state === "looking") return <p className="min-h-48 text-lg/7">{words.looking}</p>;
  return (
    <div className="min-h-48">
      {state === "asking" && reader && (
        <>
          <h2 ref={hold} tabIndex={-1} className="text-3xl/9 outline-hidden">
            {words.ask}
          </h2>
          <ul className="mt-4 list-disc ps-5 text-lg/8">
            {/* In the order of the paper, and not in that of the presses. */}
            {Object.keys(names)
              .filter((id) => reader.letters.includes(id))
              .map((id) => (
                <li key={id}>{names[id]}</li>
              ))}
          </ul>
          <p className="wrap-anywhere mt-4 text-muted-foreground">{words.to(reader.email)}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button size="lg" loading={busy === "yes"} onClick={() => press("yes")}>
              {words.yes}
            </Button>
            <Button size="lg" variant="outline" loading={busy === "no"} onClick={() => press("no")}>
              {words.no}
            </Button>
          </div>
        </>
      )}
      {state === "done" &&
        say(words.done, words.doneText, {
          href: `${change}#${sign}`,
          label: words.change,
        })}
      {state === "forgotten" &&
        say(words.forgotten, words.forgottenText, { href: choose, label: words.choose })}
      {state === "none" && say(words.none, words.noneText, { href: choose, label: words.choose })}
      {state === "failed" && (
        <div role="alert">
          <p className="text-lg/7">{words.failed}</p>
          <Button
            ref={hold}
            size="lg"
            className="mt-6"
            onClick={() => {
              hasPressed.current = true;
              void look();
            }}
          >
            {words.retry}
          </Button>
        </div>
      )}
    </div>
  );
}
