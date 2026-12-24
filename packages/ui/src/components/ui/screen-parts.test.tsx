import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { sampleNow } from "../../lib/sample-series.js";
import { LoadStateError } from "./load-state.js";
import {
  DraftNotice,
  type DraftNoticeProps,
  Screen,
  ScreenContent,
  type ScreenContentProps,
  ScreenEmpty,
  type ScreenFrameProps,
  ScreenHeader,
  ScreenSkeleton,
  ScreenToolbar,
  useScreen,
  useScreenNow,
} from "./screen-parts.js";

const NOW = Date.parse("2026-12-24T13:00:00Z");

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});
afterEach(() => {
  vi.useRealTimers();
});

const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
/** Long enough for a state to show, and then for what is said of it. In steps, as each sets new timers. */
const settle = async () => {
  for (let step = 0; step < 8; step++) await pass(200);
};
const slot = (name: string) => document.querySelector(`[data-slot=${name}]`);
const retry = () => screen.getByRole("button", { name: "Try again" });

interface Extra {
  area?: Partial<ScreenContentProps>;
}

const ui = ({ area, ...props }: ScreenFrameProps & Extra) => (
  <StrictMode>
    <Screen locale="en-US" timeZone="UTC" {...props}>
      <ScreenHeader title="Deliveries" description="Everything on the road" />
      <ScreenToolbar aria-label="Filters">
        <button type="button">Late only</button>
      </ScreenToolbar>
      <ScreenContent
        label="Deliveries"
        empty={<p>Plan the first one</p>}
        noMatches={<p>None of them is late</p>}
        skeleton={<p>Shapes</p>}
        {...area}
      >
        {area?.children ?? <p>Delivery 88</p>}
      </ScreenContent>
    </Screen>
  </StrictMode>
);

function setup(first: ScreenFrameProps & Extra = {}) {
  const { rerender } = render(ui(first));
  const said: string[] = [];
  const region = slot("announcer") as Element;
  new MutationObserver(() => {
    if (region.textContent) said.push(region.textContent);
  }).observe(region, { childList: true, characterData: true, subtree: true });
  return {
    said,
    show: async (props: ScreenFrameProps & Extra) => {
      rerender(ui(props));
      await settle();
    },
  };
}

/** Which of the five things stand there. */
const drawn = () =>
  ["Shapes", "Delivery 88", "Plan the first one", "None of them is late", "Try again"].filter(
    (text) => screen.queryByText(text),
  );

