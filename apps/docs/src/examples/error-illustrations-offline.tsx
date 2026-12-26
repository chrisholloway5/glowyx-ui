"use client";

import {
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  OfflineIllustration,
} from "glowyx-ui";
import { useState } from "react";

export default function ErrorIllustrationsOffline() {
  const [isTrying, setTrying] = useState(false);
  const [tries, setTries] = useState(0);

  async function tryAgain() {
    setTrying(true);
    // Stands for a request to your server.
    await new Promise((done) => setTimeout(done, 1000));
    setTrying(false);
    setTries((tries) => tries + 1);
  }

  return (
    <EmptyState live variant="card" className="max-w-lg">
      <EmptyStateMedia variant="bare">
        <OfflineIllustration />
      </EmptyStateMedia>
      <EmptyStateTitle>You are offline</EmptyStateTitle>
      <EmptyStateDescription>
        {tries === 0
          ? "What you have written is kept on this device, and is sent once you are back."
          : `Still no connection after ${tries} ${tries === 1 ? "try" : "tries"}. Your text is safe on this device.`}
      </EmptyStateDescription>
      <EmptyStateActions>
        <Button loading={isTrying} onClick={tryAgain}>
          Try again
        </Button>
      </EmptyStateActions>
    </EmptyState>
  );
}
