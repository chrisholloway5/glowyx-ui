"use client";

import { Button, Card, CardContent, Orbit, OrbitItem, OrbitRing } from "glowyx-ui";
import { useState } from "react";

const people = ["Ana Silva", "Ben Okafor", "Chloé Martin", "Dev Patel", "Elin Berg", "Femi Ade"];

const initials = (name: string) =>
  name
    .split(" ")
    .map((word) => word[0])
    .join("");

export default function OrbitPeople() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4">
      <Orbit depth paused={paused}>
        <Card className="w-1/2 py-4 text-center">
          <CardContent className="px-3">
            <p className="font-semibold">Harvest supper</p>
            <p className="text-muted-foreground text-sm">Six are planning it</p>
          </CardContent>
        </Card>
        <OrbitRing aria-label="Who is planning it" line="dashed" radius={0.85} start={30}>
          {people.map((name) => (
            <OrbitItem key={name}>
              <span aria-hidden="true">{initials(name)}</span>
              <span className="sr-only">{name}</span>
            </OrbitItem>
          ))}
        </OrbitRing>
      </Orbit>
      <Button
        variant="ghost"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPaused(!paused)}
      >
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
    </div>
  );
}
