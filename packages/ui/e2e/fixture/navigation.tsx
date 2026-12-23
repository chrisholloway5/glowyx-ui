// Pagination and Tabs in the states that navigation.spec.ts looks at.
import { DirectionProvider } from "@base-ui/react/direction-provider";
import {
  Pagination,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "glowyx-ui";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

/** Settings beside a panel much taller than its tabs, as a form would be. */
function VerticalTabs({ id, className }: { id: string; className?: string }) {
  return (
    <Tabs defaultValue="general" orientation="vertical">
      <TabsList aria-label={id} data-testid={id} className={className}>
        <TabsTrigger value="general">General</TabsTrigger>
        <TabsTrigger value="privacy">Privacy</TabsTrigger>
      </TabsList>
      <TabsContent value="general">
        <div style={{ height: 320 }}>Your name and language.</div>
      </TabsContent>
    </Tabs>
  );
}

function StepTabs({ id }: { id: string }) {
  return (
    <Tabs defaultValue="first">
      <TabsList aria-label={id} data-testid={id}>
        <TabsTrigger value="first">First</TabsTrigger>
        <TabsTrigger value="second">Second</TabsTrigger>
        <TabsTrigger value="third">Third</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}

function Item({ children }: { children: ReactNode }) {
  return <PaginationItem>{children}</PaginationItem>;
}

function App() {
  return (
    <main style={{ display: "grid", gap: 16, width: 480 }}>
      <Pagination>
        <PaginationList>
          <Item>
            <PaginationPrevious disabled tabIndex={0} render={<a href="#gone" />} />
          </Item>
          <Item>
            <PaginationLink current href="#1">
              1
            </PaginationLink>
          </Item>
          <Item>
            <PaginationLink href="#2">2</PaginationLink>
          </Item>
          <Item>
            <PaginationLink disabled href="#3">
              3
            </PaginationLink>
          </Item>
          <Item>
            <PaginationNext render={<a href="#2" />} />
          </Item>
        </PaginationList>
      </Pagination>
      <Pagination label="Buttons">
        <PaginationList>
          <Item>
            <PaginationPrevious render={<button type="button" disabled />} />
          </Item>
          <Item>
            <PaginationLink current render={<button type="button" />}>
              1
            </PaginationLink>
          </Item>
          <Item>
            <PaginationLink current render={<button type="button" disabled />}>
              2
            </PaginationLink>
          </Item>
          <Item>
            <PaginationLink current disabled href="#3">
              3
            </PaginationLink>
          </Item>
        </PaginationList>
      </Pagination>
      <Tabs defaultValue="account">
        <TabsList aria-label="Settings">
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="password">Password</TabsTrigger>
          <TabsTrigger value="billing" disabled>
            Billing
          </TabsTrigger>
        </TabsList>
        <TabsContent value="account">Your account.</TabsContent>
      </Tabs>
      <Tabs value="closed">
        <TabsList aria-label="Closed">
          <TabsTrigger value="closed" disabled>
            Closed
          </TabsTrigger>
          <TabsTrigger value="open">Open</TabsTrigger>
        </TabsList>
      </Tabs>
      <VerticalTabs id="vertical" />
      <VerticalTabs id="stretched" className="self-stretch" />
      <StepTabs id="page-direction" />
      <DirectionProvider direction="rtl">
        <StepTabs id="provider" />
      </DirectionProvider>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
