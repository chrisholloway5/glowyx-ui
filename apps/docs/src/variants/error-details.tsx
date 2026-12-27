import { ErrorDetails } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/error-details.ts";

const send = () => {};

export default function ErrorDetailsVariant({ size, actions, open }: CombinationOf<typeof entry>) {
  return (
    <ErrorDetails
      className="w-full max-w-sm"
      size={size}
      code="4F2A"
      error="The list couldn't be read"
      onSend={actions === "send" ? send : undefined}
      defaultOpen={open === "yes"}
    />
  );
}
