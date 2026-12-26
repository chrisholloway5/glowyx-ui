import { Front } from "@/components/front";
import { Doorway } from "@/components/house";
import { Inbox } from "@/components/inbox";
import { Letterbox } from "@/components/things";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.inbox);

export default function InboxPage() {
  return (
    <Front>
      <Doorway beside={<Letterbox />}>
        <Inbox />
      </Doorway>
    </Front>
  );
}
