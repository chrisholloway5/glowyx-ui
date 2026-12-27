import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentProps, createRef, forwardRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { ChatNotice } from "./chat-notice.js";
import {
  Conversation,
  ConversationContent,
  ConversationHistory,
  ConversationJump,
  type ConversationProps,
  type UseConversationReturn,
  useConversation,
} from "./conversation.js";
import { Message, MessageContent, type MessageProps } from "./message.js";
import { Prose } from "./prose.js";
import { StreamingText } from "./streaming-text.js";

let api: UseConversationReturn;
function Api() {
  api = useConversation();
  return null;
}

interface ChatProps extends ConversationProps {
  answer?: ComponentProps<typeof MessageContent>["children"];
  answerStatus?: MessageProps["status"];
}

const Chat = forwardRef<HTMLElement, ChatProps>(function Chat(
  { answer = "At noon.", answerStatus, children, ...props },
  ref,
) {
  return (
    <Conversation ref={ref} {...props}>
      <ConversationContent data-testid="column">
        <Message from="user" messageId="q1">
          <MessageContent>When does the boat leave?</MessageContent>
        </Message>
        <Message from="assistant" messageId="a1" status={answerStatus}>
          <MessageContent>{answer}</MessageContent>
        </Message>
      </ConversationContent>
      {children}
      <Api />
    </Conversation>
  );
});

const said = () => document.querySelector("[data-slot=announcer]")?.textContent;
/** All that is written into the live region, one after the other. */
function listen() {
  const heard: string[] = [];
  const region = document.querySelector("[data-slot=announcer]") as HTMLElement;
  const observer = new MutationObserver(() => {
    if (region.textContent) heard.push(region.textContent);
  });
  observer.observe(region, { childList: true, characterData: true, subtree: true });
  return heard;
}

describe("Conversation", () => {
  it("is a named log that doesn't read itself aloud", async () => {
    const viewport = createRef<HTMLElement>();
    const { container } = render(
      <Chat label="Harbour" viewportRef={viewport}>
        <ConversationJump />
      </Chat>,
    );
    const log = screen.getByRole("log", { name: "Harbour" });
    expect(log).toHaveAttribute("aria-live", "off");
    expect(viewport.current).toBe(log);
    expect(within(log).getAllByRole("article")).toHaveLength(2);
    await expectNoA11yViolations(container);
  });

  it("hands props, classes and refs to its own elements", () => {
    const root = createRef<HTMLElement>();
    render(<Chat ref={root} id="chat" className="h-96" />);
    expect(root.current).toHaveAttribute("id", "chat");
    expect(root.current).toHaveClass("h-96", "flex");
    expect(screen.getByTestId("column")).toHaveAttribute("data-width", "narrow");
  });

  it("is laid out from its end by a server, unless it opens at its start", () => {
    expect(renderToString(<Chat />)).toContain("flex-col-reverse");
    expect(renderToString(<Chat follow={false} />)).not.toContain("flex-col-reverse");
    render(<Chat />);
    expect(screen.getByRole("log")).not.toHaveClass("flex-col-reverse");
  });

  it("says what a part misses when it stands alone", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ConversationContent />)).toThrow(
      "Glowyx UI: ConversationContent must be used inside a Conversation.",
    );
    expect(() => render(<Api />)).toThrow(
      "Glowyx UI: useConversation must be used inside a Conversation.",
    );
    error.mockRestore();
  });

  it("gives false for a message that it doesn't have", async () => {
    render(<Chat />);
    await expect(api.scrollToMessage("gone")).resolves.toBe(false);
    expect(api.atEnd).toBe(true);
  });
});

