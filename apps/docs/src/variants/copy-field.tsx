import { CopyField } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type copyField from "../content/items/copy-field.ts";

const link = "https://example.com/join/quiet-harbour-27";

export default function CopyFieldVariant({
  content,
  size,
  variant,
  lines,
  state,
}: CombinationOf<typeof copyField>) {
  const isSecret = content === "secret";
  return (
    <CopyField
      label={isSecret ? "API key" : "link"}
      value={
        isSecret
          ? "sk_example_71c0be2d9a834f2a"
          : lines === "wrapped"
            ? `${link}?from=mail&team=accounts`
            : link
      }
      secret={isSecret}
      wrap={lines === "wrapped"}
      size={size}
      variant={variant}
      defaultRevealed={state === "revealed"}
      hideAfter={Number.POSITIVE_INFINITY}
      disabled={state === "disabled"}
      className="w-64"
    />
  );
}
