import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  AppScreen,
  AppScreenBody,
  AppScreenFooter,
  AppScreenHeader,
  AppScreenPane,
  type AppScreenProps,
  AppScreenSubtitle,
  AppScreenTitle,
} from "./app-screen.js";
import { ListDetail, ListDetailContent, ListDetailList } from "./list-detail.js";
import { ScreenContent } from "./screen-parts.js";

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot=${name}]`);

const Notes = (props: AppScreenProps) => (
  <StrictMode>
    <AppScreen {...props}>
      <AppScreenHeader
        start={<button type="button">Back</button>}
        end={<button type="button">Share</button>}
      >
        <AppScreenTitle>Notes</AppScreenTitle>
      </AppScreenHeader>
      <AppScreenBody>
        <p>Milk, bread and a new bulb</p>
      </AppScreenBody>
      <AppScreenFooter>
        <button type="button">New note</button>
      </AppScreenFooter>
    </AppScreen>
  </StrictMode>
);

const Chat = ({ folders = true, ...props }: AppScreenProps & { folders?: boolean }) => (
  <StrictMode>
    <AppScreen {...props}>
      <AppScreenHeader>
        <AppScreenTitle>Messages</AppScreenTitle>
      </AppScreenHeader>
      <AppScreenBody scroll={false}>
        {folders && (
          <AppScreenPane label="Folders" width={50} render={<nav />}>
            <a href="#inbox">Inbox</a>
          </AppScreenPane>
        )}
        <AppScreenPane label="Chats" width="20rem">
          <button type="button">Rowing club</button>
        </AppScreenPane>
        <AppScreenPane label="Conversation">
          <AppScreenHeader>
            <AppScreenSubtitle>Rowing club</AppScreenSubtitle>
          </AppScreenHeader>
          <p>Who brings the oars?</p>
          <AppScreenFooter>
            <textarea aria-label="Message" />
          </AppScreenFooter>
        </AppScreenPane>
      </AppScreenBody>
    </AppScreen>
  </StrictMode>
);

function Mail() {
  const [open, setOpen] = useState(false);
  return (
    <AppScreen>
      <AppScreenBody scroll={false}>
        <ListDetail open={open} onOpenChange={setOpen}>
          <ListDetailList label="Letters">
            <button type="button" onClick={() => setOpen(true)}>
              The sail is ready
            </button>
          </ListDetailList>
          <ListDetailContent label="Letter" id="letter">
            <h2>The sail is ready</h2>
          </ListDetailContent>
        </ListDetail>
      </AppScreenBody>
    </AppScreen>
  );
}

const skipLinks = () => screen.queryByRole("navigation", { name: "Skip links" });
const linkNames = () =>
  within(skipLinks() as HTMLElement)
    .getAllByRole("link")
    .map((link) => link.textContent);

describe("AppScreen", () => {
  it("has one main, and what is in the bars beside it", async () => {
    const { container } = render(<Notes />);
    const main = screen.getByRole("main", { name: "Content" });
    expect(main).toHaveTextContent("Milk, bread and a new bulb");
    expect(main).toHaveProperty("localName", "main");
    expect(within(main).queryByRole("button")).toBeNull();
    expect(slot("app-screen-header")?.localName).toBe("header");
    expect(slot("app-screen-footer")?.localName).toBe("footer");
    await expectNoA11yViolations(container);
  });

  it("draws no main in an app that has one", () => {
    const { rerender } = render(<Notes landmark={false} />);
    expect(screen.queryByRole("main")).toBeNull();
    expect(slot("app-screen-body")).toHaveTextContent("Milk, bread and a new bulb");
    rerender(<Chat landmark={false} />);
    expect(screen.queryByRole("main")).toBeNull();
    expect(screen.getByRole("region", { name: "Chats" })).toBeInTheDocument();
  });

  it("sets the levels of its titles by its own", () => {
    const { rerender } = render(<Chat />);
    expect(screen.getByRole("heading", { level: 1, name: "Messages" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Rowing club" })).toBeInTheDocument();
    rerender(<Chat headingLevel={2} />);
    expect(screen.getByRole("heading", { level: 2, name: "Messages" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Rowing club" })).toBeInTheDocument();
  });

  it("hands its state to the parts of a Screen", () => {
    render(
      <AppScreen status="error" error="The line is down." locale="en-US">
        <AppScreenBody>
          <ScreenContent label="Chats">Rowing club</ScreenContent>
        </AppScreenBody>
      </AppScreen>,
    );
    expect(screen.getByText("The line is down.")).toBeInTheDocument();
    expect(screen.queryByText("Rowing club")).toBeNull();
  });

  it("is as high as the window, as its place, or a number of px", () => {
    const { rerender } = render(<Notes style={{ color: "red" }} />);
    const frame = slot("app-screen") as HTMLElement;
    expect(frame.className).toContain("100dvh");
    rerender(<Notes height="fill" />);
    expect(frame).toHaveClass("h-full", "flex-1");
    expect(frame.className).not.toContain("100dvh");
    rerender(<Notes height={480} style={{ color: "red" }} />);
    expect(frame.style.getPropertyValue("--glowyx-app-screen-height")).toBe("480px");
    expect(frame.style.color).toBe("red");
  });

  it("gives every part its ref, its classes and its attributes", () => {
    const refs = Array.from({ length: 7 }, () => createRef<HTMLElement>());
    const own = (at: number) => ({ ref: refs[at], className: "mine", id: `part-${at}` });
    render(
      <AppScreen {...own(0)}>
        <AppScreenHeader {...own(1)}>
          <AppScreenTitle {...own(2)}>Messages</AppScreenTitle>
        </AppScreenHeader>
        <AppScreenBody scroll={false} {...own(3)}>
          <AppScreenPane label="Chats" {...own(4)}>
            <AppScreenSubtitle {...own(5)}>Rowing club</AppScreenSubtitle>
          </AppScreenPane>
        </AppScreenBody>
        <AppScreenFooter {...own(6)} />
      </AppScreen>,
    );
    const slots = refs.map(({ current }) => current?.dataset.slot);
    expect(slots).toEqual([
      "app-screen",
      "app-screen-header",
      "app-screen-title",
      "app-screen-body",
      "app-screen-pane",
      "app-screen-subtitle",
      "app-screen-footer",
    ]);
    refs.forEach(({ current }, at) => {
      expect(current).toHaveClass("mine");
      expect(current?.id).toBe(`part-${at}`);
    });
  });
});

describe("AppScreenPane", () => {
  it("is a region with a name, or the landmark of the element that it is drawn as", () => {
    render(<Chat />);
    const names = screen.getAllByRole("region").map((pane) => pane.getAttribute("aria-label"));
    expect(names).toEqual(["Chats", "Conversation"]);
    expect(screen.getByRole("navigation", { name: "Folders" })).toHaveProperty("localName", "nav");
  });

  it("is as wide as it is told, or takes what is left", () => {
    render(<Chat />);
    const width = (name: string) =>
      screen
        .getByLabelText(name, { selector: "[data-slot=app-screen-pane]" })
        .style.getPropertyValue("--glowyx-app-screen-pane-width");
    expect(width("Folders")).toContain("* 50");
    expect(width("Chats")).toBe("20rem");
    expect(width("Conversation")).toBe("");
    expect(screen.getByRole("region", { name: "Conversation" })).toHaveClass("flex-1");
  });

  it("leaves the scrolling to what it holds with scroll={false}", () => {
    render(
      <AppScreen>
        <AppScreenBody scroll={false}>
          <AppScreenPane label="Chats">One</AppScreenPane>
          <AppScreenPane label="Conversation" scroll={false}>
            Two
          </AppScreenPane>
        </AppScreenBody>
      </AppScreen>,
    );
    expect(screen.getByRole("region", { name: "Chats" })).toHaveClass("overflow-y-auto");
    expect(screen.getByRole("region", { name: "Conversation" })).not.toHaveClass("overflow-y-auto");
    expect(screen.getByRole("main")).not.toHaveClass("overflow-y-auto");
  });
});

describe("the links to the panes", () => {
  it("come first, one for each pane in the order of the page, and lead to it", async () => {
    render(<Chat />);
    const user = userEvent.setup();
    expect(linkNames()).toEqual(["Skip to Folders", "Skip to Chats", "Skip to Conversation"]);
    await user.tab();
    expect(screen.getByRole("link", { name: "Skip to Folders" })).toHaveFocus();
    await user.click(screen.getByRole("link", { name: "Skip to Conversation" }));
    expect(screen.getByRole("region", { name: "Conversation" })).toHaveFocus();
  });

  it("follow panes that come and go", async () => {
    const { rerender } = render(<Chat folders={false} />);
    expect(linkNames()).toEqual(["Skip to Chats", "Skip to Conversation"]);
    rerender(<Chat />);
    await waitFor(() =>
      expect(linkNames()).toEqual(["Skip to Folders", "Skip to Chats", "Skip to Conversation"]),
    );
  });

  it("aren't there without a pane, or with showSkipLinks={false}", async () => {
    const { rerender } = render(<Notes />);
    expect(skipLinks()).toBeNull();
    rerender(<Chat showSkipLinks={false} />);
    await new Promise(requestAnimationFrame);
    expect(skipLinks()).toBeNull();
  });

  it("speak another language", () => {
    render(<Chat labels={{ skipLinks: "Sprungmarken", skipTo: (name) => `Zu ${name}` }} />);
    const links = screen.getByRole("navigation", { name: "Sprungmarken" });
    expect(within(links).getByRole("link", { name: "Zu Chats" })).toBeInTheDocument();
  });

  it("lead to the two regions of a List Detail, but not to the one that is away", async () => {
    // jsdom knows no container queries: this says what they would in a narrow frame.
    const narrow = document.head.appendChild(document.createElement("style"));
    narrow.textContent = "[data-slot] { --glowyx-list-detail-narrow: 1 !important; }";
    render(<Mail />);
    await waitFor(() => expect(linkNames()).toEqual(["Skip to Letters"]));
    await userEvent.click(screen.getByRole("button", { name: "The sail is ready" }));
    await waitFor(() => expect(linkNames()).toEqual(["Skip to Letter"]));
    expect(screen.getByRole("link", { name: "Skip to Letter" })).toHaveAttribute("href", "#letter");
    narrow.remove();
  });
});

describe("on a server", () => {
  it("draws the frame, which the browser takes over as it is", async () => {
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = renderToString(<Chat />);
    expect(within(host).getByRole("main")).toBeInTheDocument();
    expect(within(host).getAllByRole("region")).toHaveLength(2);
    const complain = vi.spyOn(console, "error").mockImplementation(() => {});
    const root = hydrateRoot(host, <Chat />);
    await waitFor(() => expect(linkNames()).toHaveLength(3));
    expect(complain).not.toHaveBeenCalled();
    complain.mockRestore();
    root.unmount();
    host.remove();
  });
});
