"use client";

import { Skeleton, useDocumentTitle } from "glowyx-ui";
import { ArrowLeft, MessageCircleQuestion } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { pages, site } from "@/content/site";
import { placeInAddress } from "@/lib/place";
import { type Readable, usePaper } from "@/lib/use-paper";
import { FileList } from "./file-list";
import { LinkButton } from "./link-button";
import { PassageText } from "./passage-text";
import { SheetPage } from "./sheet-page";
import { WithoutScripts } from "./without-scripts";

/** All files, or the one that the address names. */
export function FilesView() {
  const id = useSearchParams().get("file");
  const paper = usePaper(id);
  useDocumentTitle(paper ? `${paper.name} | ${site.name}` : null);
  if (!id) return <AllFiles />;
  if (paper) return <OneFile key={paper.id} paper={paper} />;
  return (
    <SheetPage
      title={paper === null ? "This file isn't here" : pages.files.title}
      intro={
        paper === null
          ? "It may be in another browser, or somebody has deleted it."
          : "Looking it up in this browser."
      }
    >
      {paper === null ? <BackToAll /> : <Skeleton className="h-40 rounded-xl" />}
    </SheetPage>
  );
}

export function AllFiles() {
  return (
    <SheetPage
      title={pages.files.title}
      intro="Every source under an answer leads here, to the passage that it stands on."
    >
      <WithoutScripts>
        These are the names. A script has to open what stands behind them.
      </WithoutScripts>
      <FileList />
    </SheetPage>
  );
}

function BackToAll() {
  return (
    <LinkButton variant="outline" size="sm" href={pages.files.href}>
      <ArrowLeft aria-hidden="true" className="rtl:-scale-x-100" />
      All files
    </LinkButton>
  );
}

/** A file in its passages. The one that a source leads to has the colour of a card. */
function OneFile({ paper }: { paper: Readable }) {
  const { id, name, about, passages, isOwn, isMarkdown } = paper;
  const [wanted, setWanted] = useState("");

  useEffect(() => {
    const look = () => {
      const at = placeInAddress();
      setWanted(at);
      // The browser looked for it before the file was there.
      document.getElementById(at)?.scrollIntoView({ block: "center" });
    };
    look();
    window.addEventListener("hashchange", look);
    return () => window.removeEventListener("hashchange", look);
  }, []);

  return (
    <SheetPage
      title={name}
      intro={
        about ? `${about}. Invented, like the orchard.` : "One of yours. It stays in this browser."
      }
    >
      <div className="flex flex-wrap gap-2 print:hidden">
        <BackToAll />
        {isOwn && (
          <LinkButton size="sm" href={`${pages.start.href}?file=${encodeURIComponent(id)}`}>
            <MessageCircleQuestion aria-hidden="true" />
            Ask about this file
          </LinkButton>
        )}
      </div>
      {passages.length === 0 && <p className="mt-8">There is nothing in it.</p>}
      <div className="mt-6 grid gap-2">
        {passages.map(({ at, heading, text }, place) => (
          <section
            key={at}
            id={at}
            aria-label={heading}
            className={`scroll-mt-6 rounded-xl px-4 py-4 sm:px-6 ${
              at === wanted ? "bg-[color-mix(in_oklab,var(--tab-1)_45%,var(--background))]" : ""
            } -mx-4 sm:-mx-6`}
          >
            {heading !== passages[place - 1]?.heading && (
              <h2 className="mb-2 font-bold font-heading text-lg">{heading}</h2>
            )}
            <PassageText text={text} isMarkdown={isMarkdown} />
          </section>
        ))}
      </div>
    </SheetPage>
  );
}
