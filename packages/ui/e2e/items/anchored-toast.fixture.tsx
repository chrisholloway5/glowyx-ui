import {
  AnchoredToaster,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  useAnchoredToast,
} from "glowyx-ui";
import { useState } from "react";

function Pin({ message = "Pinned", ...hook }: { message?: string; side?: "top" | "left" }) {
  const { anchorRef, show } = useAnchoredToast<HTMLButtonElement>({ timeout: 60_000, ...hook });
  const [presses, setPresses] = useState(0);
  return (
    <>
      <Button
        ref={anchorRef}
        onClick={() => {
          setPresses(presses + 1);
          show(message, { tone: "success" });
        }}
      >
        Pin
      </Button>
      <output>{presses}</output>
    </>
  );
}

export function Middle() {
  return (
    <div style={{ padding: 96 }}>
      <Pin />
      <AnchoredToaster />
    </div>
  );
}

export function AtTheTop() {
  return (
    <div style={{ height: 3000 }}>
      <Pin message="Pinned to the top of the whole long list" />
      <AnchoredToaster />
    </div>
  );
}

export function InABoxThatScrolls() {
  return (
    <div style={{ padding: 96 }}>
      <section
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls needs the keyboard
        tabIndex={0}
        aria-label="List"
        style={{ height: 240, width: 320, overflowY: "auto" }}
      >
        <div style={{ height: 900, paddingTop: 112 }}>
          <Pin />
        </div>
      </section>
      <AnchoredToaster />
    </div>
  );
}

export function WithATooltip() {
  const { anchorRef, show } = useAnchoredToast<HTMLElement>({ timeout: 60_000 });
  return (
    <div style={{ padding: 96 }}>
      <IconButton
        ref={anchorRef}
        label="Pin"
        tooltipCloseOnPress={false}
        onClick={() => show("Pinned")}
      >
        P
      </IconButton>
      <AnchoredToaster />
    </div>
  );
}

export function InADialog() {
  return (
    <>
      <AnchoredToaster />
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Share</DialogTitle>
          <div>
            <Pin />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
