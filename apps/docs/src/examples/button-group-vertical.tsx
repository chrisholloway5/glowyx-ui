"use client";

import { Button, ButtonGroup } from "glowyx-ui";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";

export default function ButtonGroupVertical() {
  const [zoom, setZoom] = useState(100);
  return (
    <div className="flex items-center gap-4">
      <ButtonGroup orientation="vertical" aria-label="Zoom">
        <Button
          variant="outline"
          size="icon"
          aria-label="Zoom in"
          disabled={zoom === 200}
          focusableWhenDisabled
          onClick={() => setZoom(zoom + 25)}
        >
          <Plus aria-hidden="true" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          aria-label="Zoom out"
          disabled={zoom === 25}
          focusableWhenDisabled
          onClick={() => setZoom(zoom - 25)}
        >
          <Minus aria-hidden="true" />
        </Button>
      </ButtonGroup>
      <output className="min-w-12 text-muted-foreground text-sm tabular-nums">{zoom}%</output>
    </div>
  );
}
