import { Front } from "@/components/front";
import { Doorway } from "@/components/house";
import { SecondStep } from "@/components/second-step";
import { Phone } from "@/components/things";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.secondStep);

export default function SecondStepPage() {
  return (
    <Front>
      <Doorway beside={<Phone />}>
        <SecondStep />
      </Doorway>
    </Front>
  );
}
