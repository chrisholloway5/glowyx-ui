// App screens as the templates put them together. app-screen.spec.ts uses each like a person.
import {
  AppShell,
  AppShellBody,
  AppShellHeader,
  AppShellMain,
  Avatar,
  AvatarFallback,
  Button,
  IconButton,
  ListDetail,
  ListDetailBack,
  ListDetailContent,
  ListDetailList,
  Sidebar,
  SidebarContent,
  SidebarTrigger,
} from "glowyx-ui";
import { ArrowLeftIcon, PhoneIcon, SearchIcon, SquarePenIcon } from "lucide-react";
import { useState } from "react";
import {
  AppScreen,
  AppScreenBody,
  AppScreenFooter,
  AppScreenHeader,
  AppScreenPane,
  type AppScreenProps,
  AppScreenSubtitle,
  AppScreenTitle,
} from "../../src/components/ui/app-screen.js";

const notes = [
  "Sand the hull before the frost comes back.",
  "Ask the harbour office about berth 14 in June.",
  "Two of the oars need new leathers.",
  "The key to the shed hangs behind the calendar.",
  "Bring the long ladder back to the community radio.",
  "Count the life jackets, the small ones as well.",
];
const lines = Array.from({ length: 40 }, (_, i) => `${i + 1}. ${notes[i % notes.length]}`);

const Lines = ({ of = lines }: { of?: string[] }) => (
  <ul style={{ margin: 0, padding: "8px 16px", listStyle: "none" }}>
    {of.map((line) => (
      <li key={line} style={{ padding: "8px 0" }}>
        <a href={`#${Number.parseInt(line, 10)}`}>{line}</a>
      </li>
    ))}
  </ul>
);

const Composer = () => (
  <>
    <input
      aria-label="Message"
      placeholder="Write a message"
      className="glowyx h-10 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-foreground"
    />
    <Button>Send</Button>
  </>
);

const Bar = ({ title = "Boathouse notes" }: { title?: string }) => (
  <AppScreenHeader
    start={
      <IconButton label="Back to all notes">
        <ArrowLeftIcon />
      </IconButton>
    }
    end={
      <>
        <IconButton label="Search">
          <SearchIcon />
        </IconButton>
        <Button size="sm">Share</Button>
      </>
    }
  >
    <AppScreenTitle>{title}</AppScreenTitle>
  </AppScreenHeader>
);

export const Notes = (props: AppScreenProps & { title?: string }) => {
  const { title, ...rest } = props;
  return (
    <AppScreen {...rest}>
      <Bar title={title} />
      <AppScreenBody>
        <Lines />
      </AppScreenBody>
      <AppScreenFooter>
        <Composer />
      </AppScreenFooter>
    </AppScreen>
  );
};

/** In an app that has a header, a sidebar and a main part of its own. */
export const InAnApp = () => (
  <AppShell scroll="main">
    <AppShellHeader>
      <SidebarTrigger />
      Rowing club
    </AppShellHeader>
    <AppShellBody>
      <Sidebar label="Club" width={200}>
        <SidebarContent>
          <a href="#boats">Boats</a>
        </SidebarContent>
      </Sidebar>
      <AppShellMain padding={0}>
        <Notes height="fill" landmark={false} headingLevel={2} />
      </AppShellMain>
    </AppShellBody>
  </AppShell>
);

/** A small one in a page that scrolls. */
export const Preview = () => (
  <main style={{ width: "100%" }}>
    <div style={{ height: 300 }}>What it looks like</div>
    <Notes height={320} landmark={false} />
    <div style={{ height: 1200 }}>And how to get it</div>
  </main>
);

const chats = ["Rowing club", "Community radio", "School kitchen", "Harbour office", "Print shop"];

/**
 * By the width of the frame, as a template does it with its classes. Without a "<", which React 18 writes as
 * "&lt;" into a style element on the server and then finds another text in the browser.
 */
