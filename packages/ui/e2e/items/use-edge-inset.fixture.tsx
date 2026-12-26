import {
  AnchorHeading,
  AppShell,
  AppShellBody,
  AppShellFooter,
  AppShellHeader,
  AppShellMain,
  BottomNav,
  BottomNavItem,
  FloatingButton,
  FormActions,
  Navbar,
  Prose,
  SaveBar,
  SelectionBar,
  SelectionBarCount,
  StickyBar,
  TableOfContents,
  Toaster,
  toast,
  useEdgeInset,
} from "glowyx-ui";
import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import {
  AppScreen,
  AppScreenBody,
  AppScreenFooter,
  AppScreenHeader,
} from "../../src/components/ui/app-screen.js";
import { HoldNotice } from "../../src/components/ui/hold-notice.js";

const bar = (edge: "top" | "bottom"): CSSProperties => ({
  position: "fixed",
  insetInline: 0,
  [edge]: "var(--glowyx-inset-before, 0px)",
  background: "Canvas",
});

function Bar({
  name,
  edge,
  children,
}: {
  name: string;
  edge: "top" | "bottom";
  children: ReactNode;
}) {
  const ref = useEdgeInset(edge);
  return (
    <section ref={ref} aria-label={name} style={bar(edge)}>
      {children}
    </section>
  );
}

const paragraph = <p style={{ height: 90 }}>The ferry leaves from the north pier.</p>;

/** More controls than a screen holds, between two bars at the bottom and one at the top. */
export function LongPage() {
  return (
    <>
      <Bar name="Head" edge="top">
        {paragraph}
      </Bar>
      <main style={{ paddingBlock: 200 }}>
        {Array.from({ length: 30 }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: they never change places.
          <input key={i} aria-label={`Field ${i + 1}`} style={{ display: "block", margin: 20 }} />
        ))}
      </main>
      <Bar name="Cookies" edge="bottom">
        We count visits with one cookie, which holds no name, no address and nothing else about you.
      </Bar>
      <Bar name="Save" edge="bottom">
        {paragraph}
      </Bar>
    </>
  );
}

/** A bar that comes and goes, and a toast that has to stay above it. */
export function WithToast() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setOpen(!open)}>
        Bar
      </button>
      <button type="button" onClick={() => toast("Address saved", { timeout: 60_000 })}>
        Toast
      </button>
      {open ? (
        <Bar name="Save" edge="bottom">
          {paragraph}
        </Bar>
      ) : null}
      <Toaster />
    </>
  );
}

/** Rows or fields, a bar that sticks to the window's edge for as long as they pass it, and more below. */
function Sticks({ children }: { children: ReactNode }) {
  return (
    <>
      <main style={{ minHeight: 1500 }}>
        <button type="button" onClick={() => toast("Address saved", { timeout: 60_000 })}>
          Toast
        </button>
        <div style={{ height: 1200 }} />
        {children}
      </main>
      <footer style={{ height: 900 }}>About us</footer>
      <Toaster />
    </>
  );
}
export function SticksSelection() {
  const [count, setCount] = useState(2);
  return (
    <Sticks>
      <SelectionBar count={count} onClear={() => setCount(0)} locale="en">
        <SelectionBarCount />
        <button type="button" onClick={() => setCount(0)}>
          Clear
        </button>
      </SelectionBar>
    </Sticks>
  );
}
export const SticksSave = () => (
  <Sticks>
    <form id="you">
      <input name="name" aria-label="Name" />
    </form>
    <SaveBar forms={["you"]} variant="edge" onSave={() => {}} />
  </Sticks>
);
export const SticksForm = () => (
  <Sticks>
    <FormActions sticky>
      <button type="submit">Send</button>
    </FormActions>
  </Sticks>
);
export const SticksUnderADial = () => (
  <>
    <SticksSave />
    <FloatingButton aria-label="New" />
  </>
);

const lines = Array.from({ length: 60 }, (_, i) => (
  // biome-ignore lint/suspicious/noArrayIndexKey: they never change places.
  <p key={i} id={`line-${i + 1}`} style={{ margin: 0, height: 40 }}>
    Line {i + 1}
  </p>
));
const goTo = <a href="#line-9">In the bar</a>;

