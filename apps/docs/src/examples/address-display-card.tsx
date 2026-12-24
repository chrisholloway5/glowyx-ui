import { AddressCard } from "glowyx-ui";

export default function AddressDisplayCard() {
  return (
    <AddressCard
      title="Billing address"
      className="w-full max-w-xs"
      copyable
      locale="en"
      address={{
        company: "Moreau et Filles",
        name: "Lucie Moreau",
        line1: "18 rue des Tanneurs",
        postalCode: "37000",
        city: "Tours",
        country: "FR",
      }}
    />
  );
}
