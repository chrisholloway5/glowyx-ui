import { ResizableTextarea } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/resizable-textarea.ts";

export default function ResizableTextareaVariant({
  size,
  variant,
  resize,
  parts,
  state,
}: CombinationOf<typeof item>) {
  return (
    <ResizableTextarea
      aria-label="Note"
      size={size}
      variant={variant}
      resize={resize === "handle" || resize === "both" ? "vertical" : "none"}
      autoGrow={resize === "grows" || resize === "both"}
      minRows={2}
      defaultValue={
        state === "default"
          ? undefined
          : "Leave it with the neighbour.\nRing twice.\nThe dog is kind."
      }
      placeholder="Where to leave it"
      aria-invalid={state === "invalid" || undefined}
      disabled={state === "disabled"}
      readOnly={state === "read-only"}
      toolbar={parts === "toolbar" ? <span className="px-1">Delivery</span> : undefined}
      footer={parts === "footer" ? <span className="px-1">Seen by the driver</span> : undefined}
      className="w-60"
    />
  );
}
