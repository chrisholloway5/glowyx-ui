// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { installObserverMocks } from "../../../../../packages/ui/test/observers";
import { testSectionContract, textsIn } from "../../../../../packages/ui/test/section-contract";
import { AiDocuments } from "./ai-documents";
import * as data from "./ai-documents-data";
import type { Desk, DocFile, Turn } from "./ai-documents-types";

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

const day = Date.parse(data.now);
const ready = (id: string, more: Partial<DocFile> = {}): DocFile => ({
  id,
  name: `${id}.pdf`,
  size: 1000,
  status: "ready",
  pages: ["The yard is swept on Friday.\n\nThe gate is shut at ten.", "The second page."],
  ...more,
});
const asked: Turn = { id: "q", from: "user", status: "done", createdAt: day, text: "When?" };
const answer = (more: Partial<Turn> = {}): Turn => ({
  id: "a",
  from: "assistant",
  status: "done",
  createdAt: day,
  files: 1,
  text: "At ten.[^1]",
  passages: [
    { index: 1, file: "gate", name: "gate.pdf", page: 1, quote: "The gate is shut at ten." },
  ],
  ...more,
});
const deskWith = (more: Partial<Desk> = {}): Desk => ({
  files: [ready("gate"), ready("yard")],
  turns: [asked, answer()],
  status: "idle",
  addFiles: vi.fn(),
  removeFile: vi.fn(),
  restoreFile: vi.fn(),
  retryFile: vi.fn(),
  ask: vi.fn(),
  stop: vi.fn(),
  retry: vi.fn(),
  ...more,
});

testSectionContract(AiDocuments, {
  landmark: "none",
  level: 1,
  looks: [
    { sample: { ...data.sample, turns: [] } },
    { sample: { ...data.sample, files: [], turns: [] } },
    { desk: deskWith({ turns: [asked, answer({ status: "stopped", passages: [] })] }) },
    { desk: deskWith({ addFiles: undefined, removeFile: undefined, files: [] }) },
  ],
  optional: { starters: [], description: "" },
  data,
  // The words of answers are drawn from Markdown, and most pages aren't open. The tests below open some.
  later: [
    data.text.greeting,
    data.text.description,
    data.timeZone,
    data.uploads.accept,
    ...textsIn([data.sample, data.starters]),
  ],
});

const files = () => screen.getByRole("list", { name: "Files" });
const box = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Your question" });
const reader = () => screen.getByRole("region", { name: "The file" });
const way = (name: RegExp) => screen.getByRole("button", { name });
const input = () => document.querySelector<HTMLInputElement>("input[type=file]") as Element;