describe("ScreenContent", () => {
  it.each([
    ["the content", {}, "Delivery 88"],
    ["the skeleton", { status: "loading" }, "Shapes"],
    ["the content while it is refreshed", { status: "refreshing" }, "Delivery 88"],
    ["the empty state", { isEmpty: true }, "Plan the first one"],
    ["what a filter left", { isEmpty: true, isFiltered: true }, "None of them is late"],
    ["the content of a filter", { isFiltered: true }, "Delivery 88"],
    ["the error", { status: "error", onRetry: () => {} }, "Try again"],
  ] as const)(
    "draws %s and nothing else, below the header and the toolbar",
    async (_, props, text) => {
      setup(props);
      await settle();
      expect(drawn()).toEqual([text]);
      expect(screen.getByRole("heading", { name: "Deliveries", level: 1 })).toBeInTheDocument();
      expect(screen.getByRole("group", { name: "Filters" })).toBeInTheDocument();
      // axe waits for timers of its own.
      vi.useRealTimers();
      await expectNoA11yViolations(document.body);
    },
  );

  it("keeps the content mounted through a refresh, and through one that fails", async () => {
    const onRetry = vi.fn();
    const { show, said } = setup();
    const content = screen.getByText("Delivery 88");
    await show({ status: "refreshing" });
    expect(slot("load-state-bar")).toBeInTheDocument();
    await show({ status: "error", onRetry });
    expect(screen.getByText("Delivery 88")).toBe(content);
    expect(slot("inline-message")).toHaveTextContent("Could not be refreshed.");
    // The next try, whatever the app calls it: the line and its button stay until there is an answer.
    for (const status of ["refreshing", "loading"] as const) {
      await show({ status, onRetry });
      expect(screen.getByText("Delivery 88")).toBe(content);
      expect(retry()).toHaveAttribute("aria-busy", "true");
    }
    await show({ status: "ready" });
    expect(screen.getByText("Delivery 88")).toBe(content);
    expect(slot("inline-message")).toBeNull();
    expect(said).toEqual([expect.stringContaining("Could not be refreshed."), "Deliveries loaded"]);
  });

  it("shows the shapes again when something else is loaded, and its error alone", async () => {
    const { show } = setup();
    await show({ status: "loading" });
    expect(drawn()).toEqual(["Shapes"]);
    await show({ status: "error", onRetry: () => {} });
    expect(drawn()).toEqual(["Try again"]);
  });

  it("doesn't draw content that never came when the new try calls itself a refresh", async () => {
    const children = vi.fn(() => <p>Delivery 88</p>);
    const { show } = setup({ status: "loading", area: { children } });
    await show({ status: "error", onRetry: () => {}, area: { children } });
    await show({ status: "refreshing", onRetry: () => {}, area: { children } });
    expect(children).not.toHaveBeenCalled();
    expect(retry()).toHaveAttribute("aria-busy", "true");
    await show({ area: { children } });
    expect(drawn()).toEqual(["Delivery 88"]);
  });

  it("says each outcome once, in the words given", async () => {
    const labels = { loaded: () => "25 deliveries" };
    const { show, said } = setup({ status: "loading", area: { labels } });
    await settle();
    await show({ area: { labels } });
    await show({ area: { labels } });
    expect(said).toEqual(["25 deliveries"]);
    await show({ isEmpty: true, isFiltered: true });
    expect(said).toEqual(["25 deliveries", "No matching deliveries"]);
  });

  it("names the error, and tries again", async () => {
    const onRetry = vi.fn();
    setup({ status: "error", error: new Error("The depot doesn't answer."), onRetry });
    await settle();
    const heading = screen.getByRole("heading", { name: "Deliveries could not be loaded" });
    expect(heading).toHaveProperty("localName", "h2");
    expect(screen.getByText("The depot doesn't answer.")).toBeInTheDocument();
    fireEvent.click(retry());
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("has words of its own for no content and for no match, one level below the title", () => {
    const { rerender } = render(
      <Screen isEmpty headingLevel={2}>
        <ScreenContent label="VAT returns" />
      </Screen>,
    );
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("No VAT returns yet");
    rerender(
      <Screen isEmpty isFiltered>
        <ScreenContent label="Deliveries" />
      </Screen>,
    );
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("No matching deliveries");
  });

  it("lets a LoadStateError stand in for the message", async () => {
    setup({
      status: "error",
      area: {
        children: [
          <p key="content">Delivery 88</p>,
          <LoadStateError key="error">You have no access</LoadStateError>,
        ],
      },
    });
    await settle();
    expect(drawn()).toEqual([]);
    expect(screen.getByText("You have no access")).toBeInTheDocument();
    expect(screen.queryByText("Deliveries could not be loaded")).toBeNull();
  });
});

function Clock() {
  const { headingLevel, contentLevel, locale, timeZone } = useScreen();
  const now = useScreenNow();
  return (
    <p>{[headingLevel, contentLevel, String(locale), timeZone, now ?? "no time"].join(" ")}</p>
  );
}

describe("Screen", () => {
  it("passes on its ref, class and attributes, and hands its settings down", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Screen ref={ref} id="deliveries" className="mt-1" now={sampleNow} locale="de" timeZone="UTC">
        <Clock />
      </Screen>,
    );
    expect(ref.current).toHaveAttribute("id", "deliveries");
    expect(ref.current).toHaveClass("mt-1", "@container/screen");
    // The samples' clock stands still.
    expect(screen.getByText(`1 2 de UTC ${Date.parse(sampleNow)}`)).toBeInTheDocument();
  });

  it("goes by the clock of the Screen around it, as it does by its language", () => {
    render(
      <Screen now={sampleNow} locale="de" timeZone="UTC">
        <Screen headingLevel={2}>
          <Clock />
        </Screen>
      </Screen>,
    );
    expect(screen.getByText(`2 3 de UTC ${Date.parse(sampleNow)}`)).toBeInTheDocument();
  });

  it.each([
    ["with", "2026-12-24T12:00:00Z"],
    ["without", undefined],
  ])("is taken over from a server %s a time", async (_, now) => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const app = (
      <Screen now={now} status="loading">
        <ScreenHeader title="Deliveries" />
        <ScreenContent label="Deliveries">Delivery 88</ScreenContent>
        <Clock />
      </Screen>
    );
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = renderToString(app);
    expect(host).toHaveTextContent(now ? String(Date.parse(now)) : "no time");
    const root = await act(async () => hydrateRoot(host, app));
    expect(host).toHaveTextContent(String(NOW));
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    host.remove();
    error.mockRestore();
  });

  it("draws a line for a title that is still on its way", () => {
    render(
      <Screen headingLevel={2}>
        <ScreenHeader loading loadingLabel="Lädt" top={<a href="/deliveries">Deliveries</a>} />
      </Screen>,
    );
    expect(screen.getByRole("heading", { level: 2, name: "Lädt" })).toBeInTheDocument();
    expect(slot("page-header")).toHaveAttribute("data-size", "sm");
  });
});

