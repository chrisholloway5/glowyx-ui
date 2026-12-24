"use client";

import { CallGrid, type CallPerson } from "glowyx-ui";
import { useState } from "react";

const people: CallPerson[] = [
  "Mira Halvorsen",
  "Tomás Rivera",
  "Yuki Tanabe",
  "Amara Diallo",
  "Jonas Weber",
  "Leila Haddad",
  "Owen Pritchard",
  "Sofia Lindqvist",
  "Kwame Mensah",
].map((name, index) => ({
  id: name,
  name,
  self: index === 0,
  speaking: index === 2,
  muted: index > 3,
}));

export default function CallGridStrip() {
  const [everybody, setEverybody] = useState(false);

  return (
    <div className="flex w-full max-w-3xl flex-col gap-4">
      <CallGrid
        layout="strip"
        people={people}
        max={everybody ? people.length : 4}
        onMoreClick={() => setEverybody(true)}
      />
      <article className="rounded-xl border border-border bg-card p-6 text-card-foreground">
        <h3 className="font-semibold text-lg">Notes from the rehearsal</h3>
        <p className="mt-2 text-muted-foreground">
          The second act starts ten minutes later. The bench moves to the front of the stage, and
          the crane stays where it is until the lights are down.
        </p>
      </article>
    </div>
  );
}
