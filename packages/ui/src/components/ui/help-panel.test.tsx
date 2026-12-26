import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ReactNode, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  HelpLink,
  HelpPanel,
  HelpPanelContent,
  HelpPanelProvider,
  type HelpPanelProviderProps,
  type HelpTopic,
  useHelpPanel,
} from "./help-panel.js";

const topics: Record<string, HelpTopic> = {
  start: { title: "About this form", content: <p>It takes five minutes.</p> },
  "tax-number": {
    title: "Tax number",
    content: (
      <p>
        Eleven digits. <HelpLink topic="vat">What about VAT?</HelpLink>
      </p>
    ),
    more: [{ label: "All about tax numbers", href: "/help/tax" }],
  },
  vat: { title: "VAT", content: <p>Another number.</p> },
};

function Page({
  children,
  panel = <HelpPanel mode="beside" />,
  ...props
}: HelpPanelProviderProps & { panel?: ReactNode }) {
  return (
    <HelpPanelProvider topics={topics} {...props}>
      <main>
        <input aria-label="Tax number" />
        <HelpLink topic="tax-number" />
        <HelpLink topic="vat">Learn more</HelpLink>
        {children}
      </main>
      {panel}
    </HelpPanelProvider>
  );
}
const show = (props: Parameters<typeof Page>[0] = {}) =>
  render(
    <StrictMode>
      <Page {...props} />
    </StrictMode>,
  );

const panel = () => screen.queryByRole("complementary");
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => userEvent.click(button(name));

