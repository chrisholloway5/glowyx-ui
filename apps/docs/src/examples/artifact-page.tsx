"use client";

import {
  Artifact,
  ArtifactActions,
  ArtifactContent,
  ArtifactCopy,
  ArtifactDownload,
  ArtifactHeader,
  ArtifactTab,
  ArtifactTabs,
  ArtifactTitle,
  Button,
  SandboxPreview,
} from "glowyx-ui";
import { useEffect, useState } from "react";

const page = `<!doctype html>
<html lang="en">
  <style>
    body {
      display: grid;
      place-content: center;
      gap: 12px;
      height: 100vh;
      margin: 0;
      font: 16px system-ui;
      text-align: center;
    }
    button {
      padding: 10px 18px;
      border: 0;
      border-radius: 8px;
      background: #1f5f4a;
      color: #fff;
      font: inherit;
    }
  </style>
  <p>Laps today: <b id="count">0</b></p>
  <button onclick="count.textContent++">One more</button>
</html>`;

export default function ArtifactPage() {
  const [length, setLength] = useState(page.length);
  const isWriting = length < page.length;

  // Your own stream goes here.
  useEffect(() => {
    if (!isWriting) return;
    const timer = setTimeout(() => setLength(length + 12), 60);
    return () => clearTimeout(timer);
  }, [isWriting, length]);

  return (
    <div className="flex w-full max-w-2xl flex-col items-start gap-3">
      <Artifact
        variant="card"
        title="Lap counter"
        kind="Page"
        status={isWriting ? "running" : "done"}
        className="h-96"
      >
        <ArtifactHeader>
          <ArtifactTitle level={3} />
          <ArtifactTabs>
            <ArtifactTab value="preview">Preview</ArtifactTab>
            <ArtifactTab value="source">Source</ArtifactTab>
          </ArtifactTabs>
          <ArtifactActions>
            <ArtifactCopy text={() => page.slice(0, length)} />
            <ArtifactDownload file={() => page} fileName="laps.html" disabled={isWriting} />
          </ArtifactActions>
        </ArtifactHeader>
        <ArtifactContent value="preview">
          <SandboxPreview title="Lap counter" html={page} />
        </ArtifactContent>
        <ArtifactContent value="source">
          <pre className="m-0 whitespace-pre-wrap text-sm">{page.slice(0, length)}</pre>
        </ArtifactContent>
      </Artifact>
      <Button variant="outline" size="sm" disabled={isWriting} onClick={() => setLength(0)}>
        Write it again
      </Button>
    </div>
  );
}
