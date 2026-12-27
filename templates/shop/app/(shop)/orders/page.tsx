import { MyOrders } from "@/components/my-orders";
import { pages } from "@/content/pages";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.orders);

export default function MyOrdersPage() {
  return <MyOrders />;
}
