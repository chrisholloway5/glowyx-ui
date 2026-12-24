"use client";

import { Button, Field, FieldLabel, Input, SeededArt } from "glowyx-ui";
import { DownloadIcon } from "lucide-react";
import { useRef, useState } from "react";

/** Any colour that the browser knows, as a hex code that drawing programs read. */
function toHex(color: string): string {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return color;
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = context.getImageData(0, 0, 1, 1).data;
  return `#${[red, green, blue].map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}

/** The picture as a file of its own: outside this page the theme's variables have no values. */
function toFile(picture: SVGSVGElement): Blob {
  const copy = picture.cloneNode(true) as SVGSVGElement;
  const shapes = picture.querySelectorAll("*");
  copy.querySelectorAll("*").forEach((shape, i) => {
    const seen = getComputedStyle(shapes[i] as Element);
    for (const name of ["fill", "stroke"] as const) {
      if (shape.getAttribute(name)?.includes("var(")) shape.setAttribute(name, toHex(seen[name]));
    }
    shape.removeAttribute("class");
  });
  copy.removeAttribute("class");
  copy.removeAttribute("style");
  copy.setAttribute("width", "1600");
  copy.setAttribute("height", "900");
  return new Blob([new XMLSerializer().serializeToString(copy)], { type: "image/svg+xml" });
}

export default function SeededArtDownload() {
  const [title, setTitle] = useState("Sunday market");
  const picture = useRef<SVGSVGElement>(null);

  function save() {
    if (!picture.current) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(toFile(picture.current));
    link.download = "cover.svg";
    link.click();
    // Safari reads the file a moment after the press.
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <SeededArt
        ref={picture}
        seed={title}
        variant="hills"
        label={`Cover made from “${title}”`}
        className="rounded-lg"
      />
      <Field>
        <FieldLabel>Title</FieldLabel>
        <Input value={title} onChange={(event) => setTitle(event.target.value)} />
      </Field>
      <Button variant="outline" className="self-start" onClick={save}>
        <DownloadIcon />
        Save as SVG
      </Button>
    </div>
  );
}
