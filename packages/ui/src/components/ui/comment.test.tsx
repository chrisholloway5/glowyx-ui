import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button } from "./button.js";
import {
  Comment,
  type CommentData,
  CommentForm,
  type CommentProps,
  CommentReplies,
  CommentThread,
} from "./comment.js";

const ana = { name: "Ana Silva" };
const ben = { name: "Ben Okoro" };
const mia = { name: "Mia Lund" };
const time = "2024-03-05T09:30:00Z";

const One = (props: Partial<CommentProps>) => (
  <Comment author={ana} time={time} {...props}>
    {props.children ?? "The gate sticks again."}
  </Comment>
);

/** Ana, answered by Ben, answered by Mia, and so on, as deep as there are names. */
const chain = (...names: string[]): CommentData[] =>
  names.reduceRight<CommentData[]>(
    (replies, name) => [{ id: name, author: { name }, time, body: `I am ${name}.`, replies }],
    [],
  );
const depthOf = (element: Element) => {
  let depth = 0;
  for (let at = element.closest("ol"); at; at = at.parentElement?.closest("ol") ?? null) depth++;
  return depth;
};
const article = (name: RegExp | string) => screen.getByRole("article", { name });
const box = () => screen.getByRole<HTMLTextAreaElement>("textbox");

function Editable() {
  const [editing, setEditing] = useState(false);
  return (
    <One actions={!editing && <Button onClick={() => setEditing(true)}>Edit</Button>}>
      {editing ? (
        <CommentForm
          defaultValue="The gate"
          onSubmit={() => setEditing(false)}
          onCancel={() => setEditing(false)}
        />
      ) : (
        "The gate"
      )}
    </One>
  );
}

describe("Comment", () => {
  beforeEach(() => history.replaceState(null, "", "/"));
  afterEach(() => vi.useRealTimers());

  it("is an article named by who wrote it and when", async () => {
    const { container } = render(<One edited badge={<i>Author</i>} id="c-1" />);
    expect(article(/^Ana Silva .*2024/)).toHaveTextContent("Edited");
    expect(screen.getByRole("link", { name: /2024/ })).toHaveAttribute("href", "#c-1");
    await expectNoA11yViolations(container);
  });

  it("shows tags in the text as text", () => {
    render(<One>{'<img src="x" onerror="boom()">\nand a line'}</One>);
    expect(screen.queryByRole("img")).toBeNull();
    expect(document.querySelector("[data-slot=comment-body]")?.textContent).toBe(
      '<img src="x" onerror="boom()">\nand a line',
    );
  });

  it("says how far it is, and offers another try", async () => {
    const [onRetry, onDelete] = [vi.fn(), vi.fn()];
    const { rerender } = render(<One state="pending" />);
    expect(article("Ana Silva")).toHaveAttribute("aria-busy", "true");
    expect(article("Ana Silva")).toHaveTextContent("Sending");
    rerender(<One state="failed" onRetry={onRetry} onDelete={onDelete} />);
    expect(article("Ana Silva")).toHaveTextContent(/Not sent.*The gate sticks again/);
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onRetry).toHaveBeenCalledOnce();
    expect(onDelete).toHaveBeenCalledOnce();
    rerender(<One state="resolved" />);
    expect(article(/Ana/)).toHaveTextContent("Resolved");
  });

  it("keeps the place and the replies of one that was removed", () => {
    render(
      <One
        state="removed"
        onReply={() => {}}
        replies={
          <CommentReplies>
            <Comment author={ben} time={time}>
              I oiled it.
            </Comment>
          </CommentReplies>
        }
      />,
    );
    const removed = article("Comment removed");
    expect(removed).not.toHaveTextContent("Ana");
    expect(removed).not.toHaveTextContent("The gate");
    expect(within(removed).getByRole("article", { name: /Ben/ })).toBeVisible();
    expect(screen.queryByRole("button", { name: /Reply/ })).toBeNull();
  });

  it("draws on a server", () => {
    expect(renderToString(<One onReply={() => {}} />)).toContain("The gate sticks again.");
  });
});