/** The library's own bars that stick to an edge, each over a page that is longer than the window. */
export const HeadOfSite = () => (
  <>
    <Navbar>{goTo}</Navbar>
    {lines}
  </>
);
export const FloatingHead = () => (
  <>
    <Navbar variant="floating">{goTo}</Navbar>
    {lines}
  </>
);
export const Shell = () => (
  <AppShell>
    <AppShellHeader>{goTo}</AppShellHeader>
    <AppShellBody>
      <AppShellMain>{lines}</AppShellMain>
    </AppShellBody>
    <AppShellFooter sticky>
      <a href="#line-1">In the bar below</a>
    </AppShellFooter>
  </AppShell>
);
export const Bars = () => (
  <>
    <StickyBar>{goTo}</StickyBar>
    {lines}
    <StickyBar edge="bottom">
      <a href="#line-1">In the bar below</a>
    </StickyBar>
  </>
);
export const Contents = () => (
  <>
    <TableOfContents
      items={lines.map((_, i) => ({ id: `line-${i + 1}`, label: `Line ${i + 1}` }))}
    />
    {lines}
  </>
);
export const Thumb = () => (
  <>
    {lines}
    <BottomNav defaultValue="Home">
      {["Home", "Search"].map((name) => (
        <BottomNavItem
          key={name}
          value={name}
          label={name}
          icon={<svg aria-hidden="true" viewBox="0 0 24 24" />}
        />
      ))}
    </BottomNav>
  </>
);
export const Fixed = () => (
  <>
    <Bar name="Head" edge="top">
      {goTo}
    </Bar>
    {lines}
    <Bar name="Foot" edge="bottom">
      <a href="#line-1">In the bar below</a>
    </Bar>
  </>
);
/** An app as high as the window, whose bar is in the box that scrolls. */
export const SticksInABox = () => (
  <>
    <AppScreen height="screen">
      <AppScreenBody aria-label="Chat">
        <button type="button" onClick={() => toast("Message sent", { timeout: 60_000 })}>
          Toast
        </button>
        {lines}
        <AppScreenFooter>
          <button type="button">Write</button>
        </AppScreenFooter>
      </AppScreenBody>
    </AppScreen>
    <Toaster />
  </>
);
/** A part that scrolls by itself, with bars of its own. */
export const Screen = () => (
  <AppScreen height={400}>
    <AppScreenBody aria-label="Chat">
      <AppScreenHeader end={goTo}>Chat</AppScreenHeader>
      {lines}
      <AppScreenFooter>
        <a href="#line-1">In the bar below</a>
      </AppScreenFooter>
    </AppScreenBody>
  </AppScreen>
);
export function Notice() {
  // So near to its end that it offers more time.
  const [until, setUntil] = useState<number | null>(null);
  useEffect(() => setUntil(Date.now() + 90_000), []);
  return (
    <>
      <HoldNotice
        until={until}
        what="Your 2 seats"
        timeZone="UTC"
        locale="en-GB"
        variant="bar"
        sticky
        onExtend={async () => Date.now() + 600_000}
      />
      {lines}
    </>
  );
}

/** What an address with a hash leads to, by each part that keeps clear of the bars by itself. */
const places = (
  <>
    <div style={{ height: 900 }} />
    <AnchorHeading id="prices">Prices</AnchorHeading>
    <div style={{ height: 900 }} />
    <Prose>
      <h2 id="hours">Hours</h2>
    </Prose>
    <div style={{ height: 1200 }} />
  </>
);
export const Jumps = () => (
  <>
    <Bar name="Head" edge="top">
      {paragraph}
    </Bar>
    {places}
  </>
);
export const ShellJumps = () => (
  <AppShell headerHeight={20}>
    <AppShellHeader aria-label="Head" role="region">
      Orders
    </AppShellHeader>
    <AppShellBody>
      <AppShellMain>{places}</AppShellMain>
    </AppShellBody>
  </AppShell>
);
/** A bar of the app's own, which no script measures: the parts keep clear of it alone. */
export const OwnBar = () => (
  <div style={{ "--glowyx-inset-top": "90px" } as CSSProperties}>
    <section aria-label="Head" style={{ position: "sticky", top: 0, background: "Canvas" }}>
      <div style={{ height: 90 }}>Orders</div>
    </section>
    {places}
  </div>
);
