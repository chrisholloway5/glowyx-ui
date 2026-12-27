import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { ConfigMatrix, type ConfigMatrixProps, type ConfigSetting } from "./config-matrix.js";

const places = [
  { id: "test", label: "Test" },
  { id: "staging", label: "Staging" },
  { id: "live", label: "Live", protected: true },
];
const timeout: ConfigSetting = {
  key: "timeout",
  values: { test: "30", staging: "30", live: "60" },
};
const region: ConfigSetting = {
  key: "region",
  values: { test: "eu", staging: "eu", live: "eu" },
};
const banner: ConfigSetting = { key: "banner", values: { test: "", staging: null } };
const secret: ConfigSetting = {
  key: "api_key",
  secret: true,
  values: { test: "print-aa11", staging: "print-aa11", live: "print-bb22" },
};
const settings = [timeout, region, banner, secret];

function Matrix(props: Partial<ConfigMatrixProps>) {
  return <ConfigMatrix places={places} settings={settings} {...props} />;
}

const cell = (key: string, place: string) =>
  document.querySelector(`[data-setting="${key}"] [data-place="${place}"]`) as HTMLElement;
const state = (key: string, place: string) =>
  cell(key, place).querySelector("[data-slot=config-matrix-state]")?.textContent ?? "";
const keys = () =>
  Array.from(document.querySelectorAll("[data-slot=config-matrix-row]"), (row) =>
    row.getAttribute("data-setting"),
  );
const copyButton = (key: string, place: string) =>
  within(cell(key, place)).getByRole("button", {
    name: `Copy ${key} of ${places.find((one) => one.id === place)?.label} to another place`,
  });
const only = () => screen.getByRole("switch", { name: "Only what differs" });
const root = () => document.querySelector("[data-slot=config-matrix]") as HTMLElement;
const dialog = () => screen.queryByRole("alertdialog");

async function copy(
  user: ReturnType<typeof userEvent.setup>,
  key: string,
  from: string,
  to: string,
) {
  await user.click(copyButton(key, from));
  await user.click(await screen.findByRole("menuitem", { name: `Copy to ${to}` }));
}

function held() {
  const answers: { ok: () => Promise<void>; no: () => Promise<void> }[] = [];
  const onChange = vi.fn(
    () =>
      new Promise<void>((resolve, reject) => {
        answers.push({
          ok: () => act(async () => resolve()),
          no: () => act(async () => reject(new Error("no"))),
        });
      }),
  );
  return { onChange, answers };
}

