import {
  NavList,
  NavListBadge,
  NavListGroup,
  NavListIcon,
  NavListItem,
  NavListLink,
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "glowyx-ui";
import {
  Boxes,
  ChartNoAxesColumn,
  House,
  type LucideIcon,
  ReceiptText,
  Settings,
  Truck,
  Users,
} from "lucide-react";

const groups: { label: string; pages: [name: string, icon: LucideIcon, count?: number][] }[] = [
  {
    label: "Shop",
    pages: [
      ["Overview", House],
      ["Orders", ReceiptText, 8],
      ["Products", Boxes],
    ],
  },
  {
    label: "Customers",
    pages: [
      ["People", Users],
      ["Deliveries", Truck],
    ],
  },
  {
    label: "Office",
    pages: [
      ["Reports", ChartNoAxesColumn],
      ["Settings", Settings],
    ],
  },
];

export default function SidebarBasic() {
  return (
    // On a page of its own the provider needs no classes: it is as tall as the window.
    <SidebarProvider className="h-112 min-h-0 overflow-clip rounded-lg border border-border">
      <Sidebar label="Shop">
        <SidebarHeader className="px-5 pt-4 font-semibold">Harbour Books</SidebarHeader>
        <SidebarContent>
          <NavList label="Pages">
            {groups.map(({ label, pages }) => (
              <NavListGroup key={label} label={label}>
                {pages.map(([name, Icon, count]) => (
                  <NavListItem key={name}>
                    <NavListLink href="#" current={name === "Orders"}>
                      <NavListIcon>
                        <Icon />
                      </NavListIcon>
                      {name}
                      {count && <NavListBadge value={count} label={`${count} open`} />}
                    </NavListLink>
                  </NavListItem>
                ))}
              </NavListGroup>
            ))}
          </NavList>
        </SidebarContent>
        <SidebarRail />
      </Sidebar>
      <main className="min-w-0 flex-1 overflow-y-auto p-4">
        <div className="flex items-center gap-2">
          <SidebarTrigger size="sm" className="-ms-2" />
          <h3 className="font-semibold text-lg">Orders</h3>
        </div>
        <p className="mt-3 max-w-prose text-muted-foreground text-sm">
          Eight orders are waiting to be packed. The next collection is today at four.
        </p>
      </main>
    </SidebarProvider>
  );
}
