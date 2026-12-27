import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type ChatPart,
  type ChatTurn,
  createDemoChat,
  type DemoChatOptions,
  type DemoScript,
} from "./demo-chat.js";

const NOW = Date.parse("2026-12-24T09:00:00Z");
const INTRO = "This is a sample. Connect a model to get real answers.";

const script: DemoScript = {
  answers: [
    {
      when: ["tide", "sea"],
      title: "Tides at Whitby",
      steps: [
        { type: "reasoning", text: "Two tides a day, so I look up the harbour." },
        {
          type: "tool",
          name: "get_tides",
          title: "Look up the tides",
          input: { place: "Whitby" },
          output: [{ high: "10:42" }],
          summary: "4 times",
          takes: 2000,
        },
        { type: "text", text: "High water is at **10:42**, and again at 23:05." },
        { type: "source", title: "Harbour office", href: "https://example.com/tides", index: 1 },
      ],
      again: [{ type: "text", text: "At 10:42 in the morning." }],
    },
    {
      when: ["break"],
      steps: [
        { type: "tool", name: "query", error: "The database didn't answer" },
        { type: "notice", kind: "error", details: "504" },
      ],
      again: [{ type: "text", text: "Now it worked." }],
    },
    { when: ["enough"], steps: [{ type: "notice", kind: "limit", lasts: 60_000 }] },
    { when: ["poison"], steps: [{ type: "notice", kind: "declined" }] },
  ],
  otherwise: { steps: [{ type: "text", text: "One.\n\nTwo words more, and then a third line." }] },
};

function open(options: Partial<DemoChatOptions> = {}) {
  const chat = createDemoChat({ script, ...options });
  const unmount = chat.mount();
  return {
    ...chat.actions,
    chat,
    unmount,
    now: chat.read,
    turn: (at: number) => chat.read().messages.at(at) as ChatTurn,
  };
}
const textOf = (turn: ChatTurn | undefined) =>
  turn?.parts.map((part) => (part.type === "text" ? part.text : `[${part.type}]`)).join("|");
const said = (turns: readonly ChatTurn[]) => turns.map((turn) => textOf(turn));
/** Without what the clock says. */
const timeless = (turns: readonly ChatTurn[]) =>
  turns.map(({ createdAt, ...turn }) => ({
    ...turn,
    parts: turn.parts.map((part) => ({ ...part, startedAt: 0, endedAt: 0 })),
  }));