describe("a passage", () => {
  it("opens its page at the words, which are marked, and the way back leads to it", async () => {
    render(<AiDocuments desk={deskWith()} />);
    const from = way(/^1 ?gate\.pdf, page 1/);
    from.focus();
    fireEvent.click(from);
    const mark = reader().querySelector("mark");
    expect(mark?.textContent).toBe("The passage: The gate is shut at ten.");
    expect(document.activeElement).toBe(mark);
    expect(from.getAttribute("aria-current")).toBe("true");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("region", { name: "The file" })).toBeNull();
    expect(document.activeElement).toBe(from);
  });

  it("is said not to stand there when the model has changed the words", () => {
    const passages = [
      { index: 1, file: "gate", name: "gate.pdf", page: 1, quote: "The gate is shut at nine." },
    ];
    render(<AiDocuments desk={deskWith({ turns: [asked, answer({ passages })] })} />);
    fireEvent.click(way(/^1 ?gate\.pdf/));
    expect(reader().querySelector("mark")).toBeNull();
    expect(within(reader()).getByText(data.labels.notThere)).toBeTruthy();
    fireEvent.click(within(reader()).getByRole("button", { name: "The next page" }));
    expect(within(reader()).getByText("The second page.")).toBeTruthy();
    // It speaks of the page that the answer names, and of no other.
    expect(within(reader()).queryByText(data.labels.notThere)).toBeNull();
  });

  it("is said not to stand there before anybody opens it", () => {
    const passages = [
      { index: 1, file: "gate", name: "gate.pdf", page: 1, quote: "The gate is shut at nine." },
      { index: 2, file: "gate", name: "gate.pdf", page: 1, quote: "The gate is shut at ten." },
    ];
    render(<AiDocuments desk={deskWith({ turns: [asked, answer({ passages })] })} />);
    expect(way(/^1 ?gate\.pdf/).textContent).toContain(data.labels.unsure);
    expect(way(/^2 ?gate\.pdf/).textContent).not.toContain(data.labels.unsure);
  });

  it("may go on over paragraphs, and is no part of a larger number", () => {
    const pages = ["It costs 120 euros.\n\nThe gate is\n  shut.\n\nThe yard is open."];
    const passages = [
      { index: 1, file: "gate", name: "gate.pdf", page: 1, quote: "20 euros" },
      { index: 2, file: "gate", name: "gate.pdf", page: 1, quote: "gate is shut. The yard" },
    ];
    const turns = [asked, answer({ passages })];
    render(<AiDocuments desk={deskWith({ files: [ready("gate", { pages })], turns })} />);
    expect(way(/^1 ?gate\.pdf/).textContent).toContain(data.labels.unsure);
    fireEvent.click(way(/^2 ?gate\.pdf/));
    const marks = [...reader().querySelectorAll("mark")].map(({ textContent }) => textContent);
    expect(marks).toEqual(["The passage: gate is\n  shut.", "The yard"]);
  });

  it("is opened where it stands when the answer names another page", () => {
    const passages = [
      { index: 1, file: "gate", name: "gate.pdf", page: 1, quote: "The second page." },
    ];
    render(<AiDocuments desk={deskWith({ turns: [asked, answer({ passages })] })} />);
    fireEvent.click(way(/^1 ?gate\.pdf, page 2/));
    const mark = reader().querySelector("mark");
    expect(mark?.textContent).toBe("The passage: The second page.");
    expect(within(reader()).getByText(data.labels.elsewhere(1, 2))).toBeTruthy();
    // Somebody who can't see the note hears it with the words.
    const note = document.getElementById(mark?.getAttribute("aria-describedby") ?? "");
    expect(note?.textContent).toBe(data.labels.elsewhere(1, 2));
  });

  it.each([99, 0, -1, 1.5])(
    "on a page %s that isn't there opens the first one, and says so",
    (page) => {
      const passages = [
        { index: 1, file: "gate", name: "gate.pdf", page, quote: "Nothing of it." },
      ];
      render(<AiDocuments desk={deskWith({ turns: [asked, answer({ passages })] })} />);
      fireEvent.click(way(/^1 ?gate\.pdf/));
      expect(within(reader()).getByText("Page 1 of 2")).toBeTruthy();
      expect(within(reader()).getByText(data.labels.notAPage(page))).toBeTruthy();
    },
  );

  it("says when only the page is named, and when the file has changed since", () => {
    const passages = [{ index: 1, file: "gate", name: "gate.pdf", page: 1 }];
    render(
      <AiDocuments
        desk={deskWith({
          files: [ready("gate", { changedAt: day + 86_400_000 })],
          turns: [asked, answer({ passages })],
        })}
      />,
    );
    fireEvent.click(way(/^1 ?gate\.pdf/));
    expect(within(reader()).getByText(data.labels.pageOnly)).toBeTruthy();
    expect(within(reader()).getByText(/^This file was changed on 19 June 2026/)).toBeTruthy();
  });

  it("whose file was taken out leads nowhere, and says so", () => {
    render(<AiDocuments desk={deskWith({ files: [ready("yard")] })} />);
    const passages = screen.getByRole("list", { name: data.labels.passages });
    expect(within(passages).queryByRole("button")).toBeNull();
    expect(within(passages).getByText(data.labels.gone)).toBeTruthy();
  });

  it("whose file is being read again can't be opened, and its page doesn't come back by itself", () => {
    const { rerender } = render(<AiDocuments desk={deskWith()} />);
    fireEvent.click(way(/^1 ?gate\.pdf/));
    expect(document.activeElement).toBe(reader().querySelector("mark"));
    rerender(<AiDocuments desk={deskWith({ files: [ready("gate", { status: "reading" })] })} />);
    expect(screen.queryByRole("region", { name: "The file" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: /^Questions and/ }));
    const passages = screen.getByRole("list", { name: data.labels.passages });
    expect(within(passages).queryByRole("button")).toBeNull();
    expect(within(passages).getByText(data.labels.shut)).toBeTruthy();
    rerender(<AiDocuments desk={deskWith()} />);
    expect(screen.queryByRole("region", { name: "The file" })).toBeNull();
  });

  it("is missed in words where an answer has none", () => {
    render(<AiDocuments desk={deskWith({ turns: [asked, answer({ passages: [] })] })} />);
    expect(screen.getByText(data.labels.noPassage)).toBeTruthy();
    expect(screen.getByText("Written by a model")).toBeTruthy();
  });

  it("can be drawn by the app, which is told the words to mark", () => {
    const renderPage = vi.fn(() => <canvas />);
    render(<AiDocuments desk={deskWith()} renderPage={renderPage} />);
    fireEvent.click(way(/^1 ?gate\.pdf/));
    expect(renderPage).toHaveBeenCalledWith(
      expect.objectContaining({ id: "gate" }),
      1,
      expect.objectContaining({ quote: "The gate is shut at ten." }),
    );
    expect(reader().querySelector("canvas")).toBeTruthy();
  });
});

