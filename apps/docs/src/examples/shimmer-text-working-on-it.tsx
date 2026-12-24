"use client";

import { Button, ShimmerText } from "glowyx-ui";
import { useState } from "react";

export default function ShimmerTextWorkingOnIt() {
  const [working, setWorking] = useState(true);

  return (
    <div className="flex items-center gap-4">
      <p role="status" className="w-28 text-sm">
        {working ? <ShimmerText colors={["var(--primary)"]}>Working on it</ShimmerText> : "Done"}
      </p>
      <Button variant="outline" size="sm" onClick={() => setWorking(!working)}>
        {working ? "Finish" : "Start again"}
      </Button>
    </div>
  );
}
