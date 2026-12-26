import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  FloatingWindow,
  FloatingWindowBody,
  FloatingWindowContent,
  FloatingWindowControls,
  FloatingWindowGroup,
  type FloatingWindowGroupActions,
  FloatingWindowHeader,
  type FloatingWindowProps,
  FloatingWindowTitle,
  FloatingWindowTrigger,
} from "glowyx-ui";
import { type ReactNode, useRef, useState } from "react";

function Win({ name, children, ...props }: FloatingWindowProps & { name: string }) {
  return (
    <FloatingWindow {...props}>
      <FloatingWindowTrigger render={<Button variant="outline" />}>
        Open {name}
      </FloatingWindowTrigger>
      <FloatingWindowContent>
        <FloatingWindowHeader>
          <FloatingWindowTitle>{name}</FloatingWindowTitle>
          <FloatingWindowControls />
        </FloatingWindowHeader>
        {children as ReactNode}
      </FloatingWindowContent>
    </FloatingWindow>
  );
}

const Page = ({ children }: { children: ReactNode }) => (
  <main style={{ padding: 16, minHeight: 1500 }}>
    <label>
      Supplier <input defaultValue="Harbour Timber" />
    </label>
    {children}
  </main>
);

/** A frame, which would swallow the pointer, and a text to mark. */
export function Notes() {
  const [steps, setSteps] = useState(0);
  const [places, setPlaces] = useState(0);
  return (
    <Page>
      <Win
        name="Notes"
        defaultPosition={{ x: 100, y: 100 }}
        onMove={() => setSteps((n) => n + 1)}
        onPositionChange={() => setPlaces((n) => n + 1)}
      >
        <FloatingWindowBody>
          <p>Ask about the second delivery.</p>
          <iframe title="Map" srcDoc="<p>Map</p>" style={{ width: 200, height: 80 }} />
        </FloatingWindowBody>
      </Win>
      <p>
        Moved <output data-steps={steps}>{places}</output>
      </p>
      <Dialog>
        <DialogTrigger render={<Button variant="outline" />}>Ask</DialogTrigger>
        <DialogContent>
          <DialogTitle>Sure?</DialogTitle>
        </DialogContent>
      </Dialog>
    </Page>
  );
}

/** Three that overlap. One holds a frame, which would load again if it moved in the page. */
export function Three() {
  const group = useRef<FloatingWindowGroupActions>(null);
  return (
    <Page>
      <FloatingWindowGroup actionsRef={group}>
        {["One", "Two", "Three"].map((name, i) => (
          <Win
            key={name}
            name={name}
            defaultPosition={{ x: 80 + 60 * i, y: 120 + 60 * i }}
            defaultSize={{ width: 300, height: 200 }}
          >
            <FloatingWindowBody>
              {i === 0 && (
                <iframe
                  title="Film"
                  srcDoc="<script>parent.loads = (parent.loads ?? 0) + 1</script>"
                  style={{ width: 100, height: 40 }}
                />
              )}
              <button type="button">In {name}</button>
            </FloatingWindowBody>
          </Win>
        ))}
        <Button onClick={() => group.current?.cascade()}>Put in order</Button>
      </FloatingWindowGroup>
    </Page>
  );
}

export function Bounded() {
  const room = useRef<HTMLDivElement>(null);
  return (
    <Page>
      <div
        ref={room}
        data-room
        style={{ position: "relative", marginTop: 40, width: 600, height: 400, overflow: "hidden" }}
      >
        <Win name="Brush" bounds={room} form="window" initialPlacement="bottom-right">
          <FloatingWindowBody>Size</FloatingWindowBody>
        </Win>
      </div>
    </Page>
  );
}

export function Centred() {
  return (
    <Page>
      <Win name="Brush">
        <FloatingWindowBody>Size</FloatingWindowBody>
      </Win>
    </Page>
  );
}

export function Remembered() {
  return (
    <Page>
      <Win name="Keys" rememberAs="keys" defaultPosition={{ x: 100, y: 100 }}>
        <FloatingWindowBody>Search with a slash.</FloatingWindowBody>
      </Win>
    </Page>
  );
}

export function FromTheStart() {
  return (
    <Page>
      <Win name="Tips" defaultOpen initialPlacement="bottom-right">
        <FloatingWindowBody>Press a slash to search.</FloatingWindowBody>
      </Win>
    </Page>
  );
}
