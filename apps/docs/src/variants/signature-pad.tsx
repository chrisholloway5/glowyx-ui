import { Field, type Signature, SignaturePad } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type signaturePad from "../content/items/signature-pad.ts";

const path =
  "M4 40c10-26 20-38 24-32s-14 40-8 40 14-20 20-20-4 18 2 18 12-18 18-18-4 18 4 18 12-22 20-36c4-8-6 34 0 36s14-18 20-18-2 18 6 18 22-14 34-12";
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="150" height="54" viewBox="0 0 150 54"><path fill="none" stroke="#18181b" stroke-width="2.5" stroke-linecap="round" d="${path}"/></svg>`;

export default function SignaturePadVariant({
  mode,
  size,
  variant,
  state,
}: CombinationOf<typeof signaturePad>) {
  const signature: Signature = { type: mode, svg, name: "Ada Hill" };
  return (
    <Field invalid={state === "invalid"} className="w-72">
      <SignaturePad
        modes={[mode]}
        size={size}
        variant={variant}
        defaultValue={state === "signed" || state === "read-only" ? signature : null}
        disabled={state === "disabled"}
        readOnly={state === "read-only"}
      />
    </Field>
  );
}
