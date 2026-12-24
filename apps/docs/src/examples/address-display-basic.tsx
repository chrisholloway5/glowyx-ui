import { AddressDisplay } from "glowyx-ui";

const addresses = [
  {
    name: "Hedwig Lindner",
    line1: "Kastanienallee 12",
    postalCode: "10435",
    city: "Berlin",
    country: "DE",
  },
  {
    name: "Tom Ashby",
    line1: "4 Quayside Row",
    postalCode: "BS1 4ST",
    city: "Bristol",
    country: "GB",
  },
  {
    name: "Rosa Delgado",
    line1: "2150 Juniper Street",
    line2: "Apt 7",
    postalCode: "80205",
    city: "Denver",
    region: "Colorado",
    country: "US",
  },
  {
    name: "Lucie Moreau",
    line1: "18 rue des Tanneurs",
    postalCode: "37000",
    city: "Tours",
    country: "FR",
  },
  {
    name: "佐藤 葵",
    line1: "若葉町2-8-5",
    postalCode: "980-0811",
    city: "仙台市",
    region: "宮城県",
    country: "JP",
  },
  {
    name: "ليلى منصور",
    line1: "12 شارع النخيل",
    postalCode: "11511",
    city: "القاهرة",
    country: "EG",
  },
];

export default function AddressDisplayBasic() {
  return (
    <div className="grid w-full max-w-2xl grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-8">
      {addresses.map((address) => (
        <AddressDisplay key={address.country} address={address} locale="en" />
      ))}
    </div>
  );
}
