// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { installObserverMocks } from "../../../../../packages/ui/test/observers";
import { testSectionContract, textsIn } from "../../../../../packages/ui/test/section-contract";
import { AiChat } from "./ai-chat";
import * as data from "./ai-chat-data";
import { type Block, blocksOf, type Inline, inlinesOf } from "./ai-chat-parse";
import type { Chat, Turn } from "./ai-chat-types";

beforeAll(() => {
  installObserverMocks();
  // The day of the sample.
  vi.useFakeTimers({ now: Date.parse(data.now), toFake: ["Date"] });
});
afterAll(() => void vi.useRealTimers());
afterEach(() => {
  cleanup();
  // Unsent words.
  sessionStorage.clear();
});

const newOne = { ...data.sample, open: undefined };

testSectionContract(AiChat, {
  landmark: "none",
  level: 1,
  looks: [
    { sample: newOne },
    { sample: { ...data.sample, open: "names" } },
    { sample: { ...data.sample, open: "oven" } },
    { sample: { ...data.sample, open: "coeliac" } },
    { sample: { ...data.sample, open: "allergens" } },
  ],
  optional: { starters: [], models: [], files: null },
  // The list to choose from comes right after the page. A button with the same name stands in its place.
  changing: "[data-slot=ai-chat-models-waiting], [data-slot=searchable-select-trigger]",
  data,
  // The words of an answer are drawn from Markdown, and most stand in conversations that aren't open. The
  // tests below look for them.
  later: [data.text.greeting, data.timeZone, ...textsIn([data.sample, data.starters, data.models])],
});

const list = () => screen.getByRole("navigation", { name: "Conversations" });
const talk = () => screen.getByRole("log");
const box = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Your question" });
const open = (name: RegExp) => fireEvent.click(within(list()).getByRole("button", { name }));

const turn = (more: Partial<Turn>): Turn => ({
  id: "a",
  from: "assistant",
  status: "done",
  createdAt: Date.parse(data.now),
  parts: [{ type: "text", text: "Yes." }],
  ...more,
});
const asked = turn({ id: "q", from: "user", parts: [{ type: "text", text: "Is it?" }] });

function chatWith(messages: readonly Turn[], more: Partial<Chat> = {}): Chat {
  return {
    messages,
    status: "idle",
    send: vi.fn(),
    stop: vi.fn(),
    resume: vi.fn(),
    retry: vi.fn(),
    edit: vi.fn(),
    showVersion: vi.fn(),
    chats: [{ id: "one", title: "One", updatedAt: Date.parse(data.now), status: "done" }],
    chatId: "one",
    openChat: vi.fn(),
    newChat: vi.fn(),
    renameChat: vi.fn(),
    deleteChat: vi.fn(),
    restoreChat: vi.fn(),
    ...more,
  };
}

