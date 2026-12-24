"use client";

import { Button, DocumentOrder, useDocumentOrder, useOrderLookup } from "glowyx-ui";
import { useState } from "react";

function Figure({ id, title }: { id: string; title: string }) {
  const { ref, index } = useDocumentOrder({ kind: "figure", id, data: { title } });
  return (
    <figure ref={ref} id={id} className="rounded-lg border border-border px-4 py-3 text-sm">
      <figcaption>
        <strong>Figure {index + 1}.</strong> {title}
      </figcaption>
    </figure>
  );
}

function SeeFigure({ id }: { id: string }) {
  const figure = useOrderLookup("figure").get(id);
  return (
    <a href={`#${id}`} className="text-primary underline underline-offset-4">
      {figure ? `figure ${figure.index + 1}` : "the figure"}
    </a>
  );
}

export default function UseDocumentOrderFigures() {
  const [withMap, setWithMap] = useState(false);

  return (
    <DocumentOrder>
      <div className="w-full max-w-md space-y-3">
        <p className="text-sm">
          The harbour silted up within ten years, as <SeeFigure id="depth" /> shows.
        </p>
        {withMap && <Figure id="map" title="The harbour and its two moles" />}
        <Figure id="depth" title="Depth at low tide, in metres" />
        <Figure id="ships" title="Ships that called each year" />
        <Button variant="outline" size="sm" onClick={() => setWithMap(!withMap)}>
          {withMap ? "Take the map out" : "Put a map before them"}
        </Button>
      </div>
    </DocumentOrder>
  );
}
