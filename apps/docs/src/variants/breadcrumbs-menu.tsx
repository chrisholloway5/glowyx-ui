import { BreadcrumbsTrail } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type breadcrumbsMenu from "../content/items/breadcrumbs-menu.ts";

const trail = [
  { label: "Files", href: "#files" },
  { label: "Projects", href: "#projects" },
  { label: "Museum", href: "#museum" },
  { label: "Photographs", href: "#photographs" },
  { label: "Opening night" },
];

export default function BreadcrumbsMenuVariant({
  separator,
  size,
  fold,
}: CombinationOf<typeof breadcrumbsMenu>) {
  return (
    <div className="w-64">
      <BreadcrumbsTrail
        items={trail}
        label={`${separator}, ${size}, ${fold}`}
        separator={separator}
        size={size}
        fold={fold}
      />
    </div>
  );
}
