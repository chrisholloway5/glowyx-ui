"use client";

import { Button, ErrorBoundary, ErrorFallback, useErrorBoundary } from "glowyx-ui";

/** Stands in for a request of yours. */
async function loadInvoices(): Promise<string[]> {
  await new Promise((done) => setTimeout(done, 500));
  throw new Error("The invoices didn't come.");
}

function Invoices() {
  const { showBoundary } = useErrorBoundary();

  async function load() {
    try {
      await loadInvoices();
    } catch (error) {
      showBoundary(error);
    }
  }

  return (
    <Button variant="outline" onClick={load}>
      Show my invoices
    </Button>
  );
}

export default function ErrorBoundaryHandlers() {
  return (
    <div className="flex min-h-36 w-full max-w-md items-center justify-center">
      <ErrorBoundary
        // In your app: hand the error to your reporter, and return the id it gives.
        onError={() => "7f3a-91c2"}
        fallback={
          <ErrorFallback
            title="Your invoices couldn't be loaded"
            description="Give us the ID below if this goes on."
            showDetails={false}
          />
        }
      >
        <Invoices />
      </ErrorBoundary>
    </div>
  );
}
