"use client";

import { Button, useImageColors } from "glowyx-ui";

// A drawing in the page's own code, so that nothing has to be loaded here. Yours is an address.
const portrait = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><path fill="#f2c14e" d="M0 0h320v320H0z"/><path fill="#2a6f97" d="M50 320q0-105 110-105t110 105z"/><path fill="#c68863" d="M135 180h50v44a25 25 0 0 1-50 0z"/><ellipse cx="160" cy="135" rx="52" ry="62" fill="#d99b74"/><path fill="#2b1a14" d="M102 150q-10-92 58-92t58 92q-14-46-42-52-36 26-62 14-8 14-12 38z"/><circle cx="141" cy="140" r="5" fill="#2b1a14"/><circle cx="179" cy="140" r="5" fill="#2b1a14"/><path d="M142 164q18 14 36 0" fill="none" stroke="#7a3f2a" stroke-width="5" stroke-linecap="round"/></svg>',
)}`;

export default function UseImageColorsProfile() {
  const { style } = useImageColors(portrait);

  return (
    <article
      style={style}
      className="w-full max-w-xs overflow-hidden rounded-2xl border border-border bg-card text-card-foreground"
    >
      <div className="h-24 bg-(--glowyx-image-surface)" />
      <div className="-mt-12 flex flex-col items-start gap-1 p-5">
        {/* biome-ignore lint/performance/noImgElement: a framework's image component works as well. */}
        <img
          src={portrait}
          alt=""
          className="size-20 rounded-full border-4 border-card object-cover"
        />
        <h3 className="mt-2 font-semibold text-lg">Amina Haddad</h3>
        <p className="text-muted-foreground text-sm">Repairs bicycles and teaches others how to</p>
        <Button variant="outline" size="sm" className="mt-3">
          Write to Amina
        </Button>
      </div>
    </article>
  );
}
