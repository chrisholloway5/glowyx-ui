"use client";

import { Button, ScrambleText } from "glowyx-ui";
import { useState } from "react";

export default function ScrambleTextChangingStatus() {
  const [deployed, setDeployed] = useState(false);

  return (
    <div className="flex items-center gap-4">
      <p role="status" className="w-24 font-medium">
        <ScrambleText>{deployed ? "Deployed" : "Building"}</ScrambleText>
      </p>
      <Button variant="outline" size="sm" className="w-36" onClick={() => setDeployed(!deployed)}>
        {deployed ? "Build again" : "Finish the build"}
      </Button>
    </div>
  );
}
