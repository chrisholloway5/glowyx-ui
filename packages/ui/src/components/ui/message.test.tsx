import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AvatarFallback } from "./avatar.js";
import {
  Message,
  MessageAuthor,
  MessageAvatar,
  MessageContent,
  type MessageContentProps,
  MessageFooter,
  MessageHeader,
  type MessageProps,
  MessageTime,
} from "./message.js";

function setup(props: Partial<MessageProps> = {}, content: MessageContentProps = {}) {
  render(
    <Message from="assistant" {...props}>
      <MessageAvatar>
        <AvatarFallback>NA</AvatarFallback>
      </MessageAvatar>
      <MessageHeader>
        <MessageAuthor />
        <MessageTime value="2026-12-24T14:05:00Z" locale="en-GB" timeZone="UTC" />
      </MessageHeader>
      <MessageContent data-testid="content" {...content}>
        {"children" in content ? content.children : "Take the 9:40 train."}
      </MessageContent>
      <MessageFooter data-testid="footer">
        <button type="button">Copy</button>
      </MessageFooter>
    </Message>,
  );
  return { article: screen.getByRole("article"), content: screen.getByTestId("content") };
}

describe("Message", () => {
  it("is an article named by its author, with a heading of the chosen level", () => {
    const { article } = setup({ author: "Nadia", headingLevel: 4, messageId: "m-7" });
    expect(article).toHaveAccessibleName("Nadia");
    expect(article).toHaveAttribute("data-message-id", "m-7");
    expect(within(article).getByRole("heading", { level: 4 })).toHaveTextContent(/^Nadia said$/);
    expect(article.firstElementChild).toHaveTextContent("Nadia said");
  });

  it.each([
    ["user", "You", "end"],
    ["assistant", "Assistant", "start"],
    ["system", "System", "start"],
  ] as const)("names the %s %s, and puts it at the %s", (from, name, side) => {
    const { article } = setup({ from });
    expect(article).toHaveAccessibleName(name);
    expect(article).toHaveAttribute("data-align", side);
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent(`${name} said`);
  });

  it("puts all in one column with align start", () => {
    const { article } = setup({ from: "user", align: "start" });
    expect(article).toHaveAttribute("data-align", "start");
  });

  it("lets the heading be translated", () => {
    setup({ author: "Nadia", headingLabel: (author) => `${author} schreibt` });
    expect(screen.getByRole("heading")).toHaveTextContent("Nadia schreibt");
  });

  it("gives a user a bubble and the others plain text, until told otherwise", () => {
    expect(setup({ from: "user" }).content).toHaveAttribute("data-variant", "bubble");
    document.body.innerHTML = "";
    expect(setup().content).toHaveAttribute("data-variant", "plain");
    document.body.innerHTML = "";
    expect(setup({}, { variant: "soft" }).content).toHaveAttribute("data-variant", "soft");
  });

  it("keeps the line breaks and the direction of text, and leaves elements alone", () => {
    expect(setup({}, { children: "One\nTwo" }).content).toHaveClass(
      "whitespace-pre-wrap",
      "[unicode-bidi:plaintext]",
    );
    document.body.innerHTML = "";
    const { content } = setup({}, { children: ["\n", <p key="p">One</p>, "\n"] });
    expect(content).not.toHaveClass("whitespace-pre-wrap");
  });

  it("is busy while it runs, and says so without showing it", () => {
    const { article } = setup({ status: "running" }, { children: "" });
    expect(article).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Running").parentElement).toHaveClass("sr-only");
  });

  it("shows that it broke off, and keeps what had arrived", () => {
    const { article, content } = setup({
      status: "error",
      statusLabels: { error: "The connection was lost" },
    });
    expect(article).not.toHaveAttribute("aria-busy");
    expect(content).toHaveTextContent("Take the 9:40 train.");
    expect(screen.getByText("The connection was lost").parentElement).not.toHaveClass("sr-only");
  });

  it("says nothing of a state when it is done", () => {
    const { article } = setup();
    expect(article.querySelector("[data-slot=message-status]")).toBeNull();
  });

  it("hides the avatar and the header of a follow-up, but not the time from a screen reader", () => {
    const { article } = setup({ grouped: true });
    expect(article.querySelector("[data-slot=message-avatar]")).toHaveClass("invisible");
    expect(article.querySelector("[data-slot=message-header]")).toHaveClass("sr-only");
  });

  it("has its actions in the tab order without a pointer", async () => {
    setup();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Copy" })).toHaveFocus();
  });

  it("says the author once, but another name than the message's too", () => {
    const { article } = setup({ author: "Nadia" });
    const author = article.querySelector("[data-slot=message-author]");
    expect(author).toHaveTextContent("Nadia");
    expect(author).toHaveAttribute("aria-hidden", "true");
    render(<MessageAuthor data-testid="own">Nova</MessageAuthor>);
    expect(screen.getByTestId("own")).not.toHaveAttribute("aria-hidden");
  });

  it("renders as another element", () => {
    render(<Message from="user" render={<li />} data-testid="item" />);
    expect(screen.getByTestId("item").tagName).toBe("LI");
  });
});

describe("MessageTime", () => {
  const draw = (props: Parameters<typeof MessageTime>[0]) =>
    render(<MessageTime locale="en-GB" timeZone="Europe/Berlin" {...props} />).container;

  it("writes the time of day, with the full date behind it", () => {
    const time = draw({ value: "2026-12-24T14:05:00Z" }).querySelector("time");
    expect(time).toHaveTextContent("15:05");
    expect(time).toHaveAttribute("datetime", "2026-12-24T14:05:00.000Z");
    expect(time?.title).toMatch(/Thursday,? 24 December 2026/);
  });

  it("writes other parts when asked", () => {
    const box = draw({ value: Date.UTC(2026, 11, 24), format: { day: "numeric", month: "short" } });
    expect(box).toHaveTextContent("24 Dec");
  });

  it.each([null, undefined, "yesterday", "2026-12-24T14:05:00", Number.NaN])(
    "draws nothing for %s",
    (value) => {
      expect(draw({ value })).toBeEmptyDOMElement();
    },
  );

  it("draws on a server", () => {
    expect(renderToString(<MessageTime value={0} />)).toContain("12:00");
  });
});
