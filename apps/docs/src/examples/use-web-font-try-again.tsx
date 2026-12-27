"use client";

import { Button, useWebFont } from "glowyx-ui";
import { useState } from "react";

export default function UseWebFontTryAgain() {
  // The first answer has no address, as when a font service can't be reached.
  const [isOnline, setIsOnline] = useState(false);
  const { status, fontFamily, retry } = useWebFont("Signature", {
    source: () =>
      isOnline ? 'local("Courier New"), local("Liberation Mono"), local("Droid Sans Mono")' : null,
    fallback: "Georgia, serif",
  });

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <p className="text-3xl" style={{ fontFamily }}>
        Yours, Alma
      </p>
      <p role="status" className="text-muted-foreground text-sm">
        {status === "error"
          ? "Shown in another font: this one didn’t load."
          : status === "ready"
            ? "Shown in its own font."
            : "Loading its font."}
      </p>
      {status === "error" && !isOnline && (
        <Button variant="outline" onClick={() => setIsOnline(true)}>
          Go online
        </Button>
      )}
      {status === "error" && isOnline && <Button onClick={retry}>Try again</Button>}
    </div>
  );
}