describe("ConfigMatrix", () => {
  it("is a table with a heading for each setting and each place", () => {
    render(<Matrix />);
    expect(screen.getAllByRole("columnheader").map((head) => head.textContent)).toEqual([
      "Setting",
      "Test",
      "Staging",
      "Live",
    ]);
    expect(screen.getByRole("rowheader", { name: "timeout" })).toBeVisible();
  });

  it("says each state of a cell, and tells null, nothing and empty apart", () => {
    render(<Matrix />);
    expect(state("timeout", "live")).toBe("Differs");
    expect(state("region", "live")).toBe("");
    expect(cell("banner", "test")).toHaveTextContent("Empty text");
    expect(cell("banner", "staging")).toHaveTextContent("Not set");
    expect(state("banner", "live")).toBe("Missing");
    expect(state("banner", "test")).toBe("Differs");
  });

  it("never writes a secret, only that it is set and whether it differs", () => {
    const { container } = render(<Matrix onChange={() => {}} />);
    expect(container.innerHTML).not.toMatch(/print-(aa|bb)/);
    expect(cell("api_key", "live")).toHaveTextContent("Set");
    expect(state("api_key", "live")).toBe("Differs");
    expect(within(cell("api_key", "live")).queryByRole("button")).toBeNull();
  });

  it("wants another value where the settings should differ", () => {
    render(<Matrix settings={[timeout]} expected={() => "different"} />);
    expect(state("timeout", "test")).toBe("Same as Staging");
    // Not the sign for "is not the same".
    expect(cell("timeout", "test").querySelector(".lucide-equal")).not.toBeNull();
    expect(state("timeout", "staging")).toBe("Same as Test");
    expect(state("timeout", "live")).toBe("");
  });

  it("groups the settings", () => {
    render(<Matrix settings={[{ ...timeout, group: "Server", description: "In seconds" }]} />);
    expect(screen.getByRole("rowheader", { name: "Server" })).toBeVisible();
    expect(screen.getByText("In seconds")).toBeVisible();
  });

  it("cuts a long value only with a button that shows all of it", () => {
    const long = "v".repeat(300);
    render(<Matrix settings={[{ key: "long", values: { test: long } }]} />);
    expect(cell("long", "test")).not.toHaveTextContent(long);
    fireEvent.click(screen.getByRole("button", { name: "Show all" }));
    expect(cell("long", "test")).toHaveTextContent(long);
  });

  it("has no menu without onChange, or for what is missing", () => {
    const view = render(<Matrix />);
    expect(screen.queryByRole("button", { name: /another place/ })).toBeNull();
    view.rerender(<Matrix onChange={() => {}} />);
    expect(within(cell("banner", "live")).queryByRole("button")).toBeNull();
    expect(copyButton("banner", "staging")).toBeVisible();
  });

  it("copies the value as it is, and says so once saved", async () => {
    const user = userEvent.setup();
    const { onChange, answers } = held();
    render(<Matrix onChange={onChange} />);
    await copy(user, "banner", "staging", "Test");
    expect(onChange).toHaveBeenCalledExactlyOnceWith("banner", "test", null);
    expect(state("banner", "test")).toBe("Saving");
    expect(cell("banner", "test")).toHaveAttribute("aria-busy", "true");
    await answers[0]?.ok();
    expect(state("banner", "test")).toBe("Differs");
    await waitFor(() => expect(screen.getByText("banner copied to Test")).toBeInTheDocument());
  });

  it("asks before it copies into a protected place", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Matrix onChange={onChange} />);
    await copy(user, "timeout", "test", "Live");
    expect(onChange).not.toHaveBeenCalled();
    expect(dialog()).toHaveTextContent("Copy timeout to Live?");
    expect(dialog()).toHaveTextContent(
      "Live is protected. The value from Test replaces its value.",
    );
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(dialog()).toBeNull());
    await waitFor(() => expect(copyButton("timeout", "test")).toHaveFocus());
    expect(onChange).not.toHaveBeenCalled();
    await copy(user, "timeout", "test", "Live");
    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith("timeout", "live", "30");
  });

  it("closes the question when somebody else changes what it is about", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const view = render(<Matrix onChange={onChange} />);
    const ask = async () => {
      view.rerender(<Matrix onChange={onChange} />);
      await copy(user, "timeout", "test", "Live");
      expect(dialog()).not.toBeNull();
    };
    for (const next of [
      { ...timeout, values: { ...timeout.values, test: "31" } },
      { ...timeout, values: { ...timeout.values, live: "30" } },
      null,
    ]) {
      await ask();
      view.rerender(<Matrix onChange={onChange} settings={next ? [next, region] : [region]} />);
      await waitFor(() => expect(dialog()).toBeNull());
      await waitFor(() => expect(document.activeElement).not.toBe(document.body));
    }
    expect(onChange).not.toHaveBeenCalled();
    // And it stays closed when the old value comes back.
    view.rerender(<Matrix onChange={onChange} />);
    expect(dialog()).toBeNull();
  });

  it("says that a value was refused, until the value changes", async () => {
    const user = userEvent.setup();
    const { onChange, answers } = held();
    const view = render(<Matrix onChange={onChange} />);
    await copy(user, "timeout", "live", "Staging");
    await answers[0]?.no();
    expect(state("timeout", "staging")).toBe("Not saved");
    view.rerender(
      <Matrix
        onChange={onChange}
        settings={[{ ...timeout, values: { ...timeout.values, staging: "45" } }]}
      />,
    );
    expect(state("timeout", "staging")).toBe("Differs");
  });

  it("says that a change was refused when onChange throws at once", async () => {
    const user = userEvent.setup();
    render(
      <Matrix
        onChange={() => {
          throw new Error("no");
        }}
      />,
    );
    await copy(user, "timeout", "live", "Staging");
    expect(state("timeout", "staging")).toBe("Not saved");
  });

  it("doesn't save into a cell twice at once", async () => {
    const user = userEvent.setup();
    const { onChange, answers } = held();
    render(<Matrix onChange={onChange} />);
    await copy(user, "timeout", "live", "Staging");
    await user.click(copyButton("timeout", "test"));
    expect(await screen.findByRole("menuitem", { name: "Copy to Staging" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await user.keyboard("{Escape}");
    await answers[0]?.ok();
    await copy(user, "timeout", "live", "Staging");
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(state("timeout", "staging")).toBe("Saving");
  });

  it("hands the focus on when the row with it goes, also from its open menu", async () => {
    const user = userEvent.setup();
    const view = render(<Matrix onChange={() => {}} />);
    act(() => copyButton("timeout", "test").focus());
    // The row that has taken its place.
    view.rerender(<Matrix onChange={() => {}} settings={[region]} />);
    expect(cell("region", "test")).toHaveFocus();
    await user.click(copyButton("region", "test"));
    await screen.findByRole("menu");
    view.rerender(<Matrix onChange={() => {}} settings={[timeout]} />);
    await waitFor(() => expect(cell("timeout", "test")).toHaveFocus());
    act(() => copyButton("timeout", "live").focus());
    view.rerender(<Matrix onChange={() => {}} settings={[timeout]} places={places.slice(0, 2)} />);
    expect(cell("timeout", "test")).toHaveFocus();
    view.rerender(<Matrix onChange={() => {}} settings={[]} />);
    expect(only()).toHaveFocus();
  });

  it("keeps the focus in the cell when its button goes", () => {
    const view = render(<Matrix onChange={() => {}} />);
    act(() => copyButton("timeout", "test").focus());
    view.rerender(<Matrix />);
    expect(cell("timeout", "test")).toHaveFocus();
  });

  it("leaves the focus alone when it is elsewhere", () => {
    const view = render(
      <>
        <button type="button">Away</button>
        <Matrix onChange={() => {}} />
      </>,
    );
    act(() => copyButton("timeout", "test").focus());
    act(() => screen.getByRole("button", { name: "Away" }).focus());
    view.rerender(
      <>
        <button type="button">Away</button>
        <Matrix onChange={() => {}} settings={[region]} />
      </>,
    );
    expect(screen.getByRole("button", { name: "Away" })).toHaveFocus();
  });

  it("filters to what differs, and keeps a row that became the same until the switch", () => {
    const view = render(<Matrix />);
    fireEvent.click(only());
    expect(keys()).toEqual(["timeout", "banner", "api_key"]);
    const same = { ...timeout, values: { test: "30", staging: "30", live: "30" } };
    const differs = { ...region, values: { ...region.values, live: "us" } };
    view.rerender(<Matrix settings={[same, differs, banner, secret]} />);
    expect(keys()).toEqual(["timeout", "region", "banner", "api_key"]);
    fireEvent.click(only());
    fireEvent.click(only());
    expect(keys()).toEqual(["region", "banner", "api_key"]);
  });

  it("says that nothing differs", () => {
    render(<Matrix settings={[region]} />);
    fireEvent.click(only());
    expect(document.querySelector("[data-slot=config-matrix-none]")).toHaveTextContent(
      "Nothing differs",
    );
  });

  it("draws one row for one change", () => {
    const many = Array.from({ length: 500 }, (_, i) => ({
      key: `k${i}`,
      values: { test: "1", staging: "1", live: "1" },
    }));
    const copyName = vi.fn((key: string, place: string) => `${key} ${place}`);
    const labels = { copy: copyName };
    const onChange = () => {};
    const view = render(<Matrix settings={many} labels={labels} onChange={onChange} />);
    copyName.mockClear();
    const changed = { key: "k7", values: { test: "2", staging: "1", live: "1" } };
    const next = many.map((setting, at) => (at === 7 ? changed : setting));
    view.rerender(<Matrix settings={next} labels={labels} onChange={onChange} />);
    expect(copyName).toHaveBeenCalledTimes(3);
  }, 60_000);

  it("runs the app's own onFocus and onBlur beside its own", () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    render(<Matrix onChange={() => {}} onFocus={onFocus} onBlur={onBlur} aria-label="Ours" />);
    act(() => copyButton("timeout", "test").focus());
    act(() => copyButton("timeout", "test").blur());
    expect(onFocus).toHaveBeenCalledOnce();
    expect(onBlur).toHaveBeenCalledOnce();
    expect(root()).toHaveAttribute("aria-label", "Ours");
  });

  it("says aloud that a value was not saved", async () => {
    const user = userEvent.setup();
    render(<Matrix onChange={() => Promise.reject(new Error("no"))} />);
    await copy(user, "timeout", "live", "Staging");
    await waitFor(() =>
      expect(root().querySelector("[role=status]")).toHaveTextContent(
        "timeout not copied to Staging",
      ),
    );
  });

  it("closes the question when it can't be answered any more", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const view = render(<Matrix onChange={onChange} />);
    for (const next of [
      <Matrix key="m" />,
      <Matrix key="m" onChange={onChange} settings={[{ ...timeout, secret: true }]} />,
      <Matrix key="m" onChange={onChange} places={places.slice(0, 2)} />,
    ]) {
      view.rerender(<Matrix key="m" onChange={onChange} />);
      await copy(user, "timeout", "test", "Live");
      view.rerender(next);
      await waitFor(() => expect(dialog()).toBeNull());
      await waitFor(() =>
        expect(cell("timeout", "test").contains(document.activeElement)).toBe(true),
      );
    }
  });

  it("doesn't take the focus back once it was given up", async () => {
    const view = render(<Matrix onChange={() => {}} />);
    act(() => copyButton("timeout", "test").focus());
    await act(async () => copyButton("timeout", "test").blur());
    view.rerender(<Matrix onChange={() => {}} settings={[region]} />);
    expect(document.body).toHaveFocus();
  });

  it("writes a group's name once over its settings", () => {
    render(
      <Matrix
        settings={[{ ...timeout, group: "Server" }, { ...region, group: "Server" }, banner]}
      />,
    );
    expect(screen.getAllByRole("rowheader", { name: "Server" })).toHaveLength(1);
    expect(document.querySelector("[data-slot=config-matrix-none]")).toBeNull();
    fireEvent.click(only());
    expect(document.querySelector("[data-slot=config-matrix-none]")).toBeNull();
  });

  it("says why the question went, also when only the value it would replace has changed", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const view = render(<Matrix onChange={onChange} />);
    await copy(user, "timeout", "test", "Live");
    const next = { ...timeout, values: { ...timeout.values, live: "90" } };
    view.rerender(<Matrix onChange={onChange} settings={[next]} />);
    await waitFor(() => expect(dialog()).toBeNull());
    const note = () => document.querySelector("[data-slot=config-matrix-note]");
    const text = "timeout has changed meanwhile. Nothing was copied.";
    expect(note()).toHaveTextContent(text);
    await waitFor(() => expect(root().querySelector("[role=status]")).toHaveTextContent(text));
    expect(onChange).not.toHaveBeenCalled();
    // Until somebody goes on.
    await copy(user, "timeout", "test", "Live");
    expect(note()).toBeNull();
  });

  it("doesn't take a value from what every object has", () => {
    const odd = [
      { id: "constructor", label: "One" },
      { id: "toString", label: "Two" },
    ];
    render(<Matrix places={odd} settings={[{ key: "a", values: { toString: "x" } }]} />);
    expect(state("a", "constructor")).toBe("Missing");
    expect(cell("a", "toString")).toHaveTextContent("x");
  });

  it("shows what differs in values that look alike", () => {
    render(
      <Matrix
        settings={[
          { key: "a", values: { test: "30", staging: "30 ", live: "30" } },
          { key: "b", values: { test: "one\ntwo", staging: "one", live: "k\u200bey" } },
          { key: "c", secret: true, values: { test: "30", staging: "30 " } },
        ]}
      />,
    );
    const shown = (key: string, place: string) =>
      cell(key, place).querySelector("[data-slot=config-matrix-shown]")?.textContent;
    expect(["test", "staging", "live"].map((place) => shown("a", place))).toEqual([
      '"30"',
      '"30 "',
      '"30"',
    ]);
    expect(shown("b", "test")).toBe('"one\\ntwo"');
    expect(shown("b", "staging")).toBe("one");
    expect(shown("c", "staging")).toBe("Set");
  });

  it("says that a secret is empty, not that it is set", () => {
    render(<Matrix settings={[{ ...secret, values: { test: "", staging: "a", live: null } }]} />);
    expect(cell("api_key", "test")).toHaveTextContent("Empty text");
    expect(cell("api_key", "staging")).toHaveTextContent("Set");
    expect(cell("api_key", "live")).toHaveTextContent("Not set");
  });

  it("doesn't put a setting without a group under the group before it", () => {
    render(<Matrix settings={[region, { ...timeout, group: "Server" }, banner, secret]} />);
    const names = Array.from(
      document.querySelectorAll("[data-slot=config-matrix-group],[data-slot=config-matrix-row]"),
      (row) => row.getAttribute("data-setting") ?? row.textContent,
    );
    expect(names).toEqual(["region", "Server", "timeout", "Other", "banner", "api_key"]);
  });

  it("tells the buttons for long values apart", () => {
    const long = "v".repeat(300);
    render(<Matrix settings={[{ key: "long", values: { test: long, live: long } }]} />);
    const buttons = screen.getAllByRole("button", { name: "Show all" });
    expect(buttons[0]).toHaveAccessibleDescription("long Test");
    expect(buttons[1]).toHaveAccessibleDescription("long Live");
  });

  it("says aloud that nothing differs", async () => {
    render(<Matrix settings={[region]} />);
    fireEvent.click(only());
    await waitFor(() =>
      expect(root().querySelector("[role=status]")).toHaveTextContent("Nothing differs."),
    );
  });

  it("gives an answer to the cell it is about, whatever came between", async () => {
    const user = userEvent.setup();
    const { onChange, answers } = held();
    const view = render(<Matrix onChange={onChange} />);
    await copy(user, "timeout", "live", "Staging");
    await copy(user, "timeout", "live", "Test");
    expect([state("timeout", "test"), state("timeout", "staging")]).toEqual(["Saving", "Saving"]);
    // The later one is answered first, and the rows have changed their places.
    view.rerender(<Matrix onChange={onChange} settings={[region, timeout]} />);
    await answers[1]?.no();
    expect([state("timeout", "test"), state("timeout", "staging")]).toEqual([
      "Not saved",
      "Saving",
    ]);
    view.rerender(<Matrix onChange={onChange} settings={[region]} />);
    await answers[0]?.ok();
    view.rerender(<Matrix onChange={onChange} />);
    expect(state("timeout", "staging")).toBe("Differs");
  });

  it("can write every word in another language", async () => {
    const user = userEvent.setup();
    const labels = Object.fromEntries(
      ["table", "setting", "missing", "notSet", "empty", "set", "differs", "saving", "refused"]
        .concat(["confirm", "cancel", "showAll", "showLess", "only", "none", "other"])
        .map((name) => [name, "ß"]),
    );
    const functions = Object.fromEntries(
      ["sameAs", "copy", "copyTo", "copied", "notCopied", "question", "warning", "outdated"].map(
        (name) => [name, () => "ß"],
      ),
    );
    render(
      <Matrix
        labels={{ ...labels, ...functions }}
        places={places.map((place) => ({ ...place, label: "ß" }))}
        onChange={() => Promise.reject(new Error("no"))}
        settings={[
          { key: "1", group: "2", values: { test: "3", live: null } },
          { key: "4", values: { test: "", staging: "5".repeat(200) } },
          { key: "6", secret: true, values: { test: "7", staging: "8" } },
        ]}
      />,
    );
    const words = () => {
      const names = Array.from(document.querySelectorAll("[aria-label]"), (element) =>
        element.getAttribute("aria-label"),
      );
      return `${document.body.textContent} ${names.join(" ")}`;
    };
    await user.click(within(cell("1", "test")).getByRole("button"));
    expect(words()).not.toMatch(/[a-z]{2}/i);
    await user.click((await screen.findAllByRole("menuitem"))[1] as HTMLElement);
    expect(dialog()).not.toBeNull();
    expect(words()).not.toMatch(/[a-z]{2}/i);
    await user.click(within(dialog() as HTMLElement).getAllByRole("button")[0] as HTMLElement);
    expect(words()).not.toMatch(/[a-z]{2}/i);
  });

  it("takes the words of another language", () => {
    render(<Matrix labels={{ missing: "Fehlt" }} />);
    expect(state("banner", "live")).toBe("Fehlt");
  });

  it("merges className last and forwards ref", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <ConfigMatrix
        places={places}
        settings={settings}
        ref={ref}
        className="opacity-50"
        size="sm"
      />,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
    expect(container.firstElementChild).toHaveAttribute("data-size", "sm");
  });

  it("renders on a server", () => {
    expect(renderToString(<Matrix />)).not.toMatch(/print-(aa|bb)/);
  });

  it("has no axe violations", async () => {
    render(<Matrix onChange={() => {}} />);
    await expectNoA11yViolations(document.body);
  });
});
