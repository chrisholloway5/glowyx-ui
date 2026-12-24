import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { RunStatus } from "../../lib/run-status.js";
import { WorkflowNodeContext, type WorkflowNodeLink } from "../../lib/workflow-node-context.js";
import { MenuItem } from "./menu.js";
import {
  WorkflowNode,
  WorkflowNodeContent,
  WorkflowNodeFooter,
  WorkflowNodeHeader,
  type WorkflowNodeProps,
  WorkflowPort,
} from "./workflow-node.js";

function setup(props: Partial<WorkflowNodeProps> = {}, link?: Partial<WorkflowNodeLink>) {
  const canvas: WorkflowNodeLink = {
    onHandlePointerDown: vi.fn(),
    onPortPointerDown: vi.fn(),
    jointsOf: () => [],
    tried: false,
    ...link,
  };
  const node = <WorkflowNode title="Sort the mail" kind="Model" {...props} />;
  render(
    link ? (
      <WorkflowNodeContext.Provider value={canvas}>{node}</WorkflowNodeContext.Provider>
    ) : (
      node
    ),
  );
  return { canvas, user: userEvent.setup() };
}

const step = () => screen.getByRole("group");
const ports = () =>
  [...document.querySelectorAll<HTMLElement>("[data-slot=workflow-port]")].map((port) => port);

const states: [RunStatus, string][] = [
  ["pending", "Pending"],
  ["running", "Running"],
  ["waiting", "Waiting for you"],
  ["done", "Done"],
  ["error", "Failed"],
  ["stopped", "Stopped"],
];

describe("WorkflowNode", () => {
  it("is a group named by its title and kind", () => {
    setup();
    expect(step()).toHaveAccessibleName("Sort the mail, Model");
    expect(step()).not.toHaveAttribute("data-status");
  });

  it.each(states)("says %s in its name and on it", (status, word) => {
    setup({ status });
    expect(step()).toHaveAccessibleName(`Sort the mail, Model, ${word}`);
    expect(within(step()).getByText(word)).toBeInTheDocument();
  });

  it("takes other words for a state, and for the name", () => {
    setup({
      status: "done",
      statusLabels: { done: "Fertig" },
      labels: { name: ({ title, state }) => `Schritt ${title}: ${state}` },
    });
    expect(step()).toHaveAccessibleName("Schritt Sort the mail: Fertig");
  });

  it("says that it is left out, whatever the last run gave", () => {
    setup({ disabled: true, status: "error", error: "No connection" });
    expect(step()).toHaveAccessibleName("Sort the mail, Model, Left out");
    expect(screen.queryByText("No connection")).toBeNull();
    expect(step()).not.toHaveAttribute("data-status");
  });

  it("shows an error in the place of the kind, and all of it on a press", async () => {
    const error = "The mailbox didn't answer within 30 seconds. Check its password.";
    const { user } = setup({ error });
    expect(step()).toHaveAttribute("data-status", "error");
    expect(step()).toHaveAccessibleName("Sort the mail, Model, Failed");
    await user.click(screen.getByRole("button", { name: error }));
    expect(await screen.findByRole("dialog", { name: "What went wrong" })).toHaveTextContent(error);
  });

  it("has a menu only when there is something in it", async () => {
    setup();
    expect(screen.queryByRole("button")).toBeNull();
    document.body.innerHTML = "";
    const { user } = setup({ actions: <MenuItem>Duplicate</MenuItem> });
    await user.click(screen.getByRole("button", { name: "Actions for Sort the mail" }));
    expect(await screen.findByRole("menuitem", { name: "Duplicate" })).toBeInTheDocument();
  });

  it("marks the chosen one", () => {
    setup({ selected: true });
    expect(step()).toHaveAttribute("aria-current", "true");
  });

  it("is named by its content as a button", async () => {
    const onClick = vi.fn();
    const { user } = setup({ render: <button type="button" onClick={onClick} /> });
    await user.click(screen.getByRole("button", { name: /^Sort the mail\s*Model$/ }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(screen.queryByRole("group")).toBeNull();
  });

  it("can hold something more in its header", () => {
    setup({
      header: (
        <WorkflowNodeHeader>
          <span>3 of 9</span>
        </WorkflowNodeHeader>
      ),
    });
    expect(screen.getByText("Sort the mail")).toBeInTheDocument();
    expect(screen.getByText("3 of 9")).toBeInTheDocument();
  });

  it("says how long it took, for the eye and for the ear", () => {
    setup({
      status: "done",
      children: (
        <WorkflowNodeFooter
          startedAt="2026-12-24T09:00:00Z"
          endedAt="2026-12-24T09:01:12Z"
          locale="en"
        >
          14 mails sorted
        </WorkflowNodeFooter>
      ),
    });
    expect(screen.getByText("14 mails sorted")).toBeInTheDocument();
    expect(screen.getByText("1m 12s")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText(/^1 minute,? 12 seconds$/)).toBeInTheDocument();
  });

  it("throws for a part that stands alone", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<WorkflowNodeContent />)).toThrow(/inside a WorkflowNode/);
    vi.restoreAllMocks();
  });
});

