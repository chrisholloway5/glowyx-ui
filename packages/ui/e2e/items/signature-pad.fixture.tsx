import { type Signature, SignaturePad, type SignaturePadHandle } from "glowyx-ui";
import { createRef } from "react";
import { createRoot } from "react-dom/client";

const pad = createRef<SignaturePadHandle>();
const given: (Signature | null)[] = [];
Object.assign(window, { pad, given });

createRoot(document.getElementById("root") as HTMLElement).render(
  <form style={{ padding: 16, height: 3000 }}>
    <SignaturePad
      name="signature"
      modes={["draw", "type", "upload"]}
      actionsRef={pad}
      onValueChange={(value) => given.push(value)}
    />
  </form>,
);
