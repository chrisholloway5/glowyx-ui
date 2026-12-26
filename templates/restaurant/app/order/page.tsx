import { MoneyProvider } from "glowyx-ui";
import { OrderDesk } from "@/components/order-desk";
import { money } from "@/content/house";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.order);

export default function Order() {
  return (
    <MoneyProvider {...money}>
      <OrderDesk />
    </MoneyProvider>
  );
}
