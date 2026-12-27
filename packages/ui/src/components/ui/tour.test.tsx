import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ReactNode, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { setReducedMotion } from "../../../test/observers.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";
import {
  Tour,
  TourContent,
  TourDescription,
  type TourProps,
  TourSkip,
  TourSpotlight,
  type TourStep,
  TourTitle,
  useTour,
} from "./tour.js";

const steps: TourStep[] = [
  { id: "search", target: "#search", title: "Find anything", content: "By name." },
  { id: "new", target: "#new", title: "Add your own", content: "A photo is enough." },
  { id: "bye", title: "That was all" },
];

function Page({ children, ...props }: Partial<TourProps> & { children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Show me around
      </button>
      <input id="search" aria-label="Search" />
      <button type="button" id="new">
        New
      </button>
      <Tour steps={steps} open={open} onOpenChange={setOpen} {...props}>
        {children}
      </Tour>
    </>
  );
}

const card = (name: string | RegExp) => screen.findByRole("dialog", { name });
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const begin = () => press("Show me around");
const light = () => document.querySelector<HTMLElement>("[data-slot=tour-spotlight]");
/** Whether people can use it: nothing around it is closed off. */
const isUsable = (part: Element | null) => !!part && !part.closest("[inert],[aria-hidden=true]");
const gone = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

/** jsdom lays nothing out, and what has no size counts as hidden. */
beforeEach(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    if (!this.isConnected || this.closest("[hidden]")) return new DOMRect();
    return this.id === "new" ? new DOMRect(300, 100, 80, 40) : new DOMRect(10, 100, 200, 40);
  });
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(768);
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1024);
  setReducedMotion(true);
});
afterEach(() => {
  vi.restoreAllMocks();
  setReducedMotion(false);
  localStorage.clear();
});

const Late = () => {
  const [isThere, setIsThere] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setIsThere(true)}>
        Load
      </button>
      {isThere && <p id="late">Here</p>}
    </>
  );
};

const Buttons = () => {
  const { step, index, count, next, back, goTo } = useTour();
  return (
    <>
      <output>{`${step.id} ${index} ${count}`}</output>
      <button type="button" onClick={next}>
        On
      </button>
      <button type="button" onClick={back}>
        Before
      </button>
      <button type="button" onClick={() => goTo("bye")}>
        To the end
      </button>
    </>
  );
};

