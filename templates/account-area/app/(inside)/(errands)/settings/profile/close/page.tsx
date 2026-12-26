import { CloseAccount } from "@/components/close-account";
import { Doorway } from "@/components/house";
import { NewKey } from "@/components/things";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.closeAccount);

export default function CloseAccountPage() {
  return (
    <Doorway beside={<NewKey />}>
      <CloseAccount />
    </Doorway>
  );
}
