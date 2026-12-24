import { DescriptionItem, DescriptionList, DescriptionTerm, DescriptionValue } from "glowyx-ui";

export default function DescriptionListReceipt() {
  return (
    <DescriptionList layout="between" lines aria-label="Receipt" className="max-w-sm">
      <DescriptionItem>
        <DescriptionTerm>2 loaves of rye bread</DescriptionTerm>
        <DescriptionValue>£8.40</DescriptionValue>
      </DescriptionItem>
      <DescriptionItem>
        <DescriptionTerm>Delivery</DescriptionTerm>
        <DescriptionValue>£3.00</DescriptionValue>
      </DescriptionItem>
      <DescriptionItem>
        <DescriptionTerm>VAT</DescriptionTerm>
        <DescriptionValue>£0.60</DescriptionValue>
      </DescriptionItem>
      <DescriptionItem className="font-semibold">
        <DescriptionTerm className="text-foreground">Total</DescriptionTerm>
        <DescriptionValue>£12.00</DescriptionValue>
      </DescriptionItem>
    </DescriptionList>
  );
}