describe("an answer", () => {
  it("isn't drawn anew at each word of the one below it", async () => {
    const read = vi.fn(() => "At ten.");
    const first = Object.defineProperty(answer({ id: "first" }), "text", { get: read });
    const all = [ready("gate")];
    // An app gives a new set of functions at each word.
    const draw = (text: string) => {
      const last = answer({ status: "running", text });
      const turns = [asked, first, { ...asked, id: "q2" }, last];
      return <AiDocuments desk={deskWith({ files: all, turns, status: "streaming" })} />;
    };
    const { rerender } = render(draw("One"));
    const before = read.mock.calls.length;
    rerender(draw("One two"));
    rerender(draw("One two three"));
    await waitFor(() => expect(screen.getByRole("log").textContent).toContain("One two three"));
    expect(read.mock.calls.length).toBe(before);
  });

  it("keeps a list within a list, and draws no HTML", () => {
    const text = "1. Gate\n   - at ten\n   - <img src=x onerror=alert(1)>";
    render(<AiDocuments desk={deskWith({ turns: [asked, answer({ text })] })} />);
    const inner = screen.getByText("at ten").closest("ul") as HTMLElement;
    expect(inner.closest("ol")).toBeTruthy();
    expect(inner.textContent).toContain("<img src=x onerror=alert(1)>");
  });

  it("that failed before its first word leaves no empty place for words", () => {
    const turns = [asked, answer({ status: "error", text: "", passages: [] })];
    render(<AiDocuments desk={deskWith({ turns, status: "error" })} />);
    expect(screen.getByText(data.labels.broken)).toBeTruthy();
    expect(screen.getByRole("log").querySelectorAll("[data-slot=message-content]")).toHaveLength(1);
  });
});

