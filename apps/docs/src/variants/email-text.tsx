import { EmailFrame, EmailLink, EmailText } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type emailText from "../content/items/email-text.ts";

export default function EmailTextVariant({ size, tone }: CombinationOf<typeof emailText>) {
  return (
    <EmailFrame title="Your order" variant="plain" width={280}>
      <EmailText size={size} tone={tone} space={0}>
        It arrives on Friday. <EmailLink href="https://alder.example/orders/7">See it</EmailLink>
      </EmailText>
    </EmailFrame>
  );
}
