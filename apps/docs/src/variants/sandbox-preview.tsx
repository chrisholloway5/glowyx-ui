"use client";

import { SandboxPreview, SandboxPreviewBar, SandboxPreviewFrame } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type sandboxPreview from "../content/items/sandbox-preview.ts";

export default function SandboxPreviewVariant({
  state,
  ...props
}: CombinationOf<typeof sandboxPreview>) {
  return (
    <SandboxPreview
      {...props}
      title="Water"
      html="<p style='font: 16px system-ui; padding: 16px'>Glasses of water today: 3"
      autoRun={state === "running"}
      className="w-64"
    >
      <SandboxPreviewBar />
      <SandboxPreviewFrame className="basis-32" />
    </SandboxPreview>
  );
}
