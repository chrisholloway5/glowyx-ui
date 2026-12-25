"use client";

import { Button, useHydrated } from "glowyx-ui";
import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { SiteLink } from "../site-link";
import { showFonts, useVisitFonts } from "../theme/apply";
import { WAY_BACK } from "../your-theme";
import { Faced } from "./faced";
import { useGallery } from "./gallery-context";
import type { PairingLook } from "./pairing-look";
import { PairingSpecimen } from "./pairing-specimen";
import { useTyped, useWords, WordsField, withWords } from "./words";

/** The visitor's words, or these until there are some. */
export function YourWords({ own }: { own: string }) {
  const here = useWords();
  return useGallery().text || here || own;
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

export interface PairingCardProps {
  id: string;
  title: string;
  description: string;
  href: string;
  /** The ids of its fonts. */
  fonts: readonly string[];
  look: PairingLook;
}

/** A pairing in the gallery: gone when the filters say so. */
export function PairingCard({ id, title, description, href, fonts, look }: PairingCardProps) {
  const { shown, tell, text } = useGallery();
  // Without script its fonts don't come and the button does nothing, so the page doesn't bring them.
  const hydrated = useHydrated();
  useEffect(() => tell({ id, title }), [tell, id, title]);
  return (
    <li hidden={shown !== null && !shown.has(id)} className="min-w-0">
      <Faced fonts={fonts} className="flex h-full flex-col gap-3">
        {hydrated ? (
          <PairingSpecimen look={look} words={YourWords} />
        ) : (
          <div data-needs-script="" className="pairing-place" />
        )}
        <div className="pairing-line">
          <div>
            <h3>
              <SiteLink href={withWords(href, text)}>{title}</SiteLink>
            </h3>
            <p>{description}</p>
          </div>
          {hydrated ? <UseFonts id={id} title={title} /> : null}
        </div>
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
        on ? "The site has its own fonts again." : `The site is now set in ${title}. ${WAY_BACK}`,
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
