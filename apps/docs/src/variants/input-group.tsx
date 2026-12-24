import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
  Spinner,
} from "glowyx-ui";
import { Link, Paperclip } from "lucide-react";
import type { CombinationOf } from "../content/item.ts";
import type inputGroup from "../content/items/input-group.ts";

export default function InputGroupVariant({
  size,
  variant,
  addon,
  state,
}: CombinationOf<typeof inputGroup>) {
  const bar = addon === "top bar" || addon === "bottom bar";
  const icon = state === "loading" ? <Spinner /> : <Link aria-hidden="true" />;
  const control = {
    "aria-label": "Link",
    "aria-invalid": state === "invalid" || undefined,
    placeholder: "your-shop",
    defaultValue: state === "filled" || state === "read-only" ? "plum-stall" : undefined,
  };
  return (
    <InputGroup
      size={size}
      variant={variant}
      disabled={state === "disabled"}
      readOnly={state === "read-only"}
      className="w-60"
    >
      {addon === "top bar" && (
        <InputGroupAddon align="top" divided>
          <InputGroupText>Message</InputGroupText>
        </InputGroupAddon>
      )}
      {(addon === "icon start" || addon === "both sides") && (
        <InputGroupAddon>
          <Link aria-hidden="true" />
        </InputGroupAddon>
      )}
      {addon === "text start" && (
        <InputGroupAddon>
          <InputGroupText>https://</InputGroupText>
        </InputGroupAddon>
      )}
      {bar ? <InputGroupTextarea {...control} /> : <InputGroupInput {...control} />}
      {(addon === "icon end" || (addon === "both sides" && state === "loading")) && (
        <InputGroupAddon align="end">{icon}</InputGroupAddon>
      )}
      {(addon === "text end" || (addon === "both sides" && state !== "loading")) && (
        <InputGroupAddon align="end">
          <InputGroupText>.com</InputGroupText>
        </InputGroupAddon>
      )}
      {addon === "button end" && (
        <InputGroupAddon align="end">
          <InputGroupButton>Check</InputGroupButton>
        </InputGroupAddon>
      )}
      {addon === "bottom bar" && (
        <InputGroupAddon align="bottom">
          <InputGroupButton iconOnly aria-label="Attach a file">
            <Paperclip aria-hidden="true" />
          </InputGroupButton>
          <InputGroupButton variant="default" className="ms-auto">
            Send
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}
