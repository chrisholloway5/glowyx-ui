"use client";

import { Input, Label } from "glowyx-ui";
import { useEffect, useId, useState } from "react";
import { loadFace } from "../fonts/load-face";
import { missingSigns, readSigns } from "../fonts/signs";
import { LONGEST } from "../fonts/specimens";
import { SiteLink } from "../site-link";

/** A font as this part of the page shows it. */
export interface Typeface {
  id: string;
  title: string;
  /** What it is: "Serif". */
  sort: string;
  /** A whole value for font-family. */
  stack: string;
  weight: number;
  /** Beside the others, so that they look equally large. */
  scale: number;
  /** What it can write, as site/fonts/signs.ts has it. */
  signs: string;
}

export const START = "Reorder before Friday";

/** One line of the visitor's words in one typeface. */
function Line({ font, words }: { font: Typeface; words: string }) {
  const [state, setState] = useState<"waiting" | "here" | "failed">("waiting");
  useEffect(() => {
    let gone = false;
    loadFace(font.id).then(
      () => !gone && setState("here"),
      () => !gone && setState("failed"),
    );
    return () => {
      gone = true;
    };
  }, [font.id]);
  const missing = missingSigns(readSigns(font.signs), words);
  const typed = words !== START;
  return (
    <li>
      <span
        className="home-said"
        data-face={state}
        style={{ fontFamily: font.stack, fontWeight: font.weight, fontSize: `${font.scale}em` }}
      >
        {words}
      </span>
      <span className="home-face">
        <SiteLink
          href={`/docs/fonts/${font.id}/${typed ? `?text=${encodeURIComponent(words)}` : ""}`}
        >
          {font.title}
        </SiteLink>{" "}
        {state === "failed"
          ? "couldn't be loaded"
          : missing.length > 0
            ? `has no ${missing.slice(0, 6).join(" ")}`
            : font.sort}
      </span>
    </li>
  );
}

/** A field, and what is typed in it in four typefaces. */
export function YourWords({ fonts }: { fonts: readonly Typeface[] }) {
  const id = useId();
  const [text, setText] = useState(START);
  const words = text.trim() === "" ? START : text;
  return (
    <div>
      <div data-needs-script="" className="home-field">
        <Label htmlFor={id}>Your words</Label>
        <Input
          id={id}
          value={text}
          maxLength={LONGEST}
          placeholder={START}
          autoComplete="off"
          onChange={(event) => setText(event.currentTarget.value)}
        />
      </div>
      {/* Safari drops a list's role with its bullets. */}
      {/* biome-ignore lint/a11y/noRedundantRoles: for Safari */}
      <ul role="list" className="home-lines">
        {fonts.map((font) => (
          <Line key={font.id} font={font} words={words} />
        ))}
      </ul>
    </div>
  );
}
