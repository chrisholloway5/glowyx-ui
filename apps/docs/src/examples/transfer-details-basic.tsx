import { TransferDetails } from "glowyx-ui";

export default function TransferDetailsBasic() {
  return (
    <TransferDetails
      className="max-w-2xl"
      name="Lindenhof Garden Supplies"
      iban="DE89 3704 0044 0532 0130 00"
      amount="64.90"
      currency="EUR"
      locale="en-IE"
      reference="Order 20417"
      due="2027-06-14"
    />
  );
}