describe("the files", () => {
  it("that are ticked are the ones that are asked", async () => {
    const ask = vi.fn();
    render(<AiDocuments desk={deskWith({ ask })} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Ask in yard.pdf" }));
    expect(screen.getByText("in 1 of 2 files")).toBeTruthy();
    await userEvent.type(box(), "When?{Enter}");
    expect(ask).toHaveBeenCalledWith("When?", ["gate"]);
  });

  it("stay ticked and the words stay when a question couldn't be sent, and that is said", async () => {
    const ask = () => Promise.reject(new Error("offline"));
    render(<AiDocuments desk={deskWith({ ask })} draftKey="not-sent" />);
    await userEvent.type(box(), "When?{Enter}");
    expect(await screen.findByText(data.labels.notSent)).toBeTruthy();
    expect(box().value).toBe("When?");
  });

  it("have to be ticked: without one nothing is sent, and the words stay", async () => {
    const ask = vi.fn();
    render(<AiDocuments desk={deskWith({ ask })} draftKey="none-ticked" />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Ask in all files" }));
    await userEvent.type(box(), "When?{Enter}");
    expect(ask).not.toHaveBeenCalled();
    expect(box().value).toBe("When?");
    expect(screen.getByText(data.labels.noneTicked)).toBeTruthy();
  });

  it("are asked too when they come later", async () => {
    const ask = vi.fn();
    const { rerender } = render(<AiDocuments desk={deskWith({ ask })} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Ask in yard.pdf" }));
    rerender(
      <AiDocuments desk={deskWith({ ask, files: [ready("new"), ready("gate"), ready("yard")] })} />,
    );
    await userEvent.type(box(), "When?{Enter}");
    expect(ask).toHaveBeenCalledWith("When?", ["new", "gate"]);
  });

  it("are refused by name when they are too large, of another kind or there already", () => {
    const addFiles = vi.fn();
    const desk = deskWith({ addFiles, files: [ready("gate", { name: "gate.txt", size: 3 })] });
    render(<AiDocuments desk={desk} uploads={{ accept: ".pdf,.txt", maxSize: 10, maxFiles: 5 }} />);
    const good = new File(["Yes."], "good.txt", { type: "text/plain" });
    fireEvent.change(input(), {
      target: {
        files: [
          good,
          new File(["abc"], "gate.txt", { type: "text/plain" }),
          new File(["a".repeat(11)], "large.txt", { type: "text/plain" }),
          new File(["a"], "photo.exe"),
        ],
      },
    });
    expect(addFiles).toHaveBeenCalledWith([good]);
    expect(screen.getByText(/gate\.txt is there already\./).textContent).toBe(
      "photo.exe is of a kind that can't be read here. large.txt is too large. A file may have 10 bytes at most. gate.txt is there already.",
    );
  });

  it("can't be added where the company has switched that off, not by a drop either", () => {
    render(<AiDocuments desk={deskWith({ addFiles: undefined })} />);
    expect(screen.queryByRole("button", { name: "Add files" })).toBeNull();
    const file = new File(["a"], "plan.txt", { type: "text/plain" });
    fireEvent.drop(box().closest("form") as Element, {
      dataTransfer: { files: [file], items: [], types: ["Files"], getData: () => "" },
    });
    expect(screen.getByText(data.labels.noUploads)).toBeTruthy();
  });

  it("are asked for where there are none yet, and there is nothing to ask in", async () => {
    const ask = vi.fn();
    const desk = deskWith({ ask, files: [], turns: [] });
    const { rerender } = render(<AiDocuments desk={desk} draftKey="no-files" />);
    expect(within(screen.getByRole("log")).getByRole("button", { name: "Add files" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: data.starters[0] })).toBeNull();
    await userEvent.type(box(), "When?{Enter}");
    expect(ask).not.toHaveBeenCalled();
    expect(screen.getByText(data.labels.noneReady)).toBeTruthy();
    rerender(<AiDocuments desk={{ ...desk, addFiles: undefined }} draftKey="no-files" />);
    expect(screen.queryByRole("button", { name: "Add files" })).toBeNull();
    expect(screen.getByText(data.labels.noFilesHere)).toBeTruthy();
  });

  it("say why one can't be read, and try once more", () => {
    const retryFile = vi.fn();
    const scan = ready("scan", { status: "failed", error: "It has no text." });
    render(<AiDocuments desk={deskWith({ retryFile, files: [scan] })} />);
    expect(within(files()).getByText("Can't be read. It has no text.")).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
    fireEvent.click(within(files()).getByRole("button", { name: "Try again" }));
    expect(retryFile).toHaveBeenCalledWith("scan");
    // The button goes with the next word about the file.
    expect(document.activeElement).toBe(within(files()).getByRole("listitem"));
  });
});

describe("the sample", () => {
  it("really looks in the ticked files, and says that no model has read the question", async () => {
    render(<AiDocuments />);
    await userEvent.type(box(), "When is the laundry open?{Enter}");
    await waitFor(() => expect(screen.getAllByText("House rules.pdf, page 1")).toHaveLength(2), {
      timeout: 9000,
    });
    expect(screen.getByRole("log").textContent).toContain(
      "No model has read “When is the laundry open?”",
    );
  }, 20_000);

  it("reads a text file in the browser, and refuses what it can't read", async () => {
    render(<AiDocuments sample={{ ...data.sample, files: [], turns: [] }} />);
    await act(async () => {
      fireEvent.change(input(), {
        target: {
          files: [
            new File(["The bins are full."], "Bins.txt", { type: "text/plain" }),
            new File(["x"], "Scan.pdf", { type: "application/pdf" }),
          ],
        },
      });
    });
    fireEvent.click(await screen.findByRole("button", { name: "Open Bins.txt" }));
    expect(within(reader()).getByText("The bins are full.")).toBeTruthy();
    expect(screen.getByText(/This sample reads files of plain text only/)).toBeTruthy();
  });

  it("brings a file back that was taken out", async () => {
    render(<AiDocuments />);
    await userEvent.click(
      screen.getByRole("button", { name: "Options for Quote for the roof.pdf" }),
    );
    await userEvent.click(await screen.findByRole("menuitem", { name: "Take it out" }));
    expect(screen.queryByRole("button", { name: "Open Quote for the roof.pdf" })).toBeNull();
    const heading = screen.getByRole("heading", { name: "Files" });
    // The row with the button that was pressed is gone.
    await waitFor(() => expect(document.activeElement).toBe(heading));
    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(screen.getByRole("button", { name: "Open Quote for the roof.pdf" })).toBeTruthy();
    expect(document.activeElement).toBe(heading);
  });
});
