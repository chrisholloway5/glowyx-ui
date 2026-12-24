import { BarList } from "glowyx-ui";

const pages = [
  { name: "Home", value: 4210 },
  { name: "Pricing", value: 2380 },
  { name: "How to install it on a computer without the internet", value: 1640 },
  { name: "Changelog", value: 910 },
  { name: "Contact", value: 320 },
];

export default function BarListBasic() {
  return (
    <BarList
      data={pages}
      share
      label="Top pages"
      showLabel
      locale="en-US"
      className="w-full max-w-md"
    />
  );
}