const pass = (ms: number) => vi.advanceTimersByTime(ms);
/** Lets time pass until something is there. */
function until(isThere: () => unknown) {
  for (let i = 0; !isThere(); i++) {
    if (i > 5000) throw new Error("It never comes");
    pass(20);
  }
}
const finish = () => vi.runAllTimers();

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("an answer", () => {
  it("comes after 600 ms, in uneven pieces, and says first that it is a sample", () => {
    const { send, now, turn } = open();
    expect(now()).toMatchObject({ messages: [], status: "idle", chatId: null, chats: [] });
    expect(send("  When is the tide in?\n")).toBe(true);
    expect(now().status).toBe("submitted");
    expect(turn(0)).toMatchObject({
      from: "user",
      status: "done",
      createdAt: NOW,
      parts: [{ type: "text", text: "When is the tide in?" }],
    });
    expect(turn(1)).toMatchObject({ from: "assistant", status: "pending", parts: [] });
    pass(600);
    expect(turn(1).parts).toEqual([]);
    pass(400);
    expect(now().status).toBe("streaming");
    const first = textOf(turn(1)) as string;
    expect(first).not.toBe("");
    expect(INTRO.startsWith(first) && first !== INTRO).toBe(true);
    const lengths = new Set<number>();
    let last = first.length;
    until(() => {
      const { length } = textOf(turn(1)) ?? "";
      lengths.add(length - last);
      last = length;
      return turn(1).parts.length > 1;
    });
    expect(lengths.size).toBeGreaterThan(2);
    finish();
    expect(textOf(turn(1))).toBe(
      `${INTRO}|[reasoning]|[tool]|High water is at **10:42**, and again at 23:05.|[source]`,
    );
    expect(turn(1).status).toBe("done");
    expect(now().status).toBe("idle");
  });

  it("thinks and runs its tools with a beginning and an end", () => {
    const { send, turn } = open();
    const tool = () => turn(1).parts.find((part) => part.type === "tool");
    const thought = () => turn(1).parts.find((part) => part.type === "reasoning");
    send("tide");
    until(thought);
    expect(thought()).toMatchObject({ status: "running", text: "" });
    expect(thought()).not.toHaveProperty("endedAt");
    until(tool);
    expect(thought()).toMatchObject({
      status: "done",
      text: "Two tides a day, so I look up the harbour.",
    });
    expect(tool()).toEqual({
      type: "tool",
      name: "get_tides",
      title: "Look up the tides",
      input: { place: "Whitby" },
      status: "running",
      startedAt: expect.any(Number),
    });
    finish();
    const { startedAt, endedAt, ...rest } = tool() as { startedAt: number; endedAt: number };
    expect(endedAt - startedAt).toBe(2000);
    expect(rest).toMatchObject({ status: "done", output: [{ high: "10:42" }], summary: "4 times" });
  });

  it("is the same in one step with speed 0, and takes half as long with speed 2", () => {
    const slow = open();
    const atOnce = open({ speed: 0 });
    const fast = open({ speed: 2 });
    for (const question of ["The sea?", "Something else", "break it"]) {
      for (const { send } of [slow, atOnce, fast]) send(question);
      expect(atOnce.now().status).not.toBe("streaming");
      finish();
    }
    expect(timeless(slow.now().messages)).toEqual(timeless(atOnce.now().messages));
    expect(timeless(slow.now().messages)).toEqual(timeless(fast.now().messages));
    const lasts = ({ turn }: typeof slow) => {
      const part = turn(1).parts[2] as { startedAt: number; endedAt: number };
      return part.endedAt - part.startedAt;
    };
    expect(lasts(fast)).toBe(lasts(slow) / 2);
  });

  it("comes in the same pieces each time", () => {
    const record = () => {
      vi.setSystemTime(NOW);
      const { send, chat, turn } = open();
      const seen: (string | undefined)[] = [];
      chat.subscribe(() => seen.push(`${Date.now() - NOW} ${textOf(turn(1))}`));
      send("tide");
      finish();
      return seen;
    };
    const first = record();
    expect(first.length).toBeGreaterThan(15);
    expect(record()).toEqual(first);
  });

  it("fails with an error in it, and another one comes when it is asked for again", () => {
    const { send, retry, now, turn } = open();
    send("break it");
    finish();
    expect(now().status).toBe("error");
    expect(turn(1)).toMatchObject({ status: "error" });
    expect(turn(1).parts.slice(1)).toMatchObject([
      { type: "tool", status: "error", error: "The database didn't answer" },
      { type: "notice", kind: "error", details: "504" },
    ]);
    retry(turn(1).id);
    expect(now().status).toBe("submitted");
    finish();
    expect(now().status).toBe("idle");
    expect(textOf(turn(1))).toBe(`${INTRO}|Now it worked.`);
    expect(turn(1).version).toEqual({ index: 1, count: 2 });
  });

  it("says until when a limit lasts, and isn't an error when it declines", () => {
    const { send, now, turn } = open({ speed: 0 });
    send("enough");
    expect(now().status).toBe("error");
    expect(turn(-1).parts[1]).toMatchObject({ kind: "limit" });
    expect((turn(-1).parts[1] as { until: number }).until).toBeGreaterThanOrEqual(NOW + 60_000);
    send("poison");
    expect(turn(-1)).toMatchObject({ status: "done" });
    expect(now().status).toBe("idle");
  });

  it("can say something else first, or nothing", () => {
    const own = open({ speed: 0, script: { ...script, intro: "Just a test." } });
    own.send("poison");
    expect(textOf(own.turn(1))).toBe("Just a test.|[notice]");
    const none = open({ speed: 0, script: { ...script, intro: "" } });
    none.send("poison");
    expect(textOf(none.turn(1))).toBe("[notice]");
  });

  it("thinks for a while without a text, and waits where the script does", () => {
    const { send, turn } = open({
      script: {
        intro: "",
        otherwise: {
          steps: [
            { type: "reasoning", text: "" },
            { type: "pause", ms: 5000 },
          ],
        },
      },
    });
    send("?");
    finish();
    expect(turn(1).parts).toEqual([
      { type: "reasoning", text: "", status: "done", startedAt: NOW + 600, endedAt: NOW + 1800 },
    ]);
  });

  it("writes each letter of a text, and cuts no sign in two", () => {
    const text = `  ${"👩‍👩‍👧‍👦😀".repeat(9)} مرحبا\n\n\`\`\`js\nlet a;\n\`\`\`\n\n${"x".repeat(200)}  `;
    const { send, chat, turn } = open({
      script: { intro: "", otherwise: { steps: [{ type: "text", text }] } },
    });
    chat.subscribe(() => expect(textOf(turn(1))).not.toMatch(/[\uD800-\uDBFF]$/));
    send("?");
    finish();
    expect(textOf(turn(1))).toBe(text);
  });
});