describe("Reply", () => {
  it("opens a box that has the focus, and Cancel gives it back", async () => {
    const user = userEvent.setup();
    const { container } = render(<One onReply={() => {}} />);
    const reply = screen.getByRole("button", { name: "Reply to Ana Silva" });
    await user.click(reply);
    expect(box()).toHaveFocus();
    expect(box()).toHaveAccessibleName("Reply to Ana Silva");
    await expectNoA11yViolations(container);
    await user.keyboard("Still sticks");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("textbox")).toBeNull();
    await waitFor(() => expect(reply).toHaveFocus());
    // What was written is still there.
    await user.click(reply);
    expect(box()).toHaveValue("Still sticks");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(reply).toHaveFocus());
  });

  it("shows the answer at once, keeps it when it fails, and sends it again", async () => {
    const user = userEvent.setup();
    const answers: { arrive: () => void; fail: () => void }[] = [];
    const onReply = vi.fn(
      () =>
        new Promise<void>((arrive, fail) => {
          answers.push({ arrive, fail: () => fail(new Error("offline")) });
        }),
    );
    render(<One onReply={onReply} user={mia} />);
    await user.click(screen.getByRole("button", { name: "Reply to Ana Silva" }));
    await user.keyboard("  I'll bring oil.  ");
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(onReply).toHaveBeenCalledExactlyOnceWith("I'll bring oil.");
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(article("Mia Lund")).toHaveTextContent(/Sending.*I'll bring oil/);
    await act(async () => answers[0]?.fail());
    expect(article("Mia Lund")).toHaveTextContent(/Not sent.*I'll bring oil/);
    await user.click(screen.getByRole("button", { name: "Retry" }));
    expect(onReply).toHaveBeenLastCalledWith("I'll bring oil.");
    expect(article("Mia Lund")).toHaveTextContent("Sending");
    // The button that was pressed has gone.
    expect(screen.getByRole("button", { name: "Reply to Ana Silva" })).toHaveFocus();
    await act(async () => answers[1]?.arrive());
    expect(screen.queryByRole("article", { name: "Mia Lund" })).toBeNull();
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Comment sent"));
  });
});

