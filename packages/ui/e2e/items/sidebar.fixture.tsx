import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  NavList,
  NavListIcon,
  NavListItem,
  NavListLink,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  type SidebarProps,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "glowyx-ui";
import type { CSSProperties, ReactNode } from "react";

const names = ["Orders", "Deliveries", "Catalogue", "Customers"];

function Column({ foot = "Mira", ...props }: SidebarProps & { foot?: ReactNode }) {
  return (
    <Sidebar label="Shop" {...props}>
      <SidebarHeader>Harbour Books</SidebarHeader>
      <SidebarContent>
        <NavList label="Pages">
          {names.map((name) => (
            <NavListItem key={name}>
              <NavListLink href={`#${name}`}>
                <NavListIcon>
                  <svg aria-hidden="true" viewBox="0 0 24 24" />
                </NavListIcon>
                {name}
              </NavListLink>
            </NavListItem>
          ))}
        </NavList>
      </SidebarContent>
      <SidebarFooter>{foot}</SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function Page({ trigger }: { trigger?: string }) {
  return (
    <main style={{ flex: 1, minWidth: 0 }}>
      <SidebarTrigger />
      {trigger && <SidebarTrigger sidebar={trigger} label="Toggle details" />}
      <a href="#top">In the page</a>
      <div style={{ height: 2400 }} />
    </main>
  );
}

export function Basic() {
  return (
    <SidebarProvider>
      <Column />
      <Page />
    </SidebarProvider>
  );
}

export function UnderBar() {
  return (
    <div style={{ "--glowyx-sticky-top": "60px" } as CSSProperties}>
      <div style={{ position: "sticky", top: 0, height: 60, zIndex: 40, background: "gray" }} />
      <SidebarProvider>
        <Column />
        <Page />
      </SidebarProvider>
    </div>
  );
}

export function Resizable() {
  return (
    <SidebarProvider saveAs="spec-sidebar">
      <Column resizable width={240} minWidth={180} maxWidth={360} />
      <Page />
    </SidebarProvider>
  );
}

export function TwoSides() {
  return (
    <SidebarProvider defaultOpen={{ main: false }}>
      <Column folds="icons" />
      <Page trigger="details" />
      <Sidebar name="details" side="end" label="Details" width={200}>
        <SidebarContent>
          <a href="#facts">Facts</a>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  );
}

export function Peeking() {
  return (
    <SidebarProvider defaultOpen={false}>
      <Column peek />
      <Page />
    </SidebarProvider>
  );
}

export function PeekingIcons() {
  return (
    <SidebarProvider defaultOpen={false}>
      <Column peek folds="icons" />
      <Page />
    </SidebarProvider>
  );
}

function Settings() {
  return (
    <Dialog>
      <DialogTrigger>Settings</DialogTrigger>
      <DialogContent>
        <DialogTitle>Settings</DialogTitle>
      </DialogContent>
    </Dialog>
  );
}

export function PeekingDialog() {
  return (
    <SidebarProvider defaultOpen={false}>
      <Column peek foot={<Settings />} />
      <Page />
    </SidebarProvider>
  );
}

export function PeekingIconsDialog() {
  return (
    <SidebarProvider defaultOpen={false}>
      <Column peek folds="icons" foot={<Settings />} />
      <Page />
    </SidebarProvider>
  );
}
