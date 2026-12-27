"use client";

import { applyFontPairing, FontPairingPicker, systemFonts } from "glowyx-ui";
import { useRef } from "react";

const fonts = Object.values(systemFonts);
const pairings = [
  {
    id: "letter",
    title: "Letter",
    heading: "system-old-style",
    body: "system-humanist",
    mono: "system-code",
    suits: "notes and invitations",
  },
  {
    id: "workshop",
    title: "Workshop",
    heading: "system-slab",
    body: "system-neutral",
    mono: "system-typewriter",
    suits: "crafts and hardware",
  },
];

export default function FontPairingPickerApply() {
  // For the whole site this is document.documentElement.
  const page = useRef<HTMLElement>(null);

  function apply(id: string) {
    const pairing = pairings.find((one) => one.id === id);
    if (pairing && page.current) void applyFontPairing(pairing, page.current, { fonts });
  }

  return (
    <div className="grid w-full max-w-4xl gap-6">
      <FontPairingPicker
        aria-label="Fonts of the page below"
        pairings={pairings}
        fonts={fonts}
        size="sm"
        onValueChange={apply}
      />
      <article ref={page} className="rounded-xl border p-6 [font-family:var(--font-sans)]">
        <h3 className="text-2xl [font-family:var(--font-heading,inherit)]">
          The boat builder of Oban
        </h3>
        <p className="mt-2">
          She works with larch and copper nails, and finishes two boats a year. The third one is
          always for herself, and never done.
        </p>
      </article>
    </div>
  );
}
