import { AccessListLink } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/access-list-link.ts";

export default function AccessListLinkVariant(props: CombinationOf<typeof entry>) {
  return (
    <div className="w-80 max-w-full">
      <AccessListLink
        {...props}
        onLinkChange={() => {}}
        link={{ right: "view", url: "https://example.com/share/plan" }}
        rights={[{ id: "view", label: "Can view" }]}
      />
    </div>
  );
}