const narrow =
  "@container screen not (min-width: 48rem) { .folders { display: none } }" +
  "@container screen not (min-width: 36rem) { .chats { display: none } }";

export const Panes = (props: AppScreenProps) => {
  const [chat, setChat] = useState(chats[0] as string);
  return (
    <AppScreen {...props}>
      <AppScreenHeader
        end={
          <IconButton label="New chat">
            <SquarePenIcon />
          </IconButton>
        }
      >
        <AppScreenTitle>Messages</AppScreenTitle>
      </AppScreenHeader>
      <AppScreenBody scroll={false}>
        <style>{narrow}</style>
        <AppScreenPane label="Folders" width={44} render={<nav />} className="folders">
          <Lines of={["1. Everyone", "2. Clubs", "3. Suppliers"]} />
        </AppScreenPane>
        <AppScreenPane label="Chats" width="16rem" className="chats">
          <AppScreenHeader>
            <AppScreenSubtitle>Chats</AppScreenSubtitle>
          </AppScreenHeader>
          <ul style={{ margin: 0, padding: 8, listStyle: "none" }}>
            {[...chats, ...lines.slice(0, 20)].map((name) => (
              <li key={name}>
                <Button
                  variant={name === chat ? "secondary" : "ghost"}
                  className="w-full justify-start overflow-hidden"
                  onClick={() => setChat(name)}
                >
                  {name}
                </Button>
              </li>
            ))}
          </ul>
        </AppScreenPane>
        <AppScreenPane label="Conversation" restoreKey={chat}>
          <AppScreenHeader
            start={
              <Avatar size="sm">
                <AvatarFallback>{chat.slice(0, 1)}</AvatarFallback>
              </Avatar>
            }
            end={
              <IconButton label="Call">
                <PhoneIcon />
              </IconButton>
            }
          >
            <AppScreenSubtitle>{chat}</AppScreenSubtitle>
          </AppScreenHeader>
          <Lines of={chat === "Print shop" ? lines.slice(0, 2) : lines} />
          <AppScreenFooter>
            <Composer />
          </AppScreenFooter>
        </AppScreenPane>
      </AppScreenBody>
    </AppScreen>
  );
};

/** With a List Detail, which shows one of its two at a time in a narrow frame. */
export const Letters = (props: AppScreenProps) => {
  const [letter, setLetter] = useState<string | null>(null);
  return (
    <AppScreen {...props}>
      <AppScreenHeader>
        <AppScreenTitle>Letters</AppScreenTitle>
      </AppScreenHeader>
      <AppScreenBody scroll={false}>
        <ListDetail open={letter !== null} onOpenChange={(open) => open || setLetter(null)}>
          <ListDetailList label="All letters">
            <ul style={{ margin: 0, padding: 8, listStyle: "none" }}>
              {chats.map((name) => (
                <li key={name}>
                  <Button variant="ghost" onClick={() => setLetter(name)}>
                    {name}
                  </Button>
                </li>
              ))}
            </ul>
          </ListDetailList>
          <ListDetailContent
            label="Letter"
            restoreKey={letter ?? undefined}
            className="flex flex-col"
          >
            <AppScreenHeader start={<ListDetailBack label="Letters" />}>
              <AppScreenSubtitle>{letter ?? "No letter"}</AppScreenSubtitle>
            </AppScreenHeader>
            {letter ? <Lines /> : <p style={{ padding: 16 }}>Choose one from the list.</p>}
            <AppScreenFooter>
              <Composer />
            </AppScreenFooter>
          </ListDetailContent>
        </ListDetail>
      </AppScreenBody>
    </AppScreen>
  );
};

export const LongTitle = () => (
  <Notes title="Everything that has to be done before the regatta in the harbour" />
);

/** Without bars. */
export const Bare = () => (
  <AppScreen>
    <AppScreenBody label="Notes">
      <Lines />
    </AppScreenBody>
  </AppScreen>
);
