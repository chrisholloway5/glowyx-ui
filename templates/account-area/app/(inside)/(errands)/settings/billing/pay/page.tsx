import { Doorway } from "@/components/house";
import { PayBill } from "@/components/pay-bill";
import { Letterbox } from "@/components/things";
import { pages } from "@/content/site";
import { metadataOf } from "@/lib/metadata";

export const metadata = metadataOf(pages.payBill);

export default function PayBillPage() {
  return (
    <Doorway isTall beside={<Letterbox />}>
      <PayBill />
    </Doorway>
  );
}
