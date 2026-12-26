import {
  NotificationCenter,
  NotificationCenterBody,
  NotificationCenterContent,
  NotificationCenterFooter,
  NotificationCenterHeader,
  type NotificationCenterProps,
  NotificationCenterTabs,
  NotificationCenterTrigger,
  NotificationContent,
  NotificationItem,
  NotificationList,
  type NotificationListProps,
} from "glowyx-ui";
import { type ReactNode, useCallback, useState } from "react";

const numbers = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, at) => from + at);

function Rows({ of, prefix = "Message", ...props }: NotificationListProps & Told) {
  return (
    <NotificationList {...props}>
      {of.map((number) => (
        <NotificationItem key={number} href={`#${prefix}-${number}`} unread>
          <NotificationContent>
            {prefix} {number}
          </NotificationContent>
        </NotificationItem>
      ))}
    </NotificationList>
  );
}
interface Told {
  of: readonly number[];
  prefix?: string;
}

/** A page with a header at its top, whose bell is at the right. */
function Page({ children, bell }: { children?: ReactNode; bell: ReactNode }) {
  return (
    <div style={{ fontFamily: "Arial", padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "end", gap: 8 }}>
        <button type="button">Before</button>
        {bell}
        <button type="button">After</button>
      </div>
      {children}
    </div>
  );
}

function Inbox({
  count = 30,
  ...props
}: Omit<NotificationCenterProps, "children"> & { count?: number }) {
  const [unseen, setUnseen] = useState(3);
  const [isAllRead, setAllRead] = useState(false);
  return (
    <Page
      bell={
        <NotificationCenter unseen={unseen} onSeen={() => setUnseen(0)} {...props}>
          <NotificationCenterTrigger />
          <NotificationCenterContent>
            <NotificationCenterHeader>
              <button type="button" onClick={() => setAllRead(true)}>
                Mark all as read
              </button>
            </NotificationCenterHeader>
            <NotificationCenterBody>
              <Rows of={numbers(0, count)} />
            </NotificationCenterBody>
            <NotificationCenterFooter>
              <a href="#all">All notifications</a>
            </NotificationCenterFooter>
          </NotificationCenterContent>
        </NotificationCenter>
      }
    >
      <output data-testid="all-read">{String(isAllRead)}</output>
    </Page>
  );
}

export function Auto() {
  return <Inbox />;
}
export function Few() {
  return <Inbox count={2} />;
}
export function Popover() {
  return <Inbox form="popover" />;
}
export function InDrawer() {
  return <Inbox form="drawer" side="left" />;
}

/** Messages that come whenever the test says so. */
export function Live() {
  const [total, setTotal] = useState(20);
  const [listed, setListed] = useState(20);
  const [seen, setSeen] = useState(20);
  const showAll = () => {
    setListed(total);
    setSeen(total);
  };
  const more = (count: number) => {
    for (let at = 0; at < count; at++) setTimeout(() => setTotal((before) => before + 1), at * 50);
  };
  return (
    <Page
      bell={
        <NotificationCenter unseen={total - seen} onSeen={showAll}>
          <NotificationCenterTrigger />
          <NotificationCenterContent>
            <NotificationCenterHeader>
              <button type="button" onClick={() => more(1)}>
                One more
              </button>
            </NotificationCenterHeader>
            <NotificationCenterBody>
              <Rows
                of={numbers(0, listed).reverse()}
                newCount={total - listed}
                onShowNew={showAll}
              />
            </NotificationCenterBody>
          </NotificationCenterContent>
        </NotificationCenter>
      }
    >
      <button type="button" onClick={() => more(10)}>
        Ten arrive
      </button>
    </Page>
  );
}

declare global {
  interface Window {
    /** What the server does with the next request, and how many it has had. */
    answer?: "wait" | "fail" | undefined;
    requests?: number;
  }
}

/** Ten rows for each request, up to thirty. */
function Fetched({ prefix }: { prefix: string }) {
  const [count, setCount] = useState(0);
  const load = useCallback(async () => {
    window.requests = (window.requests ?? 0) + 1;
    while (window.answer === "wait") await new Promise((next) => setTimeout(next, 20));
    if (window.answer === "fail") throw new Error("offline");
    setCount((before) => before + 10);
  }, []);
  return (
    <NotificationCenterBody loaded={count} hasMore={count < 30} onLoadMore={load}>
      <Rows of={numbers(0, count)} prefix={prefix} />
    </NotificationCenterBody>
  );
}

export function Tabbed() {
  return (
    <Page
      bell={
        <NotificationCenter>
          <NotificationCenterTrigger />
          <NotificationCenterContent>
            <NotificationCenterHeader />
            <NotificationCenterTabs
              tabs={[
                { value: "all", label: "All", count: 30 },
                { value: "mentions", label: "Mentions", count: 1000 },
                { value: "archive", label: "Archive" },
                { value: "team", label: "Everything from the whole team" },
              ]}
            >
              {(tab) =>
                tab === "all" ? (
                  <Fetched prefix="Message" />
                ) : (
                  <NotificationCenterBody>
                    <Rows of={numbers(0, tab === "archive" ? 0 : 20)} prefix={tab} />
                  </NotificationCenterBody>
                )
              }
            </NotificationCenterTabs>
          </NotificationCenterContent>
        </NotificationCenter>
      }
    />
  );
}

/** The parts by themselves are a piece of the page. */
export function AsPage() {
  return (
    <main style={{ fontFamily: "Arial", padding: 16 }}>
      <NotificationCenterHeader title="Inbox" headingLevel={1} />
      <NotificationCenterBody>
        <Rows of={numbers(0, 40)} />
      </NotificationCenterBody>
      <NotificationCenterFooter>The end</NotificationCenterFooter>
    </main>
  );
}
