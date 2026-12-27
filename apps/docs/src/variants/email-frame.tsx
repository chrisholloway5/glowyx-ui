import { EmailFrame, EmailHeading, EmailSection, EmailText } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type emailFrame from "../content/items/email-frame.ts";

export default function EmailFrameVariant({
  variant,
  mode,
  width,
}: CombinationOf<typeof emailFrame>) {
  return (
    <EmailFrame title="Your order" variant={variant} mode={mode} width={width} className="w-full">
      <EmailSection>
        <EmailHeading level={3}>Your bread is on its way</EmailHeading>
        <EmailText>It arrives on Friday, before noon.</EmailText>
      </EmailSection>
    </EmailFrame>
  );
}
