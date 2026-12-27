import { DoubleEntryWarning } from "glowyx-ui";

export default function DoubleEntryWarningOpenTheOld() {
  return (
    <DoubleEntryWarning
      matches={[
        {
          id: "41",
          title: "Invoice 2041 to Nordwind",
          href: "#invoice-2041",
          detail: "1,200 € of 3 May",
          alike: ["same number", "same amount"],
          sure: true,
        },
      ]}
    />
  );
}
