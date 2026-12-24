// Pagination and Tabs in the states that navigation.spec.ts looks at.
import {
  Badge,
  DirectionProvider,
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
import { type ReactNode, useState } from "react";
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

/** More tabs than 150px can show. */
function CrowdedTabs({ id, box, className }: { id: string; box: object; className?: string }) {
  return (
    <Tabs defaultValue="1" orientation="vertical" style={box}>
      <TabsList aria-label={id} data-testid={id} className={className}>
        {["1", "2", "3", "4", "5", "6", "7"].map((name) => (
          <TabsTrigger key={name} value={name}>
            Section {name}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}

/** A Next that a press takes to the last page, where it is disabled. */
function LastStep() {
  const [last, setLast] = useState(false);
  return (
    <Pagination label="Last step">
      <PaginationNext
        href="#last"
        disabled={last}
        onClick={(event) => {
          event.preventDefault();
          setLast(true);
        }}
      />
      <button type="button">After</button>
    </Pagination>
  );
}

/** What people put beside a label: plain text, a muted count, an icon and badges. */
function Extras() {
  return (
    <>
      <span>plain</span>
      <span style={{ color: "var(--muted-foreground)" }}>12</span>
      <svg viewBox="0 0 16 16" stroke="currentColor" style={{ color: "var(--muted-foreground)" }}>
        <title>icon</title>
        <path d="M2 8h12" />
      </svg>
      <Badge>3</Badge>
      <Badge variant="outline">4</Badge>
    </>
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
      <LastStep />
      <Pagination label="Extras">
        <PaginationLink current href="#1" data-testid="page-extras">
          <Extras />
        </PaginationLink>
      </Pagination>
      <Tabs defaultValue="inbox">
        <TabsList aria-label="Mail">
          <TabsTrigger value="inbox" data-testid="tab-extras">
            Inbox <Extras />
          </TabsTrigger>
          <TabsTrigger value="sent">Sent</TabsTrigger>
        </TabsList>
      </Tabs>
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
      <fieldset disabled style={{ border: 0, margin: 0, padding: 0 }}>
        <Tabs defaultValue="chosen">
          <TabsList aria-label="In a fieldset">
            <TabsTrigger value="chosen">Chosen</TabsTrigger>
            <TabsTrigger value="other">Other</TabsTrigger>
          </TabsList>
        </Tabs>
      </fieldset>
      <VerticalTabs id="vertical" />
      <VerticalTabs id="stretched" className="self-stretch" />
      <CrowdedTabs id="set height" box={{ height: 150 }} />
      <CrowdedTabs id="set max-height" box={{ maxHeight: 150 }} className="self-stretch" />
      <StepTabs id="page-direction" />
      <DirectionProvider direction="rtl">
        <StepTabs id="provider" />
      </DirectionProvider>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
