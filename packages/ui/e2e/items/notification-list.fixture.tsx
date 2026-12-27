import {
  Avatar,
  AvatarFallback,
  Button,
  DateSettingsProvider,
  MenuItem,
  NotificationActions,
  NotificationContent,
  NotificationGroup,
  NotificationItem,
  type NotificationItemProps,
  NotificationList,
  type NotificationListProps,
  NotificationMedia,
  NotificationTime,
} from "glowyx-ui";
import { memo, type ReactNode, useCallback, useState } from "react";

/** Something to press and to reach on both sides, and what has happened. */
function Page({ children, said }: { children: ReactNode; said?: string | undefined }) {
  return (
    <div style={{ fontFamily: "Arial", padding: 16, maxWidth: 560 }}>
      <button type="button">Before</button>
      {children}
      <button type="button" data-testid="after">
        After
      </button>
      <output data-testid="said">{said}</output>
    </div>
  );
}

function Row({
  name,
  quote,
  children,
  ...props
}: NotificationItemProps & { name: string; quote?: string | undefined }) {
  return (
    <NotificationItem {...props}>
      <NotificationMedia>
        <Avatar>
          <AvatarFallback>{name.slice(0, 1)}</AvatarFallback>
        </Avatar>
      </NotificationMedia>
      <NotificationContent quote={quote}>
        <b>{name}</b> wrote to you
      </NotificationContent>
      <NotificationTime value="2026-12-24T09:30:00Z" />
      {children}
    </NotificationItem>
  );
}

function Inbox(props: NotificationListProps) {
  const [names, setNames] = useState(["Ana", "Ben", "Cleo"]);
  const [read, setRead] = useState<string[]>([]);
  const [said, setSaid] = useState("");
  const drop = (name: string) => setNames((before) => before.filter((each) => each !== name));
  return (
    <Page said={said}>
      <NotificationList {...props}>
        {names.map((name) => (
          <Row
            key={name}
            name={name}
            href={`#${name}`}
            quote={name === "Ana" ? "A long word for you to read. ".repeat(20) : undefined}
            unread={!read.includes(name)}
            onUnreadChange={(unread) =>
              setRead((before) =>
                unread ? before.filter((each) => each !== name) : [...before, name],
              )
            }
            onArchive={() => drop(name)}
          >
            <NotificationActions menu={<MenuItem onClick={() => drop(name)}>Delete</MenuItem>}>
              {name === "Ana" && (
                <>
                  <Button size="sm" onClick={() => setSaid("accepted")}>
                    Accept
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => drop(name)}>
                    Decline
                  </Button>
                </>
              )}
            </NotificationActions>
          </Row>
        ))}
      </NotificationList>
    </Page>
  );
}

export function Comfortable() {
  return <Inbox />;
}

/** A list in a panel that closes, and groups that may have no row. */
export function Closes() {
  const [isOpen, setOpen] = useState(true);
  const [said, setSaid] = useState("");
  return (
    <Page said={said}>
      <button type="button" onClick={() => setOpen(false)}>
        Close
      </button>
      {isOpen && (
        <NotificationList>
          <Row name="Ana" href="#a" onArchive={() => setSaid("archived")}>
            <NotificationActions />
          </Row>
        </NotificationList>
      )}
    </Page>
  );
}

export function Groups() {
  const [names, setNames] = useState(["Ana"]);
  const [isLoading, setLoading] = useState(false);
  return (
    <Page said="">
      <button type="button" onClick={() => setNames([])}>
        Clear
      </button>
      <button type="button" onClick={() => setLoading(true)}>
        Load
      </button>
      <NotificationList loading={isLoading}>
        <NotificationGroup heading="Today">
          {names.map((name) => (
            <Row key={name} name={name} href="#a" />
          ))}
        </NotificationGroup>
        <NotificationGroup heading="Before">{[]}</NotificationGroup>
      </NotificationList>
    </Page>
  );
}

export function Compact() {
  return <Inbox density="compact" />;
}

/** A page that a server makes for each visit. */
export function Known() {
  return (
    <DateSettingsProvider now="2026-12-24T12:30:00Z" timeZone="Europe/Berlin" locale="en-GB">
      <Inbox />
    </DateSettingsProvider>
  );
}

const Kept = memo(function Kept({ at, onRead }: { at: number; onRead: (at: number) => void }) {
  return (
    <Row name={`Person ${at}`} onOpen={() => {}} onUnreadChange={() => onRead(at)} unread>
      <NotificationActions />
    </Row>
  );
});

/** A box that scrolls, with a thousand in it and more to come. */
export function Many() {
  const [first, setFirst] = useState(0);
  const [newCount, setNew] = useState(0);
  const [said, setSaid] = useState("");
  const onRead = useCallback((at: number) => setSaid(`read ${at}`), []);
  return (
    <Page said={said}>
      <button type="button" onClick={() => setNew(3)}>
        News
      </button>
      <div data-testid="box" style={{ height: 400, overflowY: "auto" }}>
        <NotificationList
          newCount={newCount}
          onShowNew={() => {
            setFirst(-3);
            setNew(0);
          }}
        >
          {Array.from({ length: 1000 - first }, (_, at) => first + at).map((at) => (
            <Kept key={at} at={at} onRead={onRead} />
          ))}
        </NotificationList>
      </div>
    </Page>
  );
}