describe("Reply on its way", () => {
  it("can't be sent again from a box that was closed and opened", async () => {
    const user = userEvent.setup();
    let arrive = () => {};
    const onReply = vi.fn(() => new Promise<void>((resolve) => (arrive = resolve)));
    render(<One onReply={onReply} />);
    const reply = screen.getByRole("button", { name: "Reply to Ana Silva" });
    await user.click(reply);
    await user.keyboard("Hello{Control>}{Enter}{/Control}");
    await user.click(reply);
    expect(screen.queryByRole("textbox")).toBeNull();
    await user.click(reply);
    expect(box()).toHaveAttribute("readonly");
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(onReply).toHaveBeenCalledOnce();
    await act(async () => arrive());
    expect(screen.queryByRole("textbox")).toBeNull();
    await user.click(reply);
    expect(box()).toHaveValue("");
  });

  it("doesn't draw the replies again at each letter", async () => {
    const user = userEvent.setup();
    const replies = vi.fn((count: number) => `${count} answers`);
    render(
      <CommentThread
        label="Comments"
        comments={chain("A", "B")}
        onReply={() => {}}
        labels={{ replies }}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Reply to A" }));
    expect(replies).toHaveBeenCalled();
    replies.mockClear();
    await user.type(box(), "Thanks");
    expect(box()).toHaveValue("Thanks");
    expect(replies).not.toHaveBeenCalled();
  });
});

describe("CommentForm", () => {
  it("counts in your own words, and says once what is too much", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <CommentForm
        onSubmit={() => {}}
        maxLength={5}
        labels={{
          limit: (max) => `Höchstens ${max} Zeichen`,
          left: (left) => `Noch ${left} Zeichen`,
          tooLong: (over) => `${over} Zeichen zu viel`,
        }}
      />,
    );
    expect(container).toHaveTextContent("Höchstens 5 Zeichen");
    await user.type(box(), "Viere");
    await waitFor(() => expect(container).toHaveTextContent("Noch 0 Zeichen"));
    await user.keyboard("rl");
    await user.click(screen.getByRole("button", { name: "Comment" }));
    expect(box()).toHaveAccessibleDescription("2 Zeichen zu viel");
    expect(container).not.toHaveTextContent(/character/);
    const seen = [...container.querySelectorAll("p,[data-slot^=character-count-]")].filter(
      (element) => /zu viel/.test(element.textContent ?? ""),
    );
    expect(seen).toHaveLength(1);
  });

  it("sends with Ctrl+Enter, and not nothing", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CommentForm onSubmit={onSubmit} />);
    await user.click(box());
    await user.keyboard("  {Enter}{Control>}{Enter}{/Control}");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(box()).toBeInvalid();
    expect(box()).toHaveAccessibleDescription("Write something first.");
    await user.keyboard("One{Enter}Two");
    expect(box()).not.toBeInvalid();
    expect(onSubmit).not.toHaveBeenCalled();
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith("One\nTwo");
    expect(box()).toHaveValue("");
  });

  it("keeps the words in the box until they have arrived, without an author", async () => {
    const user = userEvent.setup();
    let fail = () => {};
    const onSubmit = vi.fn(
      () => new Promise<void>((_, no) => (fail = () => no(new Error("offline")))),
    );
    render(<CommentForm onSubmit={onSubmit} defaultValue="Old words" submitLabel="Save" />);
    await user.click(screen.getByRole("button", { name: "Save" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(box()).toHaveAttribute("readonly");
    await act(async () => fail());
    expect(box()).toHaveValue("Old words");
    expect(box()).toHaveAccessibleDescription("The comment wasn't sent. Try again.");
    expect(box()).not.toHaveAttribute("readonly");
  });

  it("lets more be written than may be sent", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CommentForm onSubmit={onSubmit} maxLength={5} />);
    await user.type(box(), "Seventy");
    expect(box()).toHaveValue("Seventy");
    await user.click(screen.getByRole("button", { name: "Comment" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(box()).toHaveAccessibleDescription("That is 2 characters too many.");
  });

  it("gives the focus back to the button that opened it, also when that had gone", async () => {
    const user = userEvent.setup();
    render(<Editable />);
    await user.click(screen.getByRole("button", { name: "Edit" }));
    expect(box()).toHaveFocus();
    expect(box().selectionStart).toBe(8);
    // Changed words don't go by one key.
    await user.keyboard("s{Escape}");
    expect(box()).toHaveValue("The gates");
    await user.keyboard("{Backspace}{Escape}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Edit" })).toHaveFocus());
  });
});