describe("stopping", () => {
  it("keeps the text, and no more arrives", () => {
    const { send, stop, now, turn } = open();
    send("tide");
    pass(1000);
    const text = textOf(turn(1));
    expect(text).not.toBe("");
    stop();
    expect(now().status).toBe("idle");
    expect(turn(1).status).toBe("stopped");
    expect(vi.getTimerCount()).toBe(0);
    pass(60_000);
    expect(textOf(turn(1))).toBe(text);
    stop();
    expect(turn(1).status).toBe("stopped");
  });

  it("before the first word leaves an empty answer", () => {
    const { send, stop, resume, turn } = open();
    send("tide");
    stop();
    expect(turn(1)).toMatchObject({ status: "stopped", parts: [] });
    resume();
    expect(turn(1)).toMatchObject({ status: "pending", parts: [] });
    finish();
    expect(turn(1).status).toBe("done");
  });

  it("stops the tool that runs, which goes on with the answer and doesn't count the rest", () => {
    const { send, stop, resume, now, turn } = open();
    const whole = open({ speed: 0 });
    whole.send("tide");
    send("tide");
    const tool = () => turn(1).parts[2] as Extract<ChatPart, { type: "tool" }>;
    until(tool);
    pass(500);
    stop();
    expect(tool()).toMatchObject({ status: "stopped", endedAt: Date.now() });
    pass(3_600_000);
    resume();
    expect(now().status).toBe("streaming");
    expect(tool()).toMatchObject({ status: "running" });
    expect(tool()).not.toHaveProperty("endedAt");
    finish();
    expect(timeless(now().messages)).toEqual(timeless(whole.now().messages));
    const { startedAt = 0, endedAt = 0 } = tool();
    expect(endedAt - startedAt).toBeGreaterThanOrEqual(2000);
    expect(endedAt - startedAt).toBeLessThan(2600);
  });

  it("does nothing when nothing was stopped", () => {
    const { send, resume, now } = open({ speed: 0 });
    resume();
    send("tide");
    const before = now().messages;
    resume();
    expect(now().messages).toEqual(before);
  });
});

describe("versions", () => {
  it("an edited question hides what followed the old one, and it comes back with it", () => {
    const { send, edit, showVersion, now, turn } = open({ speed: 0 });
    send("tide");
    send("Something else");
    const before = now().messages;
    expect(before).toHaveLength(4);
    edit(turn(0).id, " Break it ");
    expect(now().messages).toHaveLength(2);
    expect(turn(0)).toMatchObject({
      parts: [{ type: "text", text: "Break it" }],
      version: { index: 1, count: 2 },
    });
    expect(turn(1)).toMatchObject({ status: "error", version: { index: 0, count: 1 } });
    showVersion(turn(0).id, 0);
    expect(said(now().messages)).toEqual(said(before));
    expect(turn(0).version).toEqual({ index: 0, count: 2 });
    showVersion(turn(0).id, 99);
    expect(textOf(turn(0))).toBe("Break it");
    showVersion(turn(0).id, -1);
    expect(textOf(turn(0))).toBe("tide");
    showVersion("nobody", 1);
    expect(textOf(turn(0))).toBe("tide");
  });

  it("an answer that is asked for again is a new version, from its question as well", () => {
    const { send, retry, now, turn } = open({ speed: 0 });
    send("tide");
    const [question, answer] = now().messages as [ChatTurn, ChatTurn];
    retry(answer.id);
    expect(textOf(turn(1))).toBe(`${INTRO}|At 10:42 in the morning.`);
    expect(turn(1).version).toEqual({ index: 1, count: 2 });
    expect(turn(0)).toBe(question);
    retry(question.id);
    expect(turn(1).version).toEqual({ index: 2, count: 3 });
    retry("nobody");
    expect(turn(1).version).toEqual({ index: 2, count: 3 });
  });

  it("ends an answer that is being written before another one begins", () => {
    const { send, retry, edit, showVersion, now, turn } = open();
    send("tide");
    pass(1000);
    retry(turn(1).id);
    pass(700);
    expect(now().status).toBe("streaming");
    edit(turn(0).id, "break it");
    expect(vi.getTimerCount()).toBe(1);
    finish();
    showVersion(turn(0).id, 0);
    expect(turn(1)).toMatchObject({ status: "stopped", version: { index: 1, count: 2 } });
    showVersion(turn(1).id, 0);
    expect(turn(1)).toMatchObject({ status: "stopped", version: { index: 0, count: 2 } });
  });

  it("keeps the files of a question", () => {
    const file = new File(["a,b"], "tides.csv", { type: "text/csv" });
    const { send, edit, now, turn } = open({ speed: 0 });
    expect(send("", { files: [file] })).toBe(true);
    const part = { type: "file", name: "tides.csv", size: 3, mediaType: "text/csv", file };
    expect(turn(0).parts).toEqual([part]);
    expect(now().chats[0]?.title).toBe("tides.csv");
    edit(turn(0).id, "What is in it?");
    expect(turn(0).parts).toEqual([part, { type: "text", text: "What is in it?" }]);
    edit(turn(0).id, "   ");
    expect(turn(0).version.count).toBe(2);
    edit(turn(1).id, "Not mine");
    expect(turn(1).version.count).toBe(1);
  });

  it("gives turns that didn't change as the same objects", () => {
    const { send, turn } = open();
    send("tide");
    finish();
    const [question, answer] = [turn(0), turn(1)];
    send("Something else");
    pass(1000);
    expect(turn(0)).toBe(question);
    expect(turn(1)).toBe(answer);
  });
});

