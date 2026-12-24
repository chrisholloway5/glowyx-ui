"use client";

import { Field, FieldLabel, Input, useAudioLevel, useObjectUrl, useReducedMotion } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const BARS = 24;

export default function UseAudioLevelPlayer() {
  const [file, setFile] = useState<File | null>(null);
  const url = useObjectUrl(file);
  const player = useRef<HTMLAudioElement>(null);
  const picture = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const level = useAudioLevel(player, { bands: BARS, active: !still });

  useEffect(
    () =>
      level.subscribe((_, bands) => {
        for (const [i, bar] of [...(picture.current?.children ?? [])].entries()) {
          (bar as HTMLElement).style.scale = `1 ${Math.max(0.06, bands[i] ?? 0)}`;
        }
      }),
    [level],
  );

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>A song or a recording</FieldLabel>
        <Input
          type="file"
          accept="audio/*"
          onChange={(event) => setFile(event.currentTarget.files?.[0] ?? null)}
        />
      </Field>
      <div ref={picture} aria-hidden="true" className="flex h-24 items-end gap-1">
        {Array.from({ length: BARS }, (_, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: the bars never change places.
            key={i}
            className="h-full flex-1 origin-bottom rounded-sm bg-primary forced-colors:bg-[Highlight]"
            style={{ scale: "1 0.06" }}
          />
        ))}
      </div>
      {url ? (
        // biome-ignore lint/a11y/useMediaCaption: it plays a file of the reader's own.
        <audio ref={player} src={url} controls aria-label="Your file" className="w-full" />
      ) : (
        <p className="text-muted-foreground text-sm">Choose a file, then press play.</p>
      )}
    </div>
  );
}