describe("an answer", () => {
  it("says who wrote it and what it stands on, and that a source is gone", () => {
    render(<AiChat />);
    const [first, second] = within(talk()).getAllByRole("group", { name: "About this answer" });
    expect(first?.textContent).toContain("Written by a model");
    expect(first?.textContent).toContain("No source: this comes from what the model has learned.");
    expect(second?.textContent).toContain("Stands on 2 sources");
    const links = within(second as HTMLElement).getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(second?.textContent).toContain("Not there any more");
  });

  it("says nothing of a source before it is complete", () => {
    render(
      <AiChat chat={chatWith([asked, turn({ status: "running" })], { status: "streaming" })} />,
    );
    const about = screen.getByRole("group", { name: "About this answer" });
    expect(about.textContent).toContain("Written by a model");
    expect(about.textContent).not.toContain("No source");
    expect(screen.queryByRole("button", { name: "Copy the answer" })).toBeNull();
  });

  it("and a question lead to their other versions", () => {
    const version = { index: 1, count: 2 };
    const chat = chatWith([{ ...asked, version }, turn({ version })]);
    render(<AiChat chat={chat} />);
    fireEvent.click(screen.getByRole("button", { name: "The way you asked it before" }));
    expect(chat.showVersion).toHaveBeenLastCalledWith("q", 0);
    fireEvent.click(screen.getByRole("button", { name: "The answer before" }));
    expect(chat.showVersion).toHaveBeenLastCalledWith("a", 0);
  });

  it("keeps the mark that somebody gave it, and says so in words", async () => {
    const onRate = vi.fn();
    render(<AiChat chat={chatWith([asked, turn({})])} onRate={onRate} />);
    await userEvent.click(screen.getByRole("button", { name: "Something is wrong" }));
    expect(onRate).toHaveBeenCalledWith("a", "down");
    expect(screen.getByText("You marked this answer as wrong.")).toBeTruthy();
    // Nobody would read what is written there.
    expect(screen.queryByText("What is wrong with it?")).toBeNull();
  });

  it("asks what is wrong with it where somebody reads that", async () => {
    render(<AiChat chat={chatWith([asked, turn({})])} onFeedback={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Something is wrong" }));
    // Its form comes along now, and not with every page.
    expect(await screen.findByText("What is wrong with it?")).toBeTruthy();
  });

  it("isn't drawn anew at each word of the one below it", async () => {
    const read = vi.fn(() => turn({}).parts);
    const first = Object.defineProperty(turn({ id: "first" }), "parts", { get: read });
    const messages = (text: string) => [
      asked,
      first,
      { ...asked, id: "q2" },
      turn({ status: "running", parts: [{ type: "text", text }] }),
    ];
    // An app gives a new set of functions at each word.
    const draw = (text: string) => (
      <AiChat chat={chatWith(messages(text), { status: "streaming" })} onRate={() => {}} />
    );
    const { rerender } = render(draw("One"));
    const before = read.mock.calls.length;
    rerender(draw("One two"));
    rerender(draw("One two three"));
    await waitFor(() => expect(talk().textContent).toContain("One two three"));
    expect(read.mock.calls.length).toBe(before);
  });

  it("that was stopped goes on, or is given once more", () => {
    const chat = chatWith([asked, turn({ status: "stopped" })]);
    render(<AiChat chat={chat} />);
    fireEvent.click(screen.getByRole("button", { name: "Go on" }));
    expect(chat.resume).toHaveBeenCalledOnce();
    fireEvent.click(screen.getAllByRole("button", { name: "Answer once more" })[0] as HTMLElement);
    expect(chat.retry).toHaveBeenCalledWith("a");
  });

  it("that was cut off goes on with a question", () => {
    const parts = [...turn({}).parts, { type: "notice", kind: "cut-off" } as const];
    const chat = chatWith([asked, turn({ parts })]);
    render(<AiChat chat={chat} />);
    fireEvent.click(screen.getByRole("button", { name: "Go on" }));
    expect(chat.send).toHaveBeenCalledWith("Go on from where you stopped.", []);
  });

  it("that broke off in the middle goes on too, and one without a word can't", () => {
    const chat = chatWith([asked, turn({ status: "error" })], { status: "error" });
    const { rerender } = render(<AiChat chat={chat} />);
    fireEvent.click(screen.getByRole("button", { name: "Go on" }));
    expect(chat.send).toHaveBeenCalledWith("Go on from where you stopped.", []);
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
    rerender(<AiChat chat={chatWith([asked, turn({ status: "error", parts: [] })])} />);
    expect(screen.queryByRole("button", { name: "Go on" })).toBeNull();
  });

  it("that failed can be tried again, and one that was refused asked in other words", () => {
    const failed = chatWith([asked, turn({ status: "error", parts: [] })], { status: "error" });
    const { rerender } = render(<AiChat chat={failed} />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(failed.retry).toHaveBeenCalledWith("a");
    const parts = [{ type: "notice", kind: "declined" } as const];
    rerender(<AiChat chat={chatWith([asked, turn({ parts })])} />);
    fireEvent.click(screen.getByRole("button", { name: "Ask in other words" }));
    expect(
      screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Change the question" }).value,
    ).toBe("Is it?");
  });
});

describe("the list", () => {
  it("tells conversations with the same title apart, also in the search", async () => {
    render(<AiChat />);
    expect(within(list()).getAllByRole("button", { name: /^Flour order/ })).toHaveLength(3);
    await userEvent.type(screen.getByRole("searchbox"), "flour 24");
    expect(within(list()).getAllByRole("button", { name: /^Flour order/ })).toHaveLength(1);
  });

  it("gives a deleted conversation back", async () => {
    render(<AiChat />);
    await userEvent.click(
      screen.getByRole("button", { name: "Options for What the oven log says" }),
    );
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete" }));
    expect(within(list()).queryByRole("button", { name: /^What the oven log/ })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(within(list()).getByRole("button", { name: /^What the oven log/ })).toBeTruthy();
    expect(within(talk()).getByText("The answer broke off")).toBeTruthy();
  });

  it("says that there are none", () => {
    render(<AiChat chat={chatWith([], { chats: [], chatId: null })} />);
    expect(within(list()).getByText("No conversations yet")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "What do you want to work out?" })).toBeTruthy();
  });
});

describe("the box", () => {
  it("takes a question to begin with, and doesn't send it", () => {
    render(<AiChat sample={newOne} />);
    fireEvent.click(screen.getByRole("button", { name: "Scale my brioche to 60 buns" }));
    expect(box().value).toBe("Scale my brioche to 60 buns");
    expect(document.activeElement).toBe(box());
  });

  it.each([
    ["no", () => false],
    ["no, later", () => Promise.resolve(false)],
    ["an error", () => Promise.reject(new Error("offline"))],
  ])("gives the words back that couldn't be sent, and says so, with %s", async (how, send) => {
    // Each conversation keeps its own words.
    render(<AiChat chat={chatWith([], { send, chatId: how })} />);
    await userEvent.type(box(), "Is it?{Enter}");
    expect(box().value).toBe("Is it?");
    expect(screen.getByText(data.labels.notSent)).toBeTruthy();
  });

  it("refuses a file in words, and sends none that can't be read", async () => {
    const chat = chatWith([], { chatId: "files" });
    const readFile = vi.fn().mockRejectedValue(new Error("gone"));
    const { container } = render(<AiChat chat={chat} readFile={readFile} />);
    const input = container.querySelector("input[type=file]") as HTMLInputElement;
    const big = new File(["x"], "scan.pdf", { type: "application/pdf" });
    Object.defineProperty(big, "size", { value: 24_000_000 });
    fireEvent.change(input, { target: { files: [big] } });
    expect(screen.getByText("scan.pdf is too large. A file may have 10 MB at most.")).toBeTruthy();
    fireEvent.change(input, {
      target: { files: [new File(["x"], "order.txt", { type: "text/plain" })] },
    });
    await act(async () => {});
    expect(screen.getAllByText(/It can't be read/).length).toBeGreaterThan(0);
    await userEvent.type(box(), "What is in it?{Enter}");
    expect(chat.send).not.toHaveBeenCalled();
    expect(box().value).toBe("What is in it?");
    expect(screen.getByText(/^order.txt can't go along/)).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Take order.txt out" }));
    await userEvent.type(box(), "{Enter}");
    expect(chat.send).toHaveBeenCalledWith("What is in it?", []);
  });

  it("has no button for files where a company allows none, and says so to who drops one", () => {
    render(<AiChat files={null} />);
    expect(screen.queryByRole("button", { name: "Attach files" })).toBeNull();
    const files = [new File(["x"], "order.txt", { type: "text/plain" })];
    const form = box().closest("form") as HTMLFormElement;
    fireEvent.drop(form, {
      dataTransfer: { files, items: [], types: ["Files"], getData: () => "" },
    });
    expect(screen.getByText(/Your company has switched that off/)).toBeTruthy();
  });

  it("keeps unsent words with their conversation", async () => {
    render(<AiChat />);
    await userEvent.type(box(), "And with spelt?");
    open(/^Names for a loaf/);
    expect(box().value).toBe("");
    open(/^Rye for Saturday/);
    expect(box().value).toBe("And with spelt?");
  });
});

describe("the Markdown of an answer", () => {
  const words = (text: string): Inline => ({ kind: "text", text });
  const line = (text: string): Block => ({ kind: "paragraph", inside: [words(text)] });

  it("reads what models write, also a block of code that hasn't ended", () => {
    expect(blocksOf("## A\n\none\ntwo\n\n- a\n- b\n\n3. c\n\n```js\nx\n")).toEqual([
      { kind: "heading", level: 2, inside: [words("A")] },
      line("one two"),
      { kind: "list", start: null, items: [[line("a")], [line("b")]] },
      { kind: "list", start: 3, items: [[line("c")]] },
      { kind: "code", language: "js", text: "x\n" },
    ]);
  });

  it("keeps a list within a list, and a quote", () => {
    expect(blocksOf("1. Mix\n   - rye\n   - water\n2. Rest\n\n> slowly\n> and warm")).toEqual([
      {
        kind: "list",
        start: 1,
        items: [
          [line("Mix"), { kind: "list", start: null, items: [[line("rye")], [line("water")]] }],
          [line("Rest")],
        ],
      },
      { kind: "quote", inside: [line("slowly and warm")] },
    ]);
  });

  it("reads a table, and one of which only the first words have come", () => {
    const table = { kind: "table", head: [[words("a")], [words("b")]] };
    const sides = ["start", "end"];
    expect(blocksOf("| a | b |\n|---|--:|\n| 1 |")).toEqual([
      { ...table, sides, rows: [[[words("1")]]] },
    ]);
    for (const half of ["| a | b |", "| a | b |\n|", "| a | b |\n|---|"]) {
      expect(blocksOf(half, true)).toEqual([{ ...table, sides: ["start", "start"], rows: [] }]);
      expect(blocksOf(half)[0]?.kind).toBe("paragraph");
    }
  });

  it("takes the signs from the end of a heading, but not from a word", () => {
    const texts = blocksOf("## Bread ##\n# What is C#\n### #").map(
      (one) => one.kind === "heading" && one.inside,
    );
    expect(texts).toEqual([[words("Bread")], [words("What is C#")], []]);
  });

  it("gives a link whose words name another address its true one", () => {
    expect(inlinesOf("[https://bank.example](https://evil.example/x)")).toEqual([
      {
        kind: "link",
        href: "https://evil.example/x",
        inside: [words("https://evil.example/x")],
      },
    ]);
  });

  it("reads a line of a hundred thousand spaces or signs in a moment", () => {
    const many = 100_000;
    const before = performance.now();
    for (const text of [
      `# ${" ".repeat(many)}x`,
      `# ${"#".repeat(many)}x`,
      `a | b\n|${" ".repeat(many)}x`,
      `a | b\n${"-|".repeat(many)}x`,
      ">".repeat(many),
      "- ".repeat(many),
      "[".repeat(many),
      "[a](".repeat(many / 4),
      "**a ".repeat(many / 4),
      "*a_b ".repeat(many / 5),
      "`a``".repeat(many / 4),
      "<https://".repeat(many / 9),
      "- a\n".repeat(many / 4),
    ]) {
      blocksOf(text, true);
    }
    expect(performance.now() - before).toBeLessThan(2000);
  });

  it("draws no HTML, and no link that runs a script", () => {
    const text = "<img src=x onerror=alert(1)> [here](javascript:alert) [there](https://a.example)";
    render(<AiChat chat={chatWith([asked, turn({ parts: [{ type: "text", text }] })])} />);
    expect(talk().querySelector("img")).toBeNull();
    expect(within(talk()).getAllByRole("link")).toHaveLength(1);
    expect(talk().textContent).toContain("<img src=x onerror=alert(1)> here there");
  });
});
