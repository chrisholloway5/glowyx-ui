"use client";

import { Alert, AlertDescription, AlertTitle, Button, useDismissed } from "glowyx-ui";

export default function UseDismissedBasic() {
  const { dismissed, known, dismiss } = useDismissed("example-opening-hours", { days: 30 });
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      {known && !dismissed ? (
        <Alert>
          <AlertTitle>Shorter hours in August</AlertTitle>
          <AlertDescription>
            The workshop closes at 16:00 from the 3rd to the 28th.
          </AlertDescription>
          <Button variant="outline" size="sm" className="mt-2 self-start" onClick={dismiss}>
            Got it
          </Button>
        </Alert>
      ) : null}
      <p className="text-sm">Drop off your bicycle at the side door and ring twice.</p>
    </div>
  );
}
