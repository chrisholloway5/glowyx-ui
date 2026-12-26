"use client";

import { JsonViewer } from "glowyx-ui";

const theme = {
  name: "Harbour",
  homepage: "https://example.com/themes/harbour",
  colours: { primary: "#0f766e", accent: "#f59e0b", ink: "#0f172a" },
  owner: { login: "mira", site: "https://example.com/mira" },
};

function drawValue(value: unknown) {
  if (typeof value !== "string") return undefined;
  if (value.startsWith("https://")) {
    return (
      <a
        href={value}
        className="rounded-sm text-link underline underline-offset-2 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring"
      >
        {value}
      </a>
    );
  }
  if (/^#[\da-f]{6}$/i.test(value)) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <span
          className="size-3 rounded-sm border border-foreground/20 forced-color-adjust-none"
          style={{ backgroundColor: value }}
        />
        {value}
      </span>
    );
  }
  return undefined;
}

export default function JsonViewerOwnValues() {
  return (
    <JsonViewer
      value={theme}
      label="Theme"
      defaultOpenDepth={2}
      renderValue={drawValue}
      surface="muted"
      className="w-full max-w-lg"
    />
  );
}
