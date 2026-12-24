import { FieldTrigger, FieldTriggerValue } from "glowyx-ui";
import { TagIcon } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type fieldTrigger from "../content/items/field-trigger.ts";

export default function FieldTriggerVariant({
  size,
  variant,
  content,
  state,
}: CombinationOf<typeof fieldTrigger>) {
  return (
    <FieldTrigger
      aria-label="Topic"
      className="w-56 max-w-full"
      size={size}
      variant={variant}
      placeholder="Choose a topic"
      icon={content === "icon and text" && <TagIcon />}
      showClear={state === "default"}
      invalid={state === "invalid"}
      disabled={state === "disabled"}
      readOnly={state === "read-only"}
      // As a trigger says it whose popup is open. The focus is in there then.
      {...(state === "open" && { "data-popup-open": "", tabIndex: -1 })}
    >
      {content === "chips" ? (
        <FieldTriggerValue chips={["Travel", "Food", "Music", "Film"]} />
      ) : (
        <FieldTriggerValue>{state !== "placeholder" && "Travel"}</FieldTriggerValue>
      )}
    </FieldTrigger>
  );
}
