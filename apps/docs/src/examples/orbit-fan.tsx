"use client";

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Orbit,
  OrbitItem,
  OrbitRing,
} from "glowyx-ui";
import { Cloud, CloudRain, Snowflake, Sun, Wind } from "lucide-react";
import { useState } from "react";

export default function OrbitFan() {
  const [paused, setPaused] = useState(false);

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Dressed for any weather</CardTitle>
        <CardDescription>We look at the sky so that you don't have to.</CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          variant="outline"
          size="sm"
          className="motion-reduce:hidden"
          onClick={() => setPaused(!paused)}
        >
          {paused ? "Resume motion" : "Pause motion"}
        </Button>
      </CardContent>
      {/* Only the upper half shows: the lower one lies below the card's edge. */}
      <div aria-hidden="true" className="mx-6 -mb-6 aspect-[2/1] overflow-hidden">
        <Orbit paused={paused}>
          <OrbitRing start={-80} arc={160}>
            <OrbitItem>
              <Snowflake />
            </OrbitItem>
            <OrbitItem>
              <CloudRain />
            </OrbitItem>
            <OrbitItem>
              <Sun />
            </OrbitItem>
            <OrbitItem>
              <Cloud />
            </OrbitItem>
            <OrbitItem>
              <Wind />
            </OrbitItem>
          </OrbitRing>
          <OrbitRing radius={0.55} line="dashed" />
        </Orbit>
      </div>
    </Card>
  );
}
