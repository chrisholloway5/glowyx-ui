import { Callout } from "glowyx-ui";
import { Front } from "@/components/front";
import { Part, Sheet } from "@/components/sheet";
import { pages, site } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.privacy);

export default function PrivacyPage() {
  return (
    <Front>
      <Sheet page={pages.privacy}>
        <Callout tone="info">
          This is a sample and no legal advice. What it says of these pages is true of them as they
          come. What your own services keep has to be added by you.
        </Callout>
        <Part id="cookies" title="In your browser">
          <ul>
            <li>
              A cookie that says that you are signed in. It ends when you close the browser and
              after half an hour without a sign of you, or after 30 days if you have ticked “Stay
              signed in”.
            </li>
            <li>
              A cookie that knows this browser again after a second step, for 30 days, and one for
              each errand under way: a sign-up, a new password, an invitation. They end with it.
            </li>
            <li>
              How you want the pages to look, and how dates and times are written for you. This lies
              in the storage of the browser. It is on our server too if you keep it for all your
              devices.
            </li>
          </ul>
          <p>
            None of it follows you to other sites, and there is nothing here that counts visitors.
          </p>
        </Part>
        <Part id="server" title="On our server">
          <p>
            Your name, your address and what you write into your profile. Of your password only a
            mark from which nobody can work it out. Of each sign-in the device, the rough place and
            the network address, for 90 days, so that you can see whether it was you.
          </p>
        </Part>
        <Part id="others" title="Who else sees it">
          <p>
            The people of your place see your name, your picture, your address, what you may do,
            when you were last here and which keys you have. Guests see that of the owners alone.
            Whether you use a second step is seen by those who look after the members. Whoever takes
            care of our mails and of the payments gets what that needs, and no more. We never see
            the number of a card.
          </p>
        </Part>
        <Part id="rights" title="What you can ask for">
          <p>
            Change what is wrong in your <a href={pages.profile.href}>profile</a>, or{" "}
            <a href={pages.closeAccount.href}>close your account</a>: we delete it within 30 days.
            For a copy of everything write to <a href={`mailto:${site.email}`}>{site.email}</a>.
          </p>
        </Part>
      </Sheet>
    </Front>
  );
}
