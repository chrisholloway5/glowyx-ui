import { QrCode } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/qr-code.ts";

const noop = () => {};

export default function QrCodeVariant({ state, ...look }: CombinationOf<typeof item>) {
  return (
    <QrCode
      {...look}
      state={state}
      // So long that each level needs a larger code than the one before.
      value="https://example.com/tickets/2026/summer-concert/a17"
      label="Code of the ticket"
      size={144}
      onRefresh={state === "expired" ? noop : undefined}
    />
  );
}
