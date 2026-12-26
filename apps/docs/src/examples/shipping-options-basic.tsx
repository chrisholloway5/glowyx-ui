import { ShippingOptions } from "glowyx-ui";

export default function ShippingOptionsBasic() {
  return (
    <ShippingOptions
      className="max-w-md"
      currency="EUR"
      timeZone="Europe/Vienna"
      defaultValue="standard"
      options={[
        { value: "express", title: "Express", arrives: "2027-01-05", price: "9.90" },
        {
          value: "standard",
          title: "Standard",
          arrives: ["2027-01-06", "2027-01-08"],
          price: "4.90",
        },
        {
          value: "green",
          title: "By bicycle",
          arrives: "2027-01-07",
          price: 0,
          was: "3.90",
          note: "Only within Graz",
        },
      ]}
    />
  );
}
