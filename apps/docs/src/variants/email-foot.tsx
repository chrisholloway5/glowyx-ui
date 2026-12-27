import { EmailFoot, EmailFrame } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type emailFoot from "../content/items/email-foot.ts";

export default function EmailFootVariant({ kind, align }: CombinationOf<typeof emailFoot>) {
  return (
    <EmailFrame title="Your order" variant="plain" width={360} className="w-full">
      <EmailFoot
        kind={kind}
        align={align}
        sender={{ name: "Alder Bakery", address: "4 Mill Lane, Brindlemoor" }}
        reason={
          kind === "news"
            ? "You get this because you signed up."
            : "This is about your order of 1 April."
        }
        {...(kind === "news" && { unsubscribe: "https://alder.example/unsubscribe?id=7" })}
      />
    </EmailFrame>
  );
}
