import { EmailCode, EmailFrame } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type emailCode from "../content/items/email-code.ts";

export default function EmailCodeVariant(props: CombinationOf<typeof emailCode>) {
  return (
    <EmailFrame title="Your code" variant="plain" width={300} className="w-72">
      <EmailCode code="481920" minutes={10} space={0} {...props} />
    </EmailFrame>
  );
}
