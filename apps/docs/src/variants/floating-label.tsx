import { FloatingField, Input, NativeSelect, NativeSelectOption, Textarea } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type floatingLabel from "../content/items/floating-label.ts";

export default function FloatingLabelVariant({
  variant,
  size,
  fill,
  control,
  state,
}: CombinationOf<typeof floatingLabel>) {
  const filled = state !== "empty";
  return (
    <div className="w-56">
      <FloatingField
        label={control === "select" ? "Country" : control === "input" ? "Name" : "Note"}
        variant={variant}
        size={size}
        fill={fill}
        invalid={state === "invalid" || undefined}
        disabled={state === "disabled"}
      >
        {control === "input" ? (
          <Input
            defaultValue={filled ? "Ines Duarte" : undefined}
            readOnly={state === "read-only"}
          />
        ) : control === "textarea" ? (
          <Textarea
            defaultValue={filled ? "Leave it at the door." : undefined}
            readOnly={state === "read-only"}
          />
        ) : (
          <NativeSelect placeholder="Choose" defaultValue={filled ? "pt" : undefined}>
            <NativeSelectOption value="pt">Portugal</NativeSelectOption>
          </NativeSelect>
        )}
      </FloatingField>
    </div>
  );
}