describe("Tour", () => {
  it("goes from step to step, names each and gives it the focus", async () => {
    const onStepChange = vi.fn();
    const onFinish = vi.fn();
    render(<Page onStepChange={onStepChange} onFinish={onFinish} />);
    await begin();
    expect(await card("Find anything Step 1 of 3")).toHaveAccessibleDescription("By name.");
    await waitFor(() => expect(screen.getByRole("heading")).toHaveFocus());
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    await press("Next");
    await card("Add your own Step 2 of 3");
    await waitFor(() => expect(screen.getByRole("heading")).toHaveFocus());
    expect(screen.getByRole("heading")).toHaveTextContent("Add your own");
    await press("Back");
    await card(/^Find anything/);
    await press("Next");
    await card(/^Add your own/);
    await press("Next");
    await card("That was all Step 3 of 3");
    expect(onStepChange.mock.calls.flat()).toEqual(["new", "search", "new", "bye"]);
    expect(onFinish).not.toHaveBeenCalled();
    await press("Done");
    await gone();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Show me around" })).toHaveFocus();
  });

  it("lights the target with room around it, and nothing in the centre", async () => {
    render(<Page />);
    await begin();
    await card(/^Find anything/);
    await waitFor(() => expect(light()).toHaveAttribute("data-lit"));
    expect(light()?.style).toMatchObject({
      left: "4px",
      top: "94px",
      width: "212px",
      height: "52px",
    });
    await press("Next");
    await waitFor(() => expect(light()?.style.left).toBe("294px"));
    await press("Next");
    await card(/^That was all/);
    await waitFor(() => expect(light()).not.toHaveAttribute("data-lit"));
  });

  it("closes the page off, but for a target that is to be used", async () => {
    const usable = steps.map((step) => ({ ...step, interactive: step.id === "new" }));
    render(<Page steps={usable} />);
    const field = screen.getByLabelText("Search");
    const button = document.querySelector("#new");
    await begin();
    await card(/^Find anything/);
    await waitFor(() => expect(isUsable(field)).toBe(false));
    expect(isUsable(button)).toBe(false);
    await press("Next");
    await card(/^Add your own/);
    await waitFor(() => expect(isUsable(button)).toBe(true));
    expect(isUsable(field)).toBe(false);
    await userEvent.keyboard("{Escape}");
    await gone();
    expect(isUsable(field)).toBe(true);
    expect(button).not.toHaveAttribute("data-glowyx-tour-target");
  });

  it("leaves the page as it is without the veil", async () => {
    render(<Page overlay="none" />);
    await begin();
    await card(/^Find anything/);
    await userEvent.type(screen.getByLabelText("Search"), "oak");
    expect(screen.getByLabelText("Search")).toHaveValue("oak");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await press("Next");
    await card(/^Add your own/);
  });

  it("is skipped by Escape and by the cross, and says where", async () => {
    const onSkip = vi.fn();
    const onFinish = vi.fn();
    render(<Page onSkip={onSkip} onFinish={onFinish} />);
    await begin();
    await card(/^Find anything/);
    await waitFor(() => expect(screen.getByRole("heading")).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await gone();
    expect(onSkip).toHaveBeenLastCalledWith("search");
    expect(screen.getByRole("button", { name: "Show me around" })).toHaveFocus();
    await begin();
    await card(/^Find anything/);
    await press("Next");
    await card(/^Add your own/);
    await press("Skip the tour");
    await gone();
    expect(onSkip).toHaveBeenLastCalledWith("new");
    expect(onSkip).toHaveBeenCalledTimes(2);
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("leaves out a step without its target, both ways, and never leaves a veil alone", async () => {
    const onStepMissing = vi.fn();
    const some = [steps[0], { id: "gone", target: "#nowhere", title: "Gone" }, steps[1]];
    render(<Page steps={some as TourStep[]} timeout={300} onStepMissing={onStepMissing} />);
    await begin();
    await card(/^Find anything/);
    await press("Next");
    // The card before it stays, and says that it is at work.
    expect(await screen.findByRole("button", { name: "Next", busy: true })).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: /^Find anything/ })).toBeInTheDocument();
    await card("Add your own Step 3 of 3");
    expect(onStepMissing.mock.calls).toEqual([["gone"]]);
    await press("Back");
    await card(/^Find anything/);
    expect(onStepMissing).toHaveBeenCalledTimes(2);
  });

  it("goes one step on, and no further, when the lit target goes away", async () => {
    const onStepMissing = vi.fn();
    const some = [steps[0], { id: "last", target: "#new", title: "Add your own" }];
    render(<Page steps={some as TourStep[]} timeout={300} onStepMissing={onStepMissing} />);
    await begin();
    await card(/^Find anything/);
    act(() => document.getElementById("search")?.toggleAttribute("hidden", true));
    await card(/^Add your own/);
    await waitFor(() => expect(light()).toHaveAttribute("data-lit"));
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
    expect(onStepMissing.mock.calls).toEqual([["search"]]);
  });

  it("goes on when the target goes away just before the light is on it", async () => {
    const onStepMissing = vi.fn();
    render(<Page steps={steps.slice(0, 2)} timeout={100} onStepMissing={onStepMissing} />);
    // The last thing that is done with it before the card comes.
    const search = document.getElementById("search") as HTMLElement;
    search.scrollIntoView = () => void search.toggleAttribute("hidden", true);
    await begin();
    await card(/^Add your own/);
    expect(onStepMissing.mock.calls).toEqual([["search"]]);
  });

  it("ends without a word when no target is there, and wasn't seen", async () => {
    const onFinish = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <Tour
        steps={[{ id: "gone", target: "#nowhere", title: "Gone" }]}
        defaultOpen
        rememberAs="lost"
        timeout={50}
        onFinish={onFinish}
        onOpenChange={onOpenChange}
      />,
    );
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(onFinish).not.toHaveBeenCalled();
    expect(light()).toBeNull();
    expect(localStorage).toHaveLength(0);
  });

  it("says that it waits for the first target, and can be skipped by then", async () => {
    const onSkip = vi.fn();
    render(
      <>
        <Late />
        <Page steps={[{ id: "late", target: "#late", title: "Here it is" }]} onSkip={onSkip} />
      </>,
    );
    await begin();
    await card("One moment");
    expect(light()).not.toHaveAttribute("data-shown");
    expect(screen.getByRole("button", { name: "Skip the tour" })).toBeInTheDocument();
    fireEvent.click(screen.getByText("Load"));
    // One step only: no counter and no way back.
    await card("Here it is");
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
    expect(document.querySelector("[data-slot=tour-progress]")).toBeNull();
  });

  it("waits for what a step has to do first, once each time, also in StrictMode", async () => {
    let done = () => {};
    const before = vi.fn(() => new Promise<void>((resolve) => (done = resolve)));
    render(
      <StrictMode>
        <Page steps={[steps[0] as TourStep, { ...(steps[1] as TourStep), before }]} />
      </StrictMode>,
    );
    await begin();
    await card(/^Find anything/);
    await press("Next");
    await screen.findByRole("button", { name: "Next", busy: true });
    expect(before).toHaveBeenCalledTimes(1);
    await act(async () => done());
    await card(/^Add your own/);
    await press("Back");
    await card(/^Find anything/);
    await press("Next");
    await waitFor(() => expect(before).toHaveBeenCalledTimes(2));
  });

  it("goes on without a step whose preparation fails, and reports that", async () => {
    const report = vi.fn();
    vi.stubGlobal("reportError", report);
    const failing = {
      ...(steps[1] as TourStep),
      before: () => Promise.reject(new Error("offline")),
    };
    render(<Page steps={[steps[0], failing, steps[2]] as TourStep[]} />);
    await begin();
    await card(/^Find anything/);
    await press("Next");
    await card(/^That was all/);
    expect(report).toHaveBeenCalledWith(new Error("offline"));
    vi.unstubAllGlobals();
  });

  it("goes on when the person does it", async () => {
    const doing: TourStep[] = [
      { ...(steps[1] as TourStep), advanceOn: "click" },
      { ...(steps[0] as TourStep), advanceOn: "change" },
      steps[2] as TourStep,
    ];
    render(<Page steps={doing} />);
    await begin();
    await card(/^Add your own/);
    await waitFor(() => expect(isUsable(document.querySelector("#new"))).toBe(true));
    await press("New");
    await card(/^Find anything/);
    await waitFor(() => expect(isUsable(screen.getByLabelText("Search"))).toBe(true));
    await userEvent.type(screen.getByLabelText("Search"), "oak");
    // Not in the middle of a word.
    expect(screen.getByRole("dialog", { name: /^Find anything/ })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "oaks" } });
    await card(/^That was all/);
  });

  it("begins by itself once, until there is another version", async () => {
    const own = { steps, defaultOpen: true, rememberAs: "first-visit" };
    const first = render(<Page {...own} open={undefined} />);
    await card(/^Find anything/);
    await press("Skip the tour");
    await gone();
    first.unmount();
    const second = render(<Page {...own} open={undefined} />);
    await act(async () => {});
    expect(screen.queryByRole("dialog")).toBeNull();
    second.unmount();
    render(<Page {...own} open={undefined} version={2} />);
    await card(/^Find anything/);
  });

  it("waits until a dialog has closed", async () => {
    const both = (isOpen: boolean) => (
      <>
        <Dialog open={isOpen}>
          <DialogContent>
            <DialogTitle>Cookies</DialogTitle>
          </DialogContent>
        </Dialog>
        <Tour steps={[steps[2] as TourStep]} defaultOpen />
      </>
    );
    const { rerender } = render(both(true));
    await card("Cookies");
    await act(async () => {});
    expect(screen.queryByRole("dialog", { name: /^That was all/ })).toBeNull();
    rerender(both(false));
    await card("That was all");
  });

  it("keeps its step when others are put in or its words change", async () => {
    const { rerender } = render(<Tour steps={steps} open defaultStep="bye" />);
    await card("That was all Step 3 of 3");
    const more = [
      { id: "first", title: "First" },
      ...steps.slice(0, 2),
      { id: "bye", title: "Bye" },
    ];
    rerender(<Tour steps={more} open defaultStep="bye" />);
    await card("Bye Step 4 of 4");
  });

  it("can be moved by the page", async () => {
    const onStepChange = vi.fn();
    const at = (step: string) => (
      <Page open step={step} onStepChange={onStepChange} onOpenChange={() => {}} />
    );
    const { rerender } = render(at("search"));
    await card(/^Find anything/);
    rerender(at("bye"));
    await card(/^That was all/);
    await press("Back");
    expect(onStepChange).toHaveBeenLastCalledWith("new");
  });

  it("takes a card of your own", async () => {
    render(
      <Page>
        <TourSpotlight className="outline-dashed" />
        <TourContent>
          <TourTitle className="text-lg">My title</TourTitle>
          <TourDescription />
          <Buttons />
          <TourSkip>Not now</TourSkip>
        </TourContent>
      </Page>,
    );
    await begin();
    await card("My title Step 1 of 3");
    expect(light()).toHaveClass("outline-dashed");
    expect(screen.getByRole("heading")).toHaveClass("text-lg");
    expect(screen.getByRole("status")).toHaveTextContent("search 0 3");
    await press("On");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("new 1 3"));
    await press("Before");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("search 0 3"));
    await press("To the end");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("bye 2 3"));
    await press("Not now");
    await gone();
  });

  it("speaks your language, and counts instead of drawing eleven dots", async () => {
    const many = Array.from({ length: 11 }, (_, i) => ({ id: `${i}`, title: `Teil ${i + 1}` }));
    const labels = {
      next: "Weiter",
      skip: "Beenden",
      step: (n: number, of: number) => `${n} von ${of}`,
    };
    const { rerender } = render(<Tour steps={many} open labels={labels} />);
    await card("Teil 1 1 von 11");
    expect(document.querySelector("[data-slot=tour-progress]")).toHaveTextContent("1 von 11");
    expect(screen.getByRole("button", { name: "Beenden" })).toBeInTheDocument();
    rerender(<Tour steps={many.slice(0, 10)} open labels={labels} />);
    expect(document.querySelectorAll("[data-slot=tour-dot]")).toHaveLength(10);
  });

  it("has no accessibility violations, and says nothing on a server or without steps", async () => {
    const { container } = render(<Page />);
    await begin();
    await expectNoA11yViolations(await card(/^Find anything/));
    await expectNoA11yViolations(container);
    expect(renderToString(<Tour steps={steps} defaultOpen />)).not.toContain("Find");
    render(<Tour steps={[]} open />);
  });

  it("asks for a Tour around its parts", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<TourTitle />)).toThrow("TourTitle must be inside a Tour");
  });
});
