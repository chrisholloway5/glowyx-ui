import { Doorway } from "@/components/house";
import { RecoveryCodes } from "@/components/second-step-setup";
import { Pot } from "@/components/things";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.recoveryCodes);

export default function RecoveryCodesPage() {
  return (
    <Doorway beside={<Pot />}>
      <RecoveryCodes />
    </Doorway>
  );
}
