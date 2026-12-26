import { EmailFacts, EmailFrame, EmailLines, EmailTotals } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type emailLines from "../content/items/email-lines.ts";

const money = { currency: "EUR", locale: "en-IE" } as const;
const picture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 56 56"><path fill="#dfe8e2" d="M0 0h56v56H0z"/><circle cx="28" cy="28" r="14" fill="#5b7f6c"/></svg>',
)}`;

export default function EmailLinesVariant({ image, facts }: CombinationOf<typeof emailLines>) {
  return (
    <EmailFrame title="Your order" variant="plain" width={320} className="w-80 max-w-full">
      <EmailFacts
        columns={facts === "two columns" ? 2 : 1}
        width={320}
        facts={[
          { label: "Order", value: "2041" },
          { label: "Placed on", value: "3 March" },
        ]}
      />
      <EmailLines
        {...money}
        items={[
          {
            name: "Linen shirt",
            detail: "Size M",
            quantity: 2,
            total: "88.00",
            image: image === "yes" ? picture : undefined,
          },
        ]}
      />
      <EmailTotals
        {...money}
        space={0}
        rows={[{ label: "Total", amount: "88.00", strong: true }]}
      />
    </EmailFrame>
  );
}
