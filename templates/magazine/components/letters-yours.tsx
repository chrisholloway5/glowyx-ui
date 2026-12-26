"use client";

import { buttonVariants } from "glowyx-ui";
import { useEffect, useState } from "react";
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
  // biome-ignore lint/correctness/useExhaustiveDependencies: once, as the page opens
  useEffect(look, []);

  if (typeof reader === "object" && reader !== null) {
    return (
      <NewsletterTopics
        headingLevel={2}
        title={words.title}
        description={words.text}
        letters={letters}
        chosen={reader.letters}
        email={reader.email}
        privacyHref={privacyHref}
      />
    );
  }
  return (
    <div className="mx-auto min-h-64 max-w-(--breakpoint-xl) px-4 py-12 sm:px-6 lg:px-8">
      {reader === "looking" && <p className="text-lg/7">{confirm.looking}</p>}
      {reader === "failed" && (
        <div role="alert">
          <p className="text-lg/7">{confirm.failed}</p>
          <button type="button" onClick={look} className={`${buttonVariants({ size: "lg" })} mt-6`}>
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