describe("what a Conversation says", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  it("tells once that an answer of 500 pieces has started and once that it is complete", async () => {
    const { rerender } = render(<Chat />);
    const heard = listen();
    rerender(<Chat status="submitted" answer="" />);
    await pass(1000);
    expect(heard).toEqual([]);
    for (let piece = 1; piece <= 500; piece++) {
      rerender(<Chat status="streaming" answer={"word ".repeat(piece)} />);
      await pass(10);
    }
    rerender(<Chat status="idle" answer={"word ".repeat(500)} />);
    await pass(1000);
    expect(heard).toEqual(["Answer started", "Answer complete"]);
  });

  it("tells that an answer has failed or was stopped", async () => {
    const { rerender } = render(<Chat status="streaming" />);
    await pass(1000);
    expect(said()).toBe("");
    rerender(<Chat status="error" />);
    await pass(1000);
    expect(said()).toBe("The answer failed");
    rerender(<Chat status="streaming" />);
    await pass(1000);
    rerender(<Chat status="idle" answerStatus="stopped" />);
    await pass(1000);
    expect(said()).toBe("Answer stopped");
  });

  it("leaves what went wrong to a notice in the message", async () => {
    const { rerender } = render(<Chat status="streaming" />);
    const heard = listen();
    rerender(<Chat status="error" answer={<ChatNotice kind="error" />} />);
    await pass(1000);
    rerender(<Chat status="idle" answer={<ChatNotice kind="stopped" />} />);
    await pass(1000);
    expect(heard).toEqual([]);
    // This one stands below a whole answer.
    rerender(<Chat status="streaming" />);
    rerender(<Chat status="idle" answer={<ChatNotice kind="info" />} />);
    await pass(1000);
    expect(heard).toEqual(["Answer complete"]);
  });

  it("reads the whole answer when asked to, but only names code and tables", async () => {
    const answer = (
      <>
        <h4>Boats</h4>
        <p>
          They leave <strong>at noon</strong>.
        </p>
        <ul>
          <li>Bring a coat</li>
          <li>Come early!</li>
        </ul>
        <pre>{"one\ntwo\nthree\n"}</pre>
        <table>
          <tbody>
            <tr>
              <td>12:00</td>
            </tr>
            <tr>
              <td>18:00</td>
            </tr>
          </tbody>
        </table>
        <button type="button">Copy</button>
        <span aria-hidden="true">*</span>
      </>
    );
    const { rerender } = render(<Chat announce="answer" status="streaming" />);
    rerender(<Chat announce="answer" status="idle" answer={answer} />);
    await pass(1000);
    expect(said()).toBe(
      "Boats. They leave at noon. Bring a coat. Come early! Code, 3 lines. Table, 2 rows.",
    );
  });

  it("waits with the answer until its last words are drawn", async () => {
    const drawn = (text: string, streaming = false) => (
      <Prose render={<StreamingText text={text} streaming={streaming} />} />
    );
    const { rerender } = render(
      <Chat announce="answer" status="streaming" answer={drawn("It leaves", true)} />,
    );
    const whole = "It leaves at noon. In a storm it leaves an hour later.";
    rerender(<Chat announce="answer" status="idle" answer={drawn(whole)} />);
    expect(screen.queryByText(whole)).toBeNull();
    // In steps, as React draws only between them.
    for (let step = 0; step < 30; step++) await pass(50);
    expect(said()).toBe(whole);
  });

  it("says nothing when it is told so, and takes other words", async () => {
    const { rerender } = render(<Chat announce={false} status="streaming" />);
    rerender(<Chat announce={false} status="idle" />);
    await pass(1000);
    expect(said()).toBe("");
    const labels = { finished: "Fertig" };
    rerender(<Chat labels={labels} status="streaming" />);
    rerender(<Chat labels={labels} status="idle" />);
    await pass(1000);
    expect(said()).toBe("Fertig");
  });
});

describe("ConversationJump", () => {
  it("can't be seen or reached while the end is in view", () => {
    render(
      <Chat>
        <ConversationJump />
      </Chat>,
    );
    const jump = document.querySelector("[data-slot=conversation-jump]");
    expect(jump).toHaveClass("invisible");
    expect(jump).toHaveAttribute("data-hidden");
    expect(jump).toHaveAccessibleName("Go to the latest message");
  });

  it.each([
    [1, "1 new message"],
    [3, "3 new messages"],
    [250, "99+ new messages"],
  ])("with a count of %i it is named %s", (count, name) => {
    render(
      <Chat>
        <ConversationJump count={count} />
      </Chat>,
    );
    expect(document.querySelector("[data-slot=conversation-jump]")).toHaveAccessibleName(name);
  });

  it("takes other words, and a press of the app's own", async () => {
    const onClick = vi.fn();
    render(
      <Chat>
        <ConversationJump count={2} labels={{ fresh: (n) => `${n} neue` }} onClick={onClick} />
      </Chat>,
    );
    const jump = screen.getByText("2 neue").closest("button") as HTMLElement;
    await userEvent.click(jump, { pointerEventsCheck: 0 });
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("ConversationHistory", () => {
  it("asks once at a time, and shows an error with a way to try again", async () => {
    let settle: ((failed?: boolean) => void) | undefined;
    const onLoadMore = vi.fn(
      () =>
        new Promise<void>((done, fail) => {
          settle = (failed) => (failed ? fail(new Error("No network")) : done());
        }),
    );
    render(
      <Conversation>
        <ConversationContent>
          <ConversationHistory hasMore auto={false} onLoadMore={onLoadMore} />
          <Message from="user" />
        </ConversationContent>
      </Conversation>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Load older messages" }));
    await userEvent.click(screen.getByRole("button", { name: "Loading older messages" }));
    expect(onLoadMore).toHaveBeenCalledOnce();
    act(() => settle?.(true));
    await screen.findByText("The older messages didn't load.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onLoadMore).toHaveBeenCalledTimes(2);
    act(() => settle?.());
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });

  it("draws no words when nothing is older", () => {
    render(
      <Conversation>
        <ConversationContent>
          <ConversationHistory hasMore={false} onLoadMore={async () => {}} data-testid="history" />
        </ConversationContent>
      </Conversation>,
    );
    expect(screen.getByTestId("history")).toHaveTextContent("");
    expect(screen.queryByRole("button")).toBeNull();
  });
});
