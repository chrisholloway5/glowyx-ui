import { RegionPicker } from "glowyx-ui";

const regions = [
  { country: "GB", languages: ["en"], currencies: ["GBP"], href: "#uk" },
  { country: "DE", languages: ["de", "en"], currencies: ["EUR"], href: "#de" },
  { country: "CH", languages: ["de", "fr", "it"], currencies: ["CHF"], href: "#ch" },
  { country: "PT", languages: ["pt-PT", "en"], currencies: ["EUR"], href: "#pt" },
  { country: "JP", languages: ["ja"], currencies: ["JPY"], href: "#jp" },
  { country: "EG", languages: ["ar", "en"], currencies: ["EGP"], href: "#eg" },
];

export default function RegionPickerLinks() {
  return (
    <RegionPicker
      variant="dialog"
      regions={regions}
      first={["GB"]}
      locale="en"
      defaultValue={{ country: "GB", language: "en", currency: "GBP" }}
      labels={{ title: "Choose your shop" }}
    />
  );
}
