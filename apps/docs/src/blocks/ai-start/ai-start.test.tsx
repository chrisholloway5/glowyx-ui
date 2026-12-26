// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { installObserverMocks } from "../../../../../packages/ui/test/observers";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { AiStart } from "./ai-start";
import * as data from "./ai-start-data";

beforeAll(() => {
  installObserverMocks();
  // The day of the sample.
  vi.useFakeTimers({ now: Date.parse(data.now), toFake: ["Date"] });
});
afterAll(() => void vi.useRealTimers());
afterEach(cleanup);

const trouble = { kind: "error", title: "No model is connected" } as const;

testSectionContract(AiStart, {
  landmark: "none",
  level: 1,
  looks: [{ loading: true }, { trouble }, { kinds: data.kinds.slice(0, 1) }],
  optional: { description: "", kinds: [], recents: [], all: null },
  data,
  later: [
    data.sample,
    data.timeZone,
    // The names of the blanks stand apart from the words around them. A test below reads them.
    ...data.kinds.flatMap(({ sentences }) => sentences),
  ],
});

const box = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Your question" });
const selected = () => box().value.slice(box().selectionStart, box().selectionEnd);
const sentence = (name: RegExp) => screen.getByRole("button", { name });

describe("a sentence to finish", () => {
  it("says to a screen reader where its blanks are", () => {
    render(<AiStart />);
    expect(sentence(/^Write a notice/).textContent).toBe(
      "Write a notice for the door: to fill in: what happens on to fill in: day.",
    );
  });

  it("goes into the box with its first blank selected, and isn't sent", () => {
    const onAsk = vi.fn();
    render(<AiStart onAsk={onAsk} />);
    fireEvent.click(sentence(/^Write a notice/));
    expect(box().value).toBe("Write a notice for the door: [what happens] on [day].");
    expect(document.activeElement).toBe(box());
    expect(selected()).toBe("[what happens]");
    expect(onAsk).not.toHaveBeenCalled();
  });

  it("is held back once while a blank is open, and says which", async () => {
    const onAsk = vi.fn();
    render(<AiStart onAsk={onAsk} />);
    fireEvent.click(sentence(/^Write a notice/));
    await userEvent.keyboard("No reading hour");
    expect(box().value).toBe("Write a notice for the door: No reading hour on [day].");
    await userEvent.keyboard("{Enter}");
    expect(onAsk).not.toHaveBeenCalled();
    expect(selected()).toBe("[day]");
    expect(screen.getByText(/“day” is still to fill in/)).toBeTruthy();
    await userEvent.keyboard("{Enter}");
    expect(onAsk).toHaveBeenCalledWith("Write a notice for the door: No reading hour on [day].");
    expect(box().value).toBe("");
  });

  it("leaves what somebody has written, and takes the place of one that nobody has touched", async () => {
    render(<AiStart />);
    fireEvent.click(sentence(/^Write a notice/));
    fireEvent.click(sentence(/^Shorten this text/));
    expect(box().value).toBe("Shorten this text to [number] sentences: [text]");
    await userEvent.clear(box());
    await userEvent.type(box(), "For the children.");
    fireEvent.click(sentence(/^Write a notice/));
    expect(box().value).toMatch(/^For the children\.\n\nWrite a notice/);
  });

  it("holds back no question for square brackets of one's own", async () => {
    const onAsk = vi.fn();
    render(<AiStart onAsk={onAsk} />);
    await userEvent.type(box(), "What does [[sic] mean?{Enter}");
    expect(onAsk).toHaveBeenCalledWith("What does [sic] mean?");
  });
});

describe("asking", () => {
  it("gives the words back that couldn't be sent, at once and later", async () => {
    const { rerender } = render(<AiStart onAsk={() => false} />);
    await userEvent.type(box(), "Is it?{Enter}");
    expect(box().value).toBe("Is it?");
    expect(screen.getByText(data.labels.notSent)).toBeTruthy();
    rerender(<AiStart onAsk={() => Promise.reject(new Error("offline"))} />);
    await userEvent.type(box(), "{Enter}");
    await act(async () => {});
    expect(box().value).toBe("Is it?");
    expect(screen.getByText(data.labels.notSent)).toBeTruthy();
    rerender(<AiStart onAsk={() => {}} />);
    await userEvent.type(box(), "{Enter}");
    expect(screen.queryByText(data.labels.notSent)).toBeNull();
  });

  it("sends nothing while no model is there, and keeps the words", async () => {
    const onAsk = vi.fn();
    render(<AiStart trouble={trouble} onAsk={onAsk} />);
    expect(screen.getByText("No model is connected")).toBeTruthy();
    await userEvent.type(box(), "Is it?{Enter}");
    expect(onAsk).not.toHaveBeenCalled();
    expect(box().value).toBe("Is it?");
  });

  it("puts the sample's conversation above the same box, which keeps the focus", async () => {
    render(<AiStart />);
    const before = box();
    await userEvent.type(before, "Is it?{Enter}");
    expect(box()).toBe(before);
    expect(document.activeElement).toBe(before);
    expect(screen.queryByRole("heading", { name: data.text.title })).toBeNull();
    // The question stands there at once, also before the conversation itself has come.
    expect(screen.getByText("Is it?")).toBeTruthy();
    const talk = await screen.findByRole("log");
    expect(document.activeElement).toBe(before);
    expect(within(talk).getByText("Is it?")).toBeTruthy();
    expect(within(talk).getByText("Written by a model")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Stop the answer" }));
    expect(within(talk).getByText("You stopped this answer")).toBeTruthy();
  });

  it("shows the app's own conversation in place of the greeting", () => {
    render(
      <AiStart>
        <p>Mine</p>
      </AiStart>,
    );
    expect(screen.getByText("Mine")).toBeTruthy();
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.queryByRole("tablist")).toBeNull();
  });
});
