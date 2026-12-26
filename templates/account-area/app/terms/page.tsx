import { Callout } from "glowyx-ui";
import { Front } from "@/components/front";
import { Part, Sheet } from "@/components/sheet";
import { pages, site } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.terms);

export default function TermsPage() {
  return (
    <Front>
      <Sheet page={pages.terms}>
        <Callout tone="info">
          This is a sample and no legal advice. Put your own terms here before anybody signs up.
        </Callout>
        <Part id="account" title="Your account">
          <p>
            An account belongs to one person. Keep your password to yourself, and tell us when you
            think that somebody else knows it.
          </p>
        </Part>
        <Part id="place" title="Your place">
          <p>
            Whoever makes a place owns it, and can share that with others. The owners say who comes
            in, what each may do, and which plan it has.
          </p>
        </Part>
        <Part id="money" title="What it costs">
          <p>
            Up to five people pay nothing. Every other plan is paid in advance, and you see the sum
            before you say yes. You can end it on any day, and it then runs until the end of what is
            paid.
          </p>
        </Part>
        <Part id="end" title="The end">
          <p>
            You can close your account at any time. We may close one that harms others, and say so
            14 days before, unless waiting would do more harm.
          </p>
        </Part>
      </Sheet>
    </Front>
  );
}
