"use client";

import { Field, FieldLabel, Switch, VideoEmbed } from "glowyx-ui";
import { useState } from "react";

const films = [
  { src: "https://example.com/embed/grafting", title: "Grafting an apple tree" },
  { src: "https://example.com/embed/pruning", title: "Pruning in late winter" },
];

export default function VideoEmbedConsent() {
  // Yours is the visitor's cookie choice, wherever you keep it.
  const [allowed, setAllowed] = useState(false);

  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <Field className="flex-row items-center">
        <Switch checked={allowed} onCheckedChange={setAllowed} />
        <FieldLabel>Always allow videos from example.com</FieldLabel>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        {films.map((film) => (
          <VideoEmbed key={film.src} {...film} allowed={allowed} onAllow={() => setAllowed(true)} />
        ))}
      </div>
    </div>
  );
}
