"use client";

import {
  Button,
  SandboxPreview,
  SandboxPreviewBar,
  SandboxPreviewConsole,
  SandboxPreviewFrame,
} from "glowyx-ui";
import { useState } from "react";

const write = (sum: string) => `<!doctype html>
<p style="font: 16px system-ui; padding: 24px">Total: <b id="total"></b></p>
<script>
  const prices = [4, 7.5, 12];
  console.log("Three prices");
  total.textContent = ${sum};
</script>`;
const broken = write("prices.reduce((a, b) => a + b) + shipping");
const repaired = write("prices.reduce((a, b) => a + b)");

export default function SandboxPreviewErrors() {
  const [html, setHtml] = useState(broken);
  const [error, setError] = useState<string>();
  return (
    <div className="grid w-full max-w-2xl gap-3">
      <SandboxPreview title="Total" html={html} onError={({ text }) => setError(text)}>
        <SandboxPreviewBar />
        <SandboxPreviewFrame className="basis-40" />
        <SandboxPreviewConsole defaultOpen />
      </SandboxPreview>
      <Button
        variant="outline"
        disabled={!error || html === repaired}
        className="justify-self-start"
        // Here your model would get the error and send another page.
        onClick={() => setHtml(repaired)}
      >
        Ask for a repair
      </Button>
    </div>
  );
}
