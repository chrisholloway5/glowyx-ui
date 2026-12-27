"use client";

import { Button, ErrorBoundary, ErrorDetails } from "glowyx-ui";
import { useState } from "react";

function Totals({ broken }: { broken: boolean }) {
  if (broken) throw new Error("No totals for this month");
  return <p className="m-0 text-sm">Totals for December: 48 orders.</p>;
}

export default function ErrorDetailsInABoundary() {
  const [broken, setBroken] = useState(false);

  return (
    <div className="flex w-full max-w-xl flex-col items-start gap-3">
      <Button variant="outline" size="sm" onClick={() => setBroken(true)}>
        Break the totals
      </Button>
      <ErrorBoundary
        resetKeys={[broken]}
        fallback={({ error, reset }) => (
          <div className="flex w-full flex-col items-start gap-2">
            <p className="m-0 font-medium">The totals couldn't be shown.</p>
            <ErrorDetails code="2B9E-03" error={error} />
            <Button
              size="sm"
              onClick={() => {
                setBroken(false);
                reset();
              }}
            >
              Try again
            </Button>
          </div>
        )}
      >
        <Totals broken={broken} />
      </ErrorBoundary>
    </div>
  );
}