describe("ScreenEmpty", () => {
  it("has no row for buttons without one, and no picture for null", () => {
    render(<ScreenEmpty title="No routes" icon={null} />);
    expect(slot("empty-state-actions")).toBeNull();
    expect(slot("empty-state-media")).toBeNull();
  });
});

describe("ScreenSkeleton", () => {
  it.each([
    ["table", "skeleton-row", 4],
    ["cards", "skeleton-card", 2],
    ["form", "screen-skeleton-field", 2],
    ["detail", "skeleton-row", 2],
    ["calendar", "screen-skeleton-day", 14],
  ] as const)(
    "draws a %s with as many rows as asked for, for the eye only",
    (shape, part, count) => {
      render(<ScreenSkeleton shape={shape} rows={2} />);
      expect(slot("screen-skeleton")).toHaveAttribute("aria-hidden", "true");
      // The table has its rows twice, for a phone and for more room, and one of them is hidden.
      expect(document.querySelectorAll(`[data-slot=${part}]`)).toHaveLength(count);
    },
  );

  it("draws a board whose columns are never empty", () => {
    render(<ScreenSkeleton shape="board" rows={1} />);
    const columns = [...document.querySelectorAll("[data-slot=screen-skeleton-column]")];
    expect(
      columns.map((column) => column.querySelectorAll("[data-slot=skeleton-text]").length),
    ).toEqual([1, 1, 1, 1]);
  });
});

interface Values {
  name: string;
  street: string;
  town: string;
}
const blank: Values = { name: "", street: "", town: "" };
const saved: Values = { name: "Ada Berg", street: "", town: "Lund" };

/** A form with a draft that waits, as `useDraft` would hand it over. */
function Form(props: Partial<DraftNoticeProps<Values>>) {
  const [values, setValues] = useState(blank);
  const [found, setFound] = useState<{ values: Values; savedAt: number } | null>({
    values: saved,
    savedAt: Date.parse("2026-12-23T09:05:00Z"),
  });
  const draft = {
    found,
    restore: () => {
      setFound(null);
      return saved;
    },
    discard: () => setFound(null),
  };
  return (
    <Screen locale="en-US" timeZone="UTC">
      <input aria-label="Search" />
      <form>
        <DraftNotice draft={draft} onContinue={setValues} {...props} />
        {(["name", "street", "town"] as const).map((name) => (
          <input
            key={name}
            aria-label={name}
            value={values[name]}
            onChange={(event) => setValues({ ...values, [name]: event.target.value })}
          />
        ))}
      </form>
    </Screen>
  );
}

const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => {
  act(() => button(name).focus());
  fireEvent.click(button(name));
};

describe("DraftNotice", () => {
  it("offers the draft with its time, says so once, and takes no focus", async () => {
    render(<Form />);
    expect(slot("draft-notice")).toHaveTextContent(
      /There is an unsent draft from Dec 23, 2026, 9:05\sAM\./,
    );
    expect(document.body).toHaveFocus();
    await pass(600);
    expect(slot("announcer")).toHaveTextContent("There is an unsent draft from Dec 23, 2026");
    // axe waits for timers of its own.
    vi.useRealTimers();
    await expectNoA11yViolations(document.body);
  });

  it("fills in the form, and goes on to the first field that is still empty", async () => {
    render(<Form />);
    press("Continue with the draft");
    expect(screen.getByLabelText("name")).toHaveValue("Ada Berg");
    expect(slot("draft-notice")).toBeNull();
    expect(screen.getByLabelText("street")).toHaveFocus();
    await pass(600);
    expect(slot("announcer")).toHaveTextContent("The draft is in the form");
  });

  it("removes the draft, and goes on to the first field", () => {
    const onDiscard = vi.fn();
    render(<Form onDiscard={onDiscard} />);
    press("Discard it");
    expect(onDiscard).toHaveBeenCalledTimes(1);
    expect(slot("draft-notice")).toBeNull();
    expect(screen.getByLabelText("name")).toHaveFocus();
    expect(screen.getByLabelText("name")).toHaveValue("");
  });

  it("leaves the focus where it is when the draft goes by itself", () => {
    const draft = { found: { values: saved, savedAt: NOW }, restore: () => saved, discard() {} };
    const notice = (found: typeof draft.found | null) => (
      <>
        <button type="button">Elsewhere</button>
        <DraftNotice draft={{ ...draft, found }} onContinue={() => {}} />
        <input />
      </>
    );
    const { rerender } = render(notice(draft.found));
    act(() => button("Elsewhere").focus());
    rerender(notice(null));
    expect(slot("draft-notice")).toBeNull();
    expect(button("Elsewhere")).toHaveFocus();
  });
});
