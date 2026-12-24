"use client";

import { Button } from "glowyx-ui";
import { Check } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { TextLink } from "../prose";
import { showFonts, useVisitFonts } from "../theme/apply";
import { Faced } from "./faced";
import { type Row, useGallery } from "./gallery-context";
import { useTyped, useWords, WordsField, withWords } from "./words";

/** The visitor's words, or these until there are some. */
export function YourWords({ own }: { own: string }) {
  const here = useWords();
  return useGallery().text || here || own;
}

/** From the gallery to a pairing's page, with the visitor's words. */
export function PairingLink({ href, children }: { href: string; children: ReactNode }) {
  return <TextLink href={withWords(href, useGallery().text)}>{children}</TextLink>;
}

/** The field for the words that a pairing's own page has as its headline. */
export function PairingWords({ own }: { own: string }) {
  const [typed, type] = useTyped();
  return (
    <div data-needs-script="" className="flex min-w-0 max-w-3xl grow basis-64 flex-col gap-1.5">
      <WordsField typed={typed} onType={type} own={own} />
    </div>
  );
}

/** A pairing in the gallery: gone when the filters say so. */
export function PairingItem({
  row,
  fonts,
  children,
}: {
  row: Row;
  fonts: readonly string[];
  children: ReactNode;
}) {
  const { shown, tell } = useGallery();
  // biome-ignore lint/correctness/useExhaustiveDependencies: a row stays what it is
  useEffect(() => tell(row), [tell]);
  return (
    <li hidden={shown !== null && !shown.has(row.id)} className="min-w-0">
      <Faced fonts={fonts} className="flex h-full flex-col gap-3">
        {children}
      </Faced>
    </li>
  );
}

/** Sets the whole site in a font or a pairing, and keeps it. Pressed again it takes it off. */
export function UseFonts({ id, title }: { id: string; title: string }) {
  const on = useVisitFonts()?.id === id;
  const [said, setSaid] = useState("");
  async function use() {
    try {
      await showFonts(on ? null : id);
      setSaid(
        on
          ? "The site has its own fonts again."
          : `The site is now set in ${title}. Back to ours is at the top of the page.`,
      );
    } catch {
      setSaid("These fonts couldn't be loaded. Try again in a moment.");
    }
  }
  return (
    <>
      <Button
        data-needs-script=""
        size="sm"
        variant="outline"
        aria-pressed={on}
        aria-label={`Use on this site: ${title}`}
        onClick={use}
        className="shrink-0 gap-1.5"
      >
        {on ? <Check aria-hidden="true" /> : null}
        Use on this site
      </Button>
      <p role="status" className="basis-full text-muted-foreground text-sm empty:hidden">
        {said}
      </p>
    </>
  );
}