describe("CommentThread", () => {
  beforeEach(() => history.replaceState(null, "", "/"));

  it("nests replies in lists, and keeps deep ones at the last level with a name", async () => {
    const { container } = render(
      <CommentThread label="Comments" comments={chain("A", "B", "C", "D", "E")} />,
    );
    expect(screen.getByRole("region", { name: "Comments" })).toBeInTheDocument();
    const depths = screen.getAllByRole("article").map(depthOf);
    expect(depths).toEqual([1, 2, 3, 3, 3]);
    expect(article(/^C/)).not.toHaveTextContent("Replying to");
    expect(article(/^D/)).toHaveTextContent("Replying to C");
    expect(article(/^E/)).toHaveTextContent("Replying to D");
    expect(screen.getByRole("button", { name: "4 replies" })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it("folds replies in place", async () => {
    const user = userEvent.setup();
    render(<CommentThread label="Comments" comments={chain("A", "B")} />);
    const fold = screen.getByRole("button", { name: "1 reply" });
    expect(fold).toHaveAttribute("aria-expanded", "true");
    await user.click(fold);
    await waitFor(() => expect(screen.queryByRole("article", { name: /^B/ })).toBeNull());
    await user.click(fold);
    expect(article(/^B/)).toBeInTheDocument();
  });

  it("draws no line for replies that there aren't", () => {
    const { rerender } = render(<One replies={<CommentReplies>{[]}</CommentReplies>} />);
    const line = () => document.querySelector("[data-slot=comment-line]");
    expect(line()).toBeNull();
    rerender(
      <One
        replies={
          <CommentReplies>
            <Comment author={ben}>I oiled it.</Comment>
          </CommentReplies>
        }
      />,
    );
    expect(line()).not.toBeNull();
  });

  it("takes comments without a time for the newest", () => {
    const at = (id: string, day?: number): CommentData => ({
      ...{ id, author: ana, body: id },
      time: day ? `2024-03-0${day}T10:00:00Z` : null,
    });
    render(
      <CommentThread
        label="Comments"
        order="newest"
        comments={[at("one", 1), at("sending"), at("three", 3), at("two", 2)]}
      />,
    );
    expect(
      [...document.querySelectorAll("[data-slot=comment-body]")].map((body) => body.textContent),
    ).toEqual(["sending", "three", "two", "one"]);
  });

  it("begins with the oldest or the newest, and leaves the replies as they came", () => {
    const comments: CommentData[] = [
      { id: 1, author: ana, time: "2024-03-01T10:00:00Z", body: "one" },
      {
        ...{ id: 2, author: ben, time: "2024-03-03T10:00:00Z", body: "two" },
        replies: [
          { id: 3, author: mia, time: "2024-03-04T10:00:00Z", body: "three" },
          { id: 4, author: ana, time: "2024-03-05T10:00:00Z", body: "four" },
        ],
      },
    ];
    const order = () =>
      [...document.querySelectorAll("[data-slot=comment-body]")].map((body) => body.textContent);
    const { rerender } = render(<CommentThread label="Comments" comments={comments} />);
    expect(order()).toEqual(["one", "two", "three", "four"]);
    rerender(<CommentThread label="Comments" comments={comments} order="newest" />);
    expect(order()).toEqual(["two", "three", "four", "one"]);
  });

  it("opens the folds that an address points into, and tints the comment", async () => {
    const seen = vi.fn();
    Element.prototype.scrollIntoView = seen;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 5000));
    render(
      <CommentThread
        label="Comments"
        comments={chain("A", "B")}
        renderComment={(comment, props) => (
          <Comment
            {...props}
            replies={
              comment.replies?.length ? (
                <CommentReplies defaultOpen={false}>
                  <Comment author={ben} id="comment-12">
                    I oiled it.
                  </Comment>
                </CommentReplies>
              ) : undefined
            }
          />
        )}
      />,
    );
    const fold = screen.getByRole("button", { name: "1 reply" });
    expect(fold).toHaveAttribute("aria-expanded", "false");
    act(() => {
      location.hash = "#comment-12";
    });
    await waitFor(() => expect(fold).toHaveAttribute("aria-expanded", "true"));
    expect(article("Ben Okoro")).toHaveAttribute("data-target");
    await waitFor(() => expect(seen).toHaveBeenCalled());
    vi.restoreAllMocks();
  });

  it("hands on whom an answer is for, and what renderComment needs", async () => {
    const user = userEvent.setup();
    const onReply = vi.fn();
    const comments = chain("A").map((comment) => ({ ...comment, likes: 3 }));
    render(
      <CommentThread
        label="Comments"
        comments={comments}
        onReply={onReply}
        renderComment={(comment, props) => (
          <Comment {...props} actions={<span>{comment.likes} likes</span>} />
        )}
      />,
    );
    expect(screen.getByText("3 likes")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reply to A" }));
    await user.keyboard("Hello");
    await user.click(screen.getByRole("button", { name: "Reply" }));
    expect(onReply).toHaveBeenCalledExactlyOnceWith("Hello", comments[0]);
  });

  it("speaks another language", async () => {
    render(
      <CommentThread
        label="Kommentare"
        comments={chain("A", "B")}
        onReply={() => {}}
        labels={{
          reply: "Antworten",
          replyTo: (name) => `Antworten auf ${name}`,
          replies: (count) => `${count} Antwort`,
        }}
      />,
    );
    expect(screen.getByRole("button", { name: "Antworten auf B" })).toHaveTextContent("Antworten");
    expect(screen.getByRole("button", { name: "1 Antwort" })).toBeInTheDocument();
  });
});
