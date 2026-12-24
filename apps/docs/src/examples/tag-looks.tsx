import { Tag, TagGroup } from "glowyx-ui";
import { LeafIcon, SproutIcon, TriangleAlertIcon } from "lucide-react";

const variants = ["soft", "outline", "solid"] as const;

export default function TagLooks() {
  return (
    <div className="flex flex-col gap-3">
      {variants.map((variant) => (
        <TagGroup key={variant} label={`Plant care, ${variant}`} variant={variant}>
          <Tag>Indoors</Tag>
          <Tag tone="brand" icon={<SproutIcon />}>
            New
          </Tag>
          <Tag tone="success" icon={<LeafIcon />}>
            Easy
          </Tag>
          <Tag tone="warning" icon={<TriangleAlertIcon />}>
            Keep from pets
          </Tag>
        </TagGroup>
      ))}
    </div>
  );
}
