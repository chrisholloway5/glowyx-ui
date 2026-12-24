"use client";

import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  createMediaStore,
  useMediaState,
} from "glowyx-ui";
import { useState } from "react";

// A file that broke off after three bytes.
const broken = "data:audio/wav;base64,AAAA";

export default function UseMediaStateError() {
  const [store] = useState(createMediaStore);
  const error = useMediaState(store, (state) => state.error);

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4">
      {/* biome-ignore lint/a11y/useMediaCaption: this file holds no sound at all. */}
      <audio ref={store.attach} src={broken} />
      {error ? (
        <Alert variant="error">
          <AlertTitle>The recording can&rsquo;t be played</AlertTitle>
          <AlertDescription>
            {error === "network"
              ? "The connection was lost. Try again in a moment."
              : "The file is damaged, or this browser doesn\u2019t know its format."}
          </AlertDescription>
        </Alert>
      ) : (
        <p className="text-muted-foreground text-sm">Loading the recording.</p>
      )}
      <Button variant="outline" onClick={store.actions.retry}>
        Try again
      </Button>
    </div>
  );
}
