import { AddressForm } from "glowyx-ui";

export default function AddressFormBasic() {
  return (
    <AddressForm
      className="w-full max-w-lg"
      legend="Delivery address"
      name="shipping"
      autoComplete="shipping"
      defaultValue={{ country: "US" }}
      first={["US", "CA", "GB", "DE", "JP"]}
    />
  );
}