const branches: ReactNode = (
  <WorkflowNodeContent>
    <WorkflowPort type="in" required />
    <WorkflowPort id="yes" type="out" label="Yes" limit={1}>
      The mail asks something
    </WorkflowPort>
    <WorkflowPort id="no" type="out" label="No" />
    <input aria-label="Prompt" />
  </WorkflowNodeContent>
);

describe("WorkflowPort", () => {
  it("is there twice by itself, hidden from screen readers outside a canvas", () => {
    setup();
    expect(ports().map((port) => port.dataset.type)).toEqual(["in", "out"]);
    expect(ports().every((port) => port.getAttribute("aria-hidden") === "true")).toBe(true);
    document.body.innerHTML = "";
    setup({ showPorts: false });
    expect(ports()).toHaveLength(0);
  });

  it("is a row with its word when it has one", () => {
    setup({ children: branches });
    expect(within(ports()[1] as HTMLElement).getByText("The mail asks something")).toBeVisible();
    expect(within(ports()[2] as HTMLElement).getByText("No")).toBeVisible();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("says in a canvas where it leads, and what it takes no more", () => {
    const joints: Record<string, string[]> = { yes: ["Send reply"], no: [] };
    setup(
      { children: branches, showPorts: false },
      {
        jointsOf: ({ id, type }) => (type === "in" ? ["Read the mail"] : (joints[id ?? ""] ?? [])),
      },
    );
    expect(screen.getAllByRole("img").map((port) => port.getAttribute("aria-label"))).toEqual([
      "In, comes from Read the mail",
      "Yes, leads to Send reply, takes no more",
      "No, leads to nothing yet",
    ]);
  });

  it("is marked for a missing joint only once somebody has tried to run the flow", () => {
    setup({ children: branches, showPorts: false }, { tried: false });
    expect(ports()[0]).not.toHaveAttribute("data-invalid");
    document.body.innerHTML = "";
    setup({ children: branches, showPorts: false }, { tried: true });
    expect(ports()[0]).toHaveAttribute("data-invalid");
    expect(screen.getByRole("img", { name: "In, needs a joint" })).toBeInTheDocument();
    expect(ports()[2]).not.toHaveAttribute("data-invalid");
  });

  it("starts a drag at the header, but not in a field or on a button", () => {
    const { canvas } = setup(
      { children: branches, actions: <MenuItem>Duplicate</MenuItem> },
      { jointsOf: ({ id }) => (id === "yes" ? ["Send reply"] : []) },
    );
    fireEvent.pointerDown(screen.getByRole("textbox", { name: "Prompt" }));
    fireEvent.pointerDown(screen.getByText("The mail asks something"));
    fireEvent.pointerDown(screen.getByRole("button", { name: "Actions for Sort the mail" }));
    expect(canvas.onHandlePointerDown).not.toHaveBeenCalled();
    fireEvent.pointerDown(screen.getByText("Sort the mail"));
    expect(canvas.onHandlePointerDown).toHaveBeenCalledOnce();

    fireEvent.pointerDown(screen.getByRole("img", { name: /^Yes/ }));
    expect(canvas.onPortPointerDown).not.toHaveBeenCalled();
    fireEvent.pointerDown(screen.getByRole("img", { name: /^No/ }));
    expect(canvas.onPortPointerDown).toHaveBeenCalledWith(
      { id: "no", type: "out" },
      expect.anything(),
    );
  });

  it("renders on a server", () => {
    expect(
      renderToString(
        <WorkflowNode title="Sort" kind="Model" status="running">
          {branches}
          <WorkflowNodeFooter startedAt={0} />
        </WorkflowNode>,
      ),
    ).toContain("Sort, Model, Running");
  });
});
