import { DiffViewer } from "glowyx-ui";

const before = `You may cancel within 14 days of your order. We refund the full price to the card you paid with.

Tickets for a single day can't be changed.`;

const after = `You may cancel within 30 days of your order. We refund the full price, less the booking fee, to the card you paid with.

Tickets for a single day can be moved to another day once.`;

export default function DiffViewerProse() {
  return (
    <DiffViewer
      before={before}
      after={after}
      title="Cancelling a booking"
      prose
      className="max-w-2xl"
    />
  );
}
