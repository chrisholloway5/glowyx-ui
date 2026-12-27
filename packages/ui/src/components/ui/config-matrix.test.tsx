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
    name: `Copy ${key} of ${place} to another place`,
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
    view.rerender(<Matrix onChange={() => {}} settings={[region]} />);
    expect(root()).toHaveFocus();
    await user.click(copyButton("region", "test"));
    await screen.findByRole("menu");
    view.rerender(<Matrix onChange={() => {}} settings={[timeout]} />);
    await waitFor(() => expect(root()).toHaveFocus());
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
      expect(root().querySelector("[role=status]")).toHaveTextContent("Not saved"),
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
    expect(document.querySelectorAll("[data-slot=config-matrix-group]")).toHaveLength(1);
    expect(document.querySelector("[data-slot=config-matrix-none]")).toBeNull();
    fireEvent.click(only());
    expect(document.querySelector("[data-slot=config-matrix-none]")).toBeNull();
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
