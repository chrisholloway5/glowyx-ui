import { DeliveryCosts } from "@/components/delivery-costs";
import { pages } from "@/content/pages";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.delivery);

export default function Delivery() {
  return <DeliveryCosts />;
}
