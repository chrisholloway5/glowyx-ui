import { FollowOrder } from "@/components/follow-order";
import { pages } from "@/content/pages";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.order);

export default function FollowOrderPage() {
  return <FollowOrder />;
}
