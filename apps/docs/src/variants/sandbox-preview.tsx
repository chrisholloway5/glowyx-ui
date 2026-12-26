"use client";

import {
  SandboxPreview,
  SandboxPreviewBar,
  SandboxPreviewConsole,
  SandboxPreviewFrame,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type sandboxPreview from "../content/items/sandbox-preview.ts";

const pages = {
  idle: "",
  running: "<p style='font: 16px system-ui; padding: 16px'>Glasses of water today: 3",
  error: "<p style='font: 16px system-ui; padding: 16px'>Total:<script>shipping()</script>",
};

export default function SandboxPreviewVariant({
  state,
  ...props
}: CombinationOf<typeof sandboxPreview>) {
  return (
    <SandboxPreview
      {...props}
      title="Water"
      html={pages[state]}
      autoRun={state !== "idle"}
      className="w-64"
    >
      <SandboxPreviewBar />
      <SandboxPreviewFrame className="basis-32" />
      <SandboxPreviewConsole />
    </SandboxPreview>
  );
}
