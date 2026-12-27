import { TransferDetails } from "glowyx-ui";

export default function TransferDetailsOtherCountries() {
  return (
    <TransferDetails
      className="max-w-lg"
      name="Hawthorn Pottery Ltd"
      amount="128.00"
      currency="GBP"
      locale="en-GB"
      rows={[
        { label: "Sort code", value: "12-34-56", copy: "123456" },
        { label: "Account number", value: "31926819" },
      ]}
      reference="HP-3308"
      due="2027-06-14"
    />
  );
}
