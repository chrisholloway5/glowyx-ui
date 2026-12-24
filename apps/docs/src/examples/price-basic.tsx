import { Price } from "glowyx-ui";

export default function PriceBasic() {
  return (
    <div className="flex flex-col gap-1">
      <p className="font-medium text-sm">Oak stool, 45 cm</p>
      <Price value={89} currency="EUR" locale="en-IE" />
    </div>
  );
}
