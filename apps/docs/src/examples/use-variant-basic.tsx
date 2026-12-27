"use client";

import { Button, useVariant } from "glowyx-ui";
import { useState } from "react";

export default function UseVariantBasic() {
  const words = useVariant("docs-join-button", ["Join free", "Start now"]);
  const [pressed, setPressed] = useState(false);

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      {/* Its place is kept until the version is known, so that no word turns into another. */}
      <Button className={words ? undefined : "invisible"} onClick={() => setPressed(true)}>
        {words ?? "Join free"}
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {pressed
          ? `Count one press for "${words}".`
          : "Load the page again: you see the same words."}
      </p>
    </div>
  );
}
