import { Front } from "@/components/front";
import { HideSecret } from "@/components/hide-secret";
import { Doorway } from "@/components/house";
import { Invitation } from "@/components/invitation";
import { Bells } from "@/components/things";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.invite);

export default function InvitePage() {
  return (
    <Front>
      <HideSecret />
      <Doorway isTall beside={<Bells />}>
        <Invitation />
      </Doorway>
    </Front>
  );
}