describe("a question during an answer", () => {
  it("waits, and only one does", () => {
    const { send, edit, now, turn } = open();
    send("tide");
    pass(1000);
    expect(send("And then?")).toBe(true);
    expect(turn(-1)).toMatchObject({ from: "user", status: "pending" });
    expect(now().status).toBe("streaming");
    expect(send("A third")).toBe(false);
    edit(turn(-1).id, "And after that?");
    expect(now().messages).toHaveLength(3);
    const { id } = turn(-1);
    finish();
    expect(now().messages).toHaveLength(4);
    expect(turn(2)).toMatchObject({ id, status: "done" });
    expect(said(now().messages.slice(2))).toEqual([
      "And after that?",
      `${INTRO}|One.\n\nTwo words more, and then a third line.`,
    ]);
    expect(send("A third")).toBe(true);
  });

  it("is asked when the answer is stopped, and waits on for one that is written anew", () => {
    const { send, retry, stop, now, turn } = open();
    send("tide");
    send("break it");
    retry(turn(1).id);
    expect(now().messages).toHaveLength(3);
    expect(turn(2).status).toBe("pending");
    pass(700);
    stop();
    expect(now()).toMatchObject({ status: "submitted" });
    expect(now().messages.map(({ status }) => status)).toEqual([
      "done",
      "stopped",
      "done",
      "pending",
    ]);
  });

  it("an empty one isn't taken", () => {
    const { send, now } = open();
    expect(send(" \n ")).toBe(false);
    expect(send("", { files: [] })).toBe(false);
    expect(now().messages).toEqual([]);
  });
});

