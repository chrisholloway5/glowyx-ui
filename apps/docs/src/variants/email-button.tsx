import { EmailButton, EmailFrame } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type emailButton from "../content/items/email-button.ts";

export default function EmailButtonVariant(props: CombinationOf<typeof emailButton>) {
  return (
    <EmailFrame title="Your order" variant="plain" width={280} className="w-64">
      <EmailButton href="https://alder.example/orders/7" space={0} {...props}>
        See your order
      </EmailButton>
    </EmailFrame>
  );
}
