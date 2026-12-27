import { EndPlan } from "@/components/end-plan";
import { Doorway } from "@/components/house";
import { NewKey } from "@/components/things";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.endPlan);

export default function EndPlanPage() {
  return (
    <Doorway isTall beside={<NewKey />}>
      <EndPlan />
    </Doorway>
  );
}
