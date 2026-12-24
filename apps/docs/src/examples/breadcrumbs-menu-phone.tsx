import { BreadcrumbsTrail } from "glowyx-ui";

// Make the window narrower than 640px: only the link back to Orders stays.
export default function BreadcrumbsMenuPhone() {
  return (
    <div className="w-full max-w-lg">
      <BreadcrumbsTrail
        items={[
          { label: "Shop", href: "#shop" },
          { label: "Orders", href: "#orders" },
          { label: "Order 5306" },
        ]}
      />
      <h2 className="mt-2 font-semibold text-2xl">Order 5306</h2>
      <p className="mt-1 text-muted-foreground text-sm">Two chairs, sent on 21 December</p>
    </div>
  );
}
