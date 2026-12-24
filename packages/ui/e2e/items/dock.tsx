import { Dock, DockItem } from "glowyx-ui";
import type { ReactNode } from "react";

const Icon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
    <circle cx="12" cy="12" r="10" />
  </svg>
);

const item = (label: string) => (
  <DockItem key={label} href={`#${label}`} label={label}>
    <Icon />
  </DockItem>
);

const five = ["Home", "Search", "Projects", "Inbox", "Settings"];

/** Room above for the labels, and a page that scrolls. */
const Page = ({ children }: { children: ReactNode }) => (
  <main style={{ boxSizing: "border-box", height: 3000, paddingTop: 100, textAlign: "center" }}>
    {children}
  </main>
);

export function Few() {
  return (
    <Page>
      <Dock label="Main">
        {five.map((label) =>
          label === "Search" ? (
            <DockItem key={label} href="#Search" label={label} aria-current="page">
              <Icon />
            </DockItem>
          ) : (
            item(label)
          ),
        )}
      </Dock>
    </Page>
  );
}

export function Seven() {
  return (
    <Page>
      <Dock label="Main">{[...five, "People", "Reports"].map(item)}</Dock>
    </Page>
  );
}

/** As the docs place a dock on a page. */
export function Fixed() {
  return (
    <main style={{ height: 3000 }}>
      <Dock
        label="Main"
        style={{
          position: "fixed",
          insetInline: 0,
          bottom: 16,
          marginInline: "auto",
          width: "fit-content",
          maxWidth: "calc(100% - 1rem)",
        }}
      >
        {five.map(item)}
      </Dock>
    </main>
  );
}

/** At the end of a line, 16 px from the side of the page. */
export function End() {
  return (
    <main style={{ paddingTop: 100, paddingInline: 16, textAlign: "end" }}>
      <Dock label="Main">{["Home", "Search", "Notifications and alerts"].map(item)}</Dock>
    </main>
  );
}

const sentence = "Notifications, alerts and everything else that happened while you were away";

const word = "Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft";

export function Long() {
  return (
    <Page>
      <Dock label="Main">{["Home", sentence, word].map(item)}</Dock>
    </Page>
  );
}

export function Below() {
  return (
    <Page>
      <Dock label="Main" side="bottom">
        {five.map(item)}
      </Dock>
    </Page>
  );
}

export function Tools() {
  return (
    <Page>
      <Dock
        label="Tools"
        // biome-ignore lint/a11y/useSemanticElements: a fieldset is for a form
        render={<div role="group" />}
      >
        <DockItem label="Draw">
          <Icon />
        </DockItem>
        <DockItem label="Erase" disabled>
          <Icon />
        </DockItem>
        <DockItem label="Undo">
          <Icon />
        </DockItem>
      </Dock>
    </Page>
  );
}
