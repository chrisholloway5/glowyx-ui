import {
  Artifact,
  ArtifactActions,
  ArtifactCard,
  ArtifactContent,
  ArtifactCopy,
  ArtifactHeader,
  ArtifactTab,
  ArtifactTabs,
  ArtifactTitle,
  ArtifactVersions,
  Drawer,
  DrawerContent,
} from "glowyx-ui";
import { useState } from "react";

const lines = (count: number) =>
  Array.from({ length: count }, (_, index) => `Line ${index + 1}`).map((line) => (
    <div key={line}>{line}</div>
  ));

export function Beside({ width = 600, rtl = false }: { width?: number; rtl?: boolean }) {
  const [open, setOpen] = useState(false);
  const [written, setWritten] = useState(60);
  const isWriting = written < 60;
  return (
    <div dir={rtl ? "rtl" : undefined} style={{ width, padding: 10 }}>
      <ArtifactCard title="Garden plan" kind="Page" active={open} onClick={() => setOpen(true)} />
      <button type="button" onClick={() => setWritten(20)}>
        Begin
      </button>
      <button type="button" onClick={() => setWritten(written + 20)}>
        Go on
      </button>
      {open && (
        <div style={{ height: 300 }}>
          <Artifact
            title="A garden plan with a rather long title for so narrow a place"
            kind="Page"
            versions={3}
            status={isWriting ? "running" : "done"}
            onClose={() => setOpen(false)}
          >
            <ArtifactHeader>
              <ArtifactTitle />
              <ArtifactTabs>
                <ArtifactTab value="preview">Preview</ArtifactTab>
                <ArtifactTab value="source">Source</ArtifactTab>
              </ArtifactTabs>
              <ArtifactActions>
                <ArtifactVersions />
                <ArtifactCopy text={() => "text"} />
              </ArtifactActions>
            </ArtifactHeader>
            <ArtifactContent value="preview">{lines(80)}</ArtifactContent>
            <ArtifactContent value="source">{lines(written)}</ArtifactContent>
          </Artifact>
        </div>
      )}
    </div>
  );
}

export const Narrow = () => <Beside width={300} rtl />;

export function InDrawer() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ArtifactCard title="Garden plan" active={open} onClick={() => setOpen(true)} />
      <Drawer side="bottom" open={open} onOpenChange={setOpen}>
        <DrawerContent aria-label="Garden plan" showCloseButton={false}>
          <Artifact title="Garden plan" onClose={() => setOpen(false)}>
            <ArtifactHeader>
              <ArtifactTitle />
            </ArtifactHeader>
            <ArtifactContent>{lines(3)}</ArtifactContent>
          </Artifact>
        </DrawerContent>
      </Drawer>
    </>
  );
}
