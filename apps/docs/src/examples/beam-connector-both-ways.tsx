"use client";

import { BeamConnector, BeamConnectorLine, BeamConnectorNode, Button } from "glowyx-ui";
import { PauseIcon, PlayIcon, ServerIcon } from "lucide-react";
import { useState } from "react";

export default function BeamConnectorBothWays() {
  const [paused, setPaused] = useState(false);
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-6">
      <BeamConnector
        label="Two servers that keep each other up to date"
        paused={paused}
        className="flex w-full justify-between"
      >
        {["Frankfurt", "Virginia"].map((city) => (
          <BeamConnectorNode
            key={city}
            id={city}
            className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card px-5 py-4 text-sm shadow-xs"
          >
            <ServerIcon aria-hidden="true" className="size-5 text-muted-foreground" />
            {city}
          </BeamConnectorNode>
        ))}
        <BeamConnectorLine
          from="Frankfurt"
          to="Virginia"
          shape="straight"
          label="Frankfurt sends orders to Virginia"
        />
        <BeamConnectorLine
          from="Virginia"
          to="Frankfurt"
          shape="straight"
          label="Virginia sends stock to Frankfurt"
          delay={1}
          dashed
        />
      </BeamConnector>
      <Button variant="outline" size="sm" onClick={() => setPaused(!paused)}>
        {paused ? <PlayIcon aria-hidden="true" /> : <PauseIcon aria-hidden="true" />}
        {paused ? "Resume motion" : "Pause motion"}
      </Button>
    </div>
  );
}
