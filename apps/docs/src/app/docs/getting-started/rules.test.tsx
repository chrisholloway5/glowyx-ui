// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  Input,
  Select,
  SelectTrigger,
  SelectValue,
  Switch,
  Toggle,
  ToggleGroup,
} from "glowyx-ui";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

/** "Two rules worth knowing" on Getting started. Both come from Base UI: these fail if it changes them. */

afterEach(cleanup);

const dialog = (
  onClick?: ComponentProps<typeof DialogTrigger>["onClick"],
  onOpenChange?: ComponentProps<typeof Dialog>["onOpenChange"],
) => (
  <Dialog onOpenChange={onOpenChange}>
    <DialogTrigger onClick={onClick}>Delete</DialogTrigger>
    <DialogContent>
      <DialogTitle>Delete the project?</DialogTitle>
    </DialogContent>
  </Dialog>
);
const press = () => act(async () => void fireEvent.click(screen.getByText("Delete")));

describe("stopping a component's own action", () => {
  it("takes preventBaseUIHandler, because preventDefault does nothing", async () => {
    render(dialog((event) => event.preventDefault()));
    await press();
    expect(screen.queryByRole("dialog")).not.toBeNull();
    cleanup();

    render(dialog((event) => event.preventBaseUIHandler()));
    await press();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("takes details.cancel() in a change handler", async () => {
    render(dialog(undefined, (_open, details) => details.cancel()));
    await press();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

interface Settings {
  weekly: boolean;
  plan: string;
  days: string[];
  name: string;
}

function Form({ settings }: { settings?: Settings }) {
  return (
    <>
      <Switch aria-label="Weekly" checked={settings?.weekly ?? false} />
      <Select items={{ pro: "Pro" }} value={settings?.plan ?? null}>
        <SelectTrigger aria-label="Plan">
          <SelectValue placeholder="Pick a plan" />
        </SelectTrigger>
      </Select>
      <ToggleGroup aria-label="Days" value={settings?.days ?? []}>
        <Toggle value="mon">Monday</Toggle>
      </ToggleGroup>
      <Input aria-label="Name" value={settings?.name ?? ""} readOnly />
    </>
  );
}

describe("a value that is still loading", () => {
  const settings: Settings = { weekly: true, plan: "pro", days: ["mon"], name: "Ada" };

  it("shows once it arrives, after the empty values the page names", () => {
    const { rerender } = render(<Form />);
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("false");
    rerender(<Form settings={settings} />);
    expect(screen.getByRole("switch").getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("combobox").textContent).toContain("Pro");
    expect(screen.getByText("Monday").getAttribute("aria-pressed")).toBe("true");
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Ada");
  });

  it("is ignored when the control started with undefined", () => {
    const warn = vi.spyOn(console, "error").mockImplementation(() => {});
    const toggle = (pressed?: boolean) => <Toggle pressed={pressed}>Bold</Toggle>;
    const { rerender } = render(toggle());
    rerender(toggle(true));
    expect(screen.getByText("Bold").getAttribute("aria-pressed")).toBe("false");
    warn.mockRestore();
  });
});
