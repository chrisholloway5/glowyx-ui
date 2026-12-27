import { Front } from "@/components/front";
import { Part, Sheet } from "@/components/sheet";
import { pages, site } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.help);

const { forgotPassword, signIn, signUp, secondStepSetup, invite } = pages;

export default function HelpPage() {
  return (
    <Front>
      <Sheet
        page={pages.help}
        lead="Nothing is lost. Look for what is missing, and begin with that."
      >
        <Part id="password" title="The password">
          <p>
            <a href={forgotPassword.href}>Have a link sent to you</a>, and choose a new one. The
            link works for 30 minutes. Until you have used it, the old password still works.
          </p>
        </Part>
        <Part id="mail" title="The mail">
          <p>
            It can take five minutes. Look among the junk too, and whether you wrote the address
            right. We never tell a page whether an address has an account, so a slip in it isn’t
            pointed out to you.
          </p>
          <p>
            Is it the mail for a new account? <a href={pages.inbox.href}>Have it sent again</a>, or{" "}
            <a href={signUp.href}>sign up once more</a>: the last mail counts.
          </p>
        </Part>
        <Part id="phone" title="The phone with the codes">
          <p>
            <a href={signIn.href}>Sign in</a> with your password, and choose “Try another way”. One
            of your ten recovery codes lets you in. Afterwards{" "}
            <a href={secondStepSetup.href}>set up the new phone</a>.
          </p>
        </Part>
        <Part id="invitation" title="The invitation">
          <p>
            It works for seven days, and only for the address that it was sent to.{" "}
            <a href={invite.href}>Open it once more</a>, or ask whoever invited you for a new one.
            We can’t send you one.
          </p>
        </Part>
        <Part id="all" title="All of it">
          <p>
            Write to <a href={`mailto:${site.email}`}>{site.email}</a>. We answer to the address of
            the account alone, ask a few things that only you can know, and take two days for it: so
            nobody else gets in by asking nicely.
          </p>
          <p>
            <strong>We never ask you for your password or for a code.</strong> Whoever does isn’t
            from {site.name}.
          </p>
        </Part>
      </Sheet>
    </Front>
  );
}
