"use client";

import { ErrorFallback } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type errorBoundary from "../content/items/error-boundary.ts";

const error = new TypeError("Cannot read properties of null (reading 'reduce')");

export default function ErrorBoundaryVariant({
  scope,
  state,
  details,
}: CombinationOf<typeof errorBoundary>) {
  return (
    <ErrorFallback
      scope={scope}
      state={state}
      showDetails={details === "true"}
      error={error}
      eventId="7f3a-91c2"
      onRetry={() => {}}
      className={scope === "inline" ? undefined : "w-md max-w-full"}
    />
  );
}
