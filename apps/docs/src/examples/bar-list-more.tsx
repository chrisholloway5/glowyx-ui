import { BarList } from "glowyx-ui";

const words =
  "boots, rain jacket, tent, sleeping bag, stove, backpack, headlamp, map, compass, water bottle, gloves, hat, socks, rope, helmet, first aid kit, sunglasses, poles, mat, dry bag, lantern, knife, towel, whistle, repair kit, gaiters, thermos, hammock, cup, matches";

const searches = words.split(", ").map((name, i) => ({ name, value: Math.round(900 / (i + 1)) }));

export default function BarListMore() {
  return (
    <BarList
      data={searches}
      max={5}
      size="sm"
      label="Searches in the shop"
      locale="en-US"
      className="w-full max-w-sm"
    />
  );
}
