import { GiveBack } from "@/components/give-back";
import { pages } from "@/content/pages";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.giveBack);

export default function GiveBackPage() {
  return <GiveBack />;
}