describe("the history", () => {
  const history: DemoChatOptions["chats"] = [
    {
      id: "a",
      title: "Packing list",
      updatedAt: NOW - 3_600_000,
      messages: [
        {
          id: "a1",
          from: "user",
          createdAt: NOW - 3_600_000,
          parts: [{ type: "text", text: "What do I pack?" }],
        },
        {
          id: "a2",
          from: "assistant",
          createdAt: NOW - 3_600_000,
          status: "stopped",
          parts: [{ type: "text", text: "A coat, and" }],
          rest: [
            { type: "text", text: " a pair of boots." },
            { type: "text", text: "Done." },
          ],
        },
      ],
    },
    { id: "b", title: "Bread", updatedAt: NOW - 7_200_000, messages: [] },
  ];

  it("types nothing by itself, and its stopped answer goes on in the middle of its text", () => {
    const { resume, now, turn } = open({ chats: history, defaultChatId: "a" });
    expect(vi.getTimerCount()).toBe(0);
    expect(now()).toMatchObject({
      status: "idle",
      chatId: "a",
      chats: [
        { id: "a", title: "Packing list", updatedAt: NOW - 3_600_000, status: "done" },
        { id: "b", title: "Bread" },
      ],
    });
    resume();
    finish();
    expect(textOf(turn(1))).toBe("A coat, and a pair of boots.|Done.");
    expect(turn(1).status).toBe("done");
    expect(now().chats[0]?.title).toBe("Packing list");
  });

  it("a stopped answer without a rest says that it is a sample", () => {
    const initial = history[0]?.messages.map(({ rest, ...turn }) => turn);
    const { resume, now, turn } = open({ speed: 0, initial });
    expect(now()).toMatchObject({ chatId: null, chats: [] });
    resume();
    expect(textOf(turn(1))).toBe(`A coat, and|${INTRO}`);
  });

  it("an answer goes on in its chat while another one is open", () => {
    const { send, openChat, newChat, now, turn } = open({ chats: history });
    send("The sea?");
    pass(1000);
    const { chatId } = now();
    expect(now().chats[0]).toMatchObject({ id: chatId, title: "", status: "running" });
    openChat("b");
    expect(now()).toMatchObject({ messages: [], status: "idle", chatId: "b" });
    openChat("nobody");
    expect(now().chatId).toBe("b");
    finish();
    expect(now().chats[0]).toMatchObject({ id: chatId, title: "Tides at Whitby", status: "done" });
    openChat(chatId as string);
    expect(turn(1)).toMatchObject({ status: "done" });
    newChat();
    expect(now()).toMatchObject({ messages: [], chatId: null });
    expect(now().chats).toHaveLength(3);
  });

  it("takes a new chat in with its first question, whose first words are its name", () => {
    const { send, newChat, now } = open({ speed: 0 });
    newChat();
    newChat();
    expect(now().chats).toEqual([]);
    send("Which of the three boats that lie in the harbour is the oldest one?\nAnd why?");
    expect(now().chats.map(({ title }) => title)).toEqual([
      "Which of the three boats that lie in…",
    ]);
    newChat();
    send(`${"漢".repeat(60)}`);
    expect(now().chats.map(({ title }) => title)).toContain(`${"漢".repeat(40)}…`);
    newChat();
    expect(now().chats).toHaveLength(2);
  });

  it("renames, deletes and brings back to its place", () => {
    const { renameChat, deleteChat, restoreChat, openChat, now } = open({ chats: history });
    const ids = () => now().chats.map(({ id }) => id);
    renameChat("b", "  Sourdough ");
    renameChat("a", "  ");
    renameChat("nobody", "x");
    expect(now().chats.map(({ title }) => title)).toEqual(["Packing list", "Sourdough"]);
    openChat("a");
    deleteChat("a");
    deleteChat("a");
    expect(ids()).toEqual(["b"]);
    expect(now()).toMatchObject({ chatId: null, messages: [] });
    restoreChat("a");
    restoreChat("a");
    expect(ids()).toEqual(["a", "b"]);
    expect(now().chatId).toBe("a");
    deleteChat("a");
    openChat("b");
    restoreChat("a");
    expect(now().chatId).toBe("b");
  });

  it("begins as at first after a reset", () => {
    const { send, reset, now } = open({ chats: history, defaultChatId: "a" });
    const before = now();
    send("tide");
    pass(1000);
    reset();
    expect(vi.getTimerCount()).toBe(0);
    expect(now()).toEqual(before);
    send("tide");
    finish();
    expect(now().messages).toHaveLength(4);
  });
});

describe("the page", () => {
  it("leaves no timer behind, and goes on by the clock when it is there again", () => {
    const { send, chat, unmount, turn } = open();
    send("tide");
    pass(700);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    vi.setSystemTime(Date.now() + 60_000);
    const text = textOf(turn(1));
    const leave = chat.mount();
    expect(textOf(turn(1))).not.toBe(text);
    expect(turn(1).status).toBe("done");
    leave();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("asks nobody", () => {
    const fetching = vi.spyOn(globalThis, "fetch");
    const { send } = open();
    send("tide");
    finish();
    expect(fetching).not.toHaveBeenCalled();
  });

  it("takes another script and speed from now on", () => {
    const { send, chat, turn } = open();
    chat.update({
      script: { intro: "", otherwise: { steps: [{ type: "text", text: "New." }] } },
      speed: 0,
    });
    send("tide");
    expect(textOf(turn(1))).toBe("New.");
  });
});
