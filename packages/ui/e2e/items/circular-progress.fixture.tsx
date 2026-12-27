import { CircularProgress, CircularProgressLabel, CircularProgressValue } from "glowyx-ui";
import { useState } from "react";

/** The width by a style, since the package's own CSS has only the classes it uses itself. */
export function Sizes() {
  return (
    <div style={{ display: "flex", gap: 16, alignItems: "start" }}>
      <CircularProgress value={40} aria-label="Plain" />
      <CircularProgress value={40} aria-label="Wide" style={{ width: "5rem" }} />
      <CircularProgress value={40} aria-label="Half" shape="half" size="xl" />
      <CircularProgress value={40} size="lg" locale="en-US">
        <CircularProgressValue />
        <CircularProgressLabel>A long name under a small ring</CircularProgressLabel>
      </CircularProgress>
    </div>
  );
}

export function Unknown() {
  const [value, setValue] = useState<number | null>(null);
  return (
    <>
      <CircularProgress value={value} size="xl" aria-label="Ring" />
      <CircularProgress value={value} size="xl" shape="arc" aria-label="Arc" />
      <button type="button" onClick={() => setValue(value === null ? 40 : 60)}>
        On
      </button>
    </>
  );
}

export const Beside = () => (
  <div style={{ display: "flex", gap: 16 }}>
    <CircularProgress value={40} size="lg" locale="en-US">
      <CircularProgressValue />
      <CircularProgressLabel>Uploaded</CircularProgressLabel>
    </CircularProgress>
    <div style={{ width: 20, height: 600 }} />
  </div>
);
