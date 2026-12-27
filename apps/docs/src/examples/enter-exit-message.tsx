"use client";

import { Alert, AlertActions, AlertDescription, AlertTitle, Button, EnterExit } from "glowyx-ui";
import { useState } from "react";

export default function EnterExitMessage() {
  const [saved, setSaved] = useState(true);
  return (
    <div className="flex min-h-44 w-full max-w-md flex-col items-start gap-4">
      <Button onClick={() => setSaved(true)} disabled={saved}>
        Save the draft
      </Button>
      <div role="status" className="w-full">
        <EnterExit show={saved}>
          <Alert role="none">
            <AlertTitle>Draft saved</AlertTitle>
            <AlertDescription>You find it under Letters.</AlertDescription>
            <AlertActions side="end">
              <Button variant="outline" size="sm" onClick={() => setSaved(false)}>
                Got it
              </Button>
            </AlertActions>
          </Alert>
        </EnterExit>
      </div>
    </div>
  );
}
