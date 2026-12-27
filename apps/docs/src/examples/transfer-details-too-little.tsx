import { TransferDetails } from "glowyx-ui";

export default function TransferDetailsTooLittle() {
  return (
    <TransferDetails
      className="max-w-2xl"
      name="Lindenhof Garden Supplies"
      iban="DE89 3704 0044 0532 0130 00"
      amount="64.90"
      status="short"
      received="50.00"
      currency="EUR"
      locale="en-IE"
      reference="Order 20417"
    />
  );
}
