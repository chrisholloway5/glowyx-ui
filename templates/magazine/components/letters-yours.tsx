"use client";

import { buttonVariants } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
import { NewsletterTopics } from "@/components/newsletter-topics/newsletter-topics";
import type { Letter } from "@/components/newsletter-topics/newsletter-topics-data";
import { confirm, yours as words } from "@/content/letter-words";
import { type Reader, readerOf } from "@/lib/server";

/** The letters of somebody whom the link at the foot of each letter has brought here. */
export function LettersYours({
  letters,
  choose,
  privacyHref,
}: {
  letters: readonly Letter[];
  choose: string;
  privacyHref: string;
}) {
  const [reader, setReader] = useState<Reader | null | "looking" | "failed">("looking");
  const look = () => {
    setReader("looking");
    readerOf(location.hash.slice(1)).then(setReader, () => setReader("failed"));
  };
  useEffect(look, []);

  // A pressed "Try again" is gone while the browser looks anew. The focus goes to what came of it.
  const box = useRef<HTMLDivElement>(null);
  const hasPressed = useRef(false);
  useEffect(() => {
    if (!hasPressed.current || reader === "looking") return;
    const target = box.current?.querySelector<HTMLElement>("h2, [role=alert] button");
    if (target?.tagName === "H2") target.tabIndex = -1;
    target?.focus();
  }, [reader]);

  if (typeof reader === "object" && reader !== null) {
    return (
      <div ref={box} className="[&_h2]:outline-hidden">
        <NewsletterTopics
          headingLevel={2}
          title={words.title}
          description={words.text}
          letters={letters}
          chosen={reader.letters}
          email={reader.email}
          privacyHref={privacyHref}
        />
      </div>
    );
  }
  return (
    <div
      ref={box}
      className="mx-auto min-h-64 max-w-(--breakpoint-xl) px-4 py-12 sm:px-6 lg:px-8 [&_h2]:outline-hidden"
    >
      {reader === "looking" && <p className="text-lg/7">{confirm.looking}</p>}
      {reader === "failed" && (
        <div role="alert">
          <p className="text-lg/7">{confirm.failed}</p>
          <button
            type="button"
            onClick={() => {
              hasPressed.current = true;
              look();
            }}
            className={`${buttonVariants({ size: "lg" })} mt-6`}
          >
            {confirm.retry}
          </button>
        </div>
      )}
      {reader === null && (
        <>
          <h2 className="text-3xl/9">{words.none}</h2>
          <p className="mt-3 max-w-prose text-lg/7">{words.noneText}</p>
          <a href={choose} className={`${buttonVariants({ size: "lg" })} mt-6`}>
            {confirm.choose}
          </a>
        </>
      )}
    </div>
  );
}
