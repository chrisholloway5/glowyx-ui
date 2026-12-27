import { Doorway } from "@/components/house";
import { SecondStepSetup } from "@/components/second-step-setup";
import { Phone } from "@/components/things";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.secondStepSetup);

export default function SecondStepSetupPage() {
  return (
    <Doorway beside={<Phone />} isWide>
      <SecondStepSetup />
    </Doorway>
  );
}
