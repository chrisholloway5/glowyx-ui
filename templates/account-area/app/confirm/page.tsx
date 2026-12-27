import { Confirm } from "@/components/confirm";
import { Front } from "@/components/front";
import { HideSecret } from "@/components/hide-secret";
import { Doorway } from "@/components/house";
import { Letterbox } from "@/components/things";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.confirm);

export default function ConfirmPage() {
  return (
    <Front>
      <HideSecret />
      <Doorway beside={<Letterbox />}>
        <Confirm />
      </Doorway>
    </Front>
  );
}
