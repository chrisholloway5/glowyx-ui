import {
  NavList,
  NavListIcon,
  NavListItem,
  NavListLink,
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarProvider,
  SidebarTrigger,
} from "glowyx-ui";
import { FileText, Images, Trash2 } from "lucide-react";

const details = [
  ["Kind", "Letter"],
  ["Written by", "Tomas Lindqvist"],
  ["Changed", "3 March, 14:20"],
  ["Length", "2 pages"],
];

export default function SidebarTwoSides() {
  return (
    <SidebarProvider className="h-96 min-h-0 overflow-clip rounded-lg border border-border">
      <Sidebar label="Folders" width="12rem">
        <SidebarContent>
          <NavList label="Folders">
            {[
              { name: "Letters", icon: FileText },
              { name: "Pictures", icon: Images },
              { name: "Bin", icon: Trash2 },
            ].map(({ name, icon: Icon }) => (
              <NavListItem key={name}>
                <NavListLink href="#" current={name === "Letters"}>
                  <NavListIcon>
                    <Icon />
                  </NavListIcon>
                  {name}
                </NavListLink>
              </NavListItem>
            ))}
          </NavList>
        </SidebarContent>
      </Sidebar>
      <main className="min-w-0 flex-1 overflow-y-auto p-4">
        <div className="flex items-center gap-2">
          <SidebarTrigger size="sm" label="Toggle folders" className="-ms-2" />
          <h3 className="min-w-0 flex-1 font-semibold text-lg">To the harbour office</h3>
          <SidebarTrigger size="sm" sidebar="details" label="Toggle details" className="-me-2" />
        </div>
        <p className="mt-3 max-w-prose text-sm">
          Thank you for the berth on the east quay. We arrive on the evening tide and need water and
          power for four nights.
        </p>
      </main>
      <Sidebar name="details" side="end" label="Details" width="14rem">
        <SidebarHeader className="px-4 pt-4 font-semibold text-sm">Details</SidebarHeader>
        <SidebarContent className="px-4">
          <dl className="grid gap-3 text-sm">
            {details.map(([term, value]) => (
              <div key={term}>
                <dt className="text-muted-foreground text-xs">{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  );
}
