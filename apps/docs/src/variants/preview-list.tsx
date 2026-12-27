import { PreviewList, PreviewListItem } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type previewList from "../content/items/preview-list.ts";

const days = [
  { name: "Friday", place: "Harbour", sky: "linear-gradient(#33507f, #e59a7c)" },
  { name: "Saturday", place: "Old town", sky: "linear-gradient(#7fa8c4, #dcebf5)" },
  { name: "Sunday", place: "Island", sky: "linear-gradient(#4d7d5b, #cfe0d2)" },
];

/** The plainest one twice in a narrow place, where `narrow` can be told, and the others in a wide one. */
export default function PreviewListVariant({
  place,
  size,
  narrow,
}: CombinationOf<typeof previewList>) {
  const isNarrow = place === "pointer" && size === "md";
  return (
    <PreviewList
      place={place}
      size={size}
      narrow={narrow}
      width={200}
      aria-label={`The weekend, ${place}, ${size}, ${narrow}`}
      className={isNarrow ? "w-72" : "w-176 max-w-full"}
    >
      {days.map(({ name, place, sky }) => (
        <PreviewListItem
          key={name}
          href={`#${name.toLowerCase()}`}
          preview={<div className="size-full" style={{ backgroundImage: sky }} />}
        >
          {name}
          <span className="text-base text-muted-foreground">{place}</span>
        </PreviewListItem>
      ))}
    </PreviewList>
  );
}