/** The window's width, for the media queries, and that of every box. */
function wide(px: number) {
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(px);
  vi.stubGlobal("matchMedia", (query: string) => {
    const [, most = "0"] = /max-width: ([\d.]+)rem/.exec(query) ?? [];
    return {
      matches: px <= Number(most) * 16,
      media: query,
      addEventListener() {},
      removeEventListener() {},
    };
  });
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function Owner() {
  const [topic, setTopic] = useState<string | null>("vat");
  return (
    <>
      <Page topic={topic} onTopicChange={setTopic} />
      <button type="button" onClick={() => setTopic("start")}>
        Outside
      </button>
      <output>{topic ?? "closed"}</output>
    </>
  );
}

function Open() {
  const { open, topic } = useHelpPanel();
  return (
    <button type="button" onClick={() => open("vat", { focus: false })}>
      {topic ?? "none"}
    </button>
  );
}

describe("HelpPanel", () => {
  it("opens at a topic, beside the page", async () => {
    show();
    expect(panel()).toBeNull();
    const link = button("Help: Tax number");
    expect(link).toHaveAttribute("aria-expanded", "false");
    expect(link).not.toHaveAttribute("aria-controls");
    await userEvent.click(link);
    expect(panel()).toHaveAccessibleName("Tax number");
    expect(screen.getByRole("heading", { name: "Tax number", level: 2 })).toHaveFocus();
    expect(link).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById(link.getAttribute("aria-controls") ?? "")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All about tax numbers" })).toHaveAttribute(
      "href",
      "/help/tax",
    );
    await expectNoA11yViolations(document.body);
  });

  it("names a link by its subject", () => {
    show({
      children: (
        <>
          <HelpLink topic="vat">All about VAT</HelpLink>
          <HelpLink topic="vat" label="numbers abroad" />
          <HelpLink />
        </>
      ),
    });
    expect(button("Learn more: VAT")).toBeInTheDocument();
    expect(button("All about VAT")).toBeInTheDocument();
    expect(button("Help: numbers abroad")).toBeInTheDocument();
    expect(button("Help")).toBeInTheDocument();
  });

  it("changes its topic for another link and stays open while people type", async () => {
    const onTopicChange = vi.fn();
    show({ onTopicChange });
    await press("Help: Tax number");
    await userEvent.type(screen.getByRole("textbox"), "123");
    const before = panel();
    await press("Learn more: VAT");
    expect(panel()).toBe(before);
    expect(panel()).toHaveAccessibleName("VAT");
    expect(screen.getByRole("heading", { name: "VAT" })).toHaveFocus();
    // From the page it begins anew.
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    expect(onTopicChange.mock.calls).toEqual([["tax-number"], ["vat"]]);
  });

  it("gives the focus back to the link that opened it", async () => {
    show();
    await press("Help: Tax number");
    await press("Close help");
    expect(panel()).toBeNull();
    expect(button("Help: Tax number")).toHaveFocus();

    await press("Learn more: VAT");
    await userEvent.keyboard("{Escape}");
    expect(panel()).toBeNull();
    expect(button("Learn more: VAT")).toHaveFocus();
  });

  it("closes with the link of the open topic, and leaves Escape in the page alone", async () => {
    show();
    await press("Help: Tax number");
    await userEvent.click(screen.getByRole("textbox"));
    await userEvent.keyboard("{Escape}");
    expect(panel()).not.toBeNull();
    await press("Help: Tax number");
    expect(panel()).toBeNull();
    expect(button("Help: Tax number")).toHaveFocus();
  });

  it("leads from topic to topic and back to where one was reading", async () => {
    show();
    await press("Help: Tax number");
    const body = document.querySelector("[data-slot=help-panel-body]") as HTMLElement;
    body.scrollTop = 120;
    await press("What about VAT?");
    expect(panel()).toHaveAccessibleName("VAT");
    expect(body.scrollTop).toBe(0);
    await press("Back");
    expect(panel()).toHaveAccessibleName("Tax number");
    expect(body.scrollTop).toBe(120);
    expect(screen.getByRole("heading", { name: "Tax number" })).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    await press("Close help");
    expect(button("Help: Tax number")).toHaveFocus();
  });

  it("opens home for an unknown topic and warns", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    show({ home: "start", children: <HelpLink topic="gone">Why?</HelpLink> });
    await press("Why?");
    expect(panel()).toHaveAccessibleName("About this form");
    expect(warn).toHaveBeenCalledWith('Glowyx UI: the help has no topic "gone".');
    warn.mockClear();
  });

  it("says so when there is no such topic and no home", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    show({ helpHref: "/help", children: <HelpLink topic="lost">Why?</HelpLink> });
    await press("Why?");
    expect(panel()).toHaveTextContent("There is no help on this yet.");
    expect(screen.getByRole("link", { name: "All help" })).toHaveAttribute("href", "/help");
  });

  it("loads a topic once, and offers another try", async () => {
    const load = vi
      .fn<NonNullable<HelpPanelProviderProps["load"]>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue({ title: "Tax number", content: "Eleven digits." });
    render(<Page topics={undefined} load={load} helpHref="/help" />);
    await userEvent.click(screen.getAllByRole("button")[0] as HTMLElement);
    expect(await screen.findByRole("alert")).toHaveTextContent("This help couldn't be loaded.");
    expect(screen.getByRole("link", { name: "All help" })).toBeInTheDocument();
    await press("Try again");
    expect(await screen.findByText("Eleven digits.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Tax number" })).toHaveFocus();
    await press("Close help");
    // Its title is known by now.
    await press("Help: Tax number");
    expect(screen.getByText("Eleven digits.")).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("shows that it loads, and drops what nobody waits for any more", async () => {
    const signals: Record<string, AbortSignal> = {};
    const load = (id: string, { signal }: { signal: AbortSignal }) => {
      signals[id] = signal;
      return new Promise<HelpTopic>(() => {});
    };
    render(<Page topics={undefined} load={load} />);
    const [first, second] = screen.getAllByRole("button") as [HTMLElement, HTMLElement];
    await userEvent.click(first);
    expect(screen.getByRole("heading", { name: "Loading…" })).toHaveFocus();
    expect(document.querySelector("[data-slot=help-panel-body]")).toHaveAttribute(
      "aria-busy",
      "true",
    );
    await userEvent.click(second);
    expect(signals["tax-number"]?.aborted).toBe(true);
    expect(signals.vat?.aborted).toBe(false);
  });

  it("follows its owner", async () => {
    render(<Owner />);
    expect(panel()).toHaveAccessibleName("VAT");
    // It opened by itself, so the focus stays where it was.
    expect(document.body).toHaveFocus();
    await press("Outside");
    expect(panel()).toHaveAccessibleName("About this form");
    await press("Close help");
    expect(screen.getByRole("status")).toHaveTextContent("closed");
  });

  it("stays open on another page, at that page's topic", async () => {
    const { rerender } = render(<Page page="/a" home="start" />);
    await press("Help: Tax number");
    rerender(<Page page="/b" home="start" defaultTopic="vat" />);
    expect(panel()).toHaveAccessibleName("VAT");
    rerender(<Page page="/c" home="start" />);
    expect(panel()).toHaveAccessibleName("About this form");
    rerender(<Page page="/d" />);
    expect(panel()).toBeNull();
    rerender(<Page page="/e" defaultTopic="vat" />);
    expect(panel()).toBeNull();
  });

  it("opens and closes from code, without taking the focus if asked", async () => {
    show({ children: <Open /> });
    await press("none");
    expect(panel()).toHaveAccessibleName("VAT");
    expect(button("vat")).toHaveFocus();
  });

  it("can stand in a place of its own", async () => {
    show({ panel: <HelpPanelContent className="mine" headingLevel={3} /> });
    expect(document.querySelector(".mine")).toBeNull();
    await press("Help: Tax number");
    expect(screen.getByRole("heading", { name: "Tax number", level: 3 })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(document.querySelector(".mine")).toBeNull();
  });

  it("is a drawer where there is little room, with the page in use", async () => {
    wide(800);
    show({ panel: <HelpPanel /> });
    await press("Help: Tax number");
    const drawer = await screen.findByRole("dialog");
    expect(drawer).toHaveAccessibleName("Tax number");
    expect(drawer).not.toHaveAttribute("aria-modal", "true");
    await userEvent.type(screen.getByRole("textbox"), "123");
    expect(screen.getByRole("textbox")).toHaveValue("123");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.click(within(drawer).getByRole("button", { name: "Close help" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(button("Help: Tax number")).toHaveFocus());
  });

  it("leaves the focus alone when a drawer opens by itself", async () => {
    wide(800);
    show({ panel: <HelpPanel />, children: <Open /> });
    await press("none");
    await screen.findByRole("dialog");
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(button("vat")).toHaveFocus();
  });

  it("gives the focus back to where it was when its owner has opened it", async () => {
    render(<Owner />);
    button("Outside").focus();
    button("Close help").focus();
    await userEvent.keyboard("{Enter}");
    expect(panel()).toBeNull();
    expect(button("Outside")).toHaveFocus();
  });

  it("is beside in a wide box, and a sheet on a phone", async () => {
    wide(1200);
    const { unmount } = show({ panel: <HelpPanel /> });
    await press("Help: Tax number");
    expect(panel()).toHaveAttribute("data-mode", "beside");
    unmount();

    wide(375);
    show({ panel: <HelpPanel /> });
    await press("Help: Tax number");
    await screen.findByRole("dialog");
    expect(document.querySelector("[data-slot=bottom-sheet-content]")).toBeInTheDocument();
  });

  it("is in the page from the server when it starts open", () => {
    const html = renderToString(<Page defaultTopic="vat" panel={<HelpPanel />} />);
    expect(html).toContain("Another number.");
  });

  it("says where a provider is missing", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => act(() => void render(<HelpLink topic="vat" />))).toThrow(
      "HelpLink needs a HelpPanelProvider around it.",
    );
  });
});
